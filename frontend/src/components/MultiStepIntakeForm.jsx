import { useEffect, useMemo, useState } from 'react';
import { FORM_STATIC_LABELS } from '../constants/formText.js';
import { BUTTON_LABELS } from '../constants/uiLabels.js';
import {
  getArrayByPath,
  getValueByPath,
  getValuesByConfigPath,
  setArrayByPath,
  setValueByPath,
  withArrayIndex
} from '../utils/formPathUtils.js';
import AttachmentStep from './AttachmentStep.jsx';
import FieldRenderer from './FieldRenderer.jsx';

function getRelativeArrayFieldPath(fieldPath) {
  const arrayMarkerIndex = fieldPath.indexOf('[].');

  if (arrayMarkerIndex === -1) {
    return fieldPath;
  }

  return fieldPath.slice(arrayMarkerIndex + 3);
}

function createEmptyEntry(section) {
  return section.fields.reduce((entry, field) => {
    const relativePath = getRelativeArrayFieldPath(field.path);
    return setValueByPath(entry, relativePath, getEmptyValue(field));
  }, {});
}

function getEmptyValue(field) {
  if (field.dataType === 'boolean') return null;
  return '';
}

function ensureRepeatableEntries(sourceValues, sections) {
  return sections.reduce((nextValues, section) => {
    if (!section.repeatable) {
      return nextValues;
    }

    const entries = getArrayByPath(nextValues, section.modelPath);

    if (entries.length > 0) {
      return nextValues;
    }

    return setArrayByPath(nextValues, section.modelPath, [createEmptyEntry(section)]);
  }, structuredClone(sourceValues));
}

function getSectionKey(section) {
  return section.id || section.modelPath || section.label;
}

function hasValue(value) {
  if (value === undefined || value === null) return false;

  if (typeof value === 'string') {
    return value.trim() !== '';
  }

  if (typeof value === 'number') {
    return Number.isFinite(value);
  }

  if (typeof value === 'boolean') {
    return true;
  }

  return Boolean(value);
}

function isFieldRequired(field) {
  if (field.required === true || field.required === 1) return true;
  if (typeof field.required === 'string') {
    const normalized = field.required.trim().toLowerCase();
    return normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'y';
  }
  return false;
}

function hasAnyValueInEntry(values, section, entryIndex) {
  return section.fields.some((field) =>
    hasValue(getValueByPath(values, withArrayIndex(field.path, entryIndex)))
  );
}

function hasReadinessValue(value, unknownValues = []) {
  if (value === undefined || value === null) return false;

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    const blockedValues = new Set([
      '',
      'unknown',
      'not specified',
      ...unknownValues.map((item) => String(item).trim().toLowerCase())
    ]);
    return !blockedValues.has(normalized);
  }

  if (typeof value === 'number') {
    return Number.isFinite(value);
  }

  if (typeof value === 'boolean') {
    return true;
  }

  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }

  return true;
}

export default function MultiStepIntakeForm({
  config,
  initialValues,
  pending,
  caseStatus,
  caseNumber,
  draftToken,
  onEnsureDraft,
  onUploadAttachments,
  onDeleteAttachment,
  onSaveDraft,
  onSubmitCase
}) {
  const sections = useMemo(() => config.sections || [], [config]);
  const [values, setValues] = useState(() =>
    ensureRepeatableEntries(initialValues, sections)
  );
  const [activeStep, setActiveStep] = useState(0);
  const [openEntriesBySection, setOpenEntriesBySection] = useState({});
  const [validationError, setValidationError] = useState('');
  const [pendingFocusPath, setPendingFocusPath] = useState('');

  useEffect(() => {
    setValues(ensureRepeatableEntries(initialValues, sections));
    setActiveStep(0);
    setOpenEntriesBySection({});
    setPendingFocusPath('');
  }, [initialValues, sections]);

  const submittedStatus = config.enums?.CASE_STATUS_MAP?.SUBMITTED ?? 'Submitted';

  const activeSection = sections[activeStep];

  useEffect(() => {
    if (!activeSection?.repeatable && !activeSection?.parentSection) {
      return;
    }

    const sectionKey = getSectionKey(activeSection);
    setOpenEntriesBySection((current) => {
      if (current[sectionKey]) {
        return current;
      }

      return {
        ...current,
        [sectionKey]: [0]
      };
    });
  }, [activeSection]);

  useEffect(() => {
    if (!pendingFocusPath) {
      return undefined;
    }

    const timeout = setTimeout(() => {
      const target = [...document.querySelectorAll('[data-field-path]')]
        .find((element) => element.dataset.fieldPath === pendingFocusPath);

      if (!target) {
        return;
      }

      target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      target.focus({ preventScroll: true });
      setPendingFocusPath('');
    }, 80);

    return () => clearTimeout(timeout);
  }, [activeStep, openEntriesBySection, pendingFocusPath]);

  function handleFieldChange(path, value) {
    setValidationError('');
    setValues((currentValues) =>
      setValueByPath(currentValues, path, value)
    );
  }

  function moveToValidationTarget(validationResult) {
    const section = sections[validationResult.stepIndex];

    if (section && Number.isInteger(validationResult.entryIndex)) {
      const sectionKey = getSectionKey(section);
      setOpenEntriesBySection((current) => ({
        ...current,
        [sectionKey]: current[sectionKey]?.includes(validationResult.entryIndex)
          ? current[sectionKey]
          : [...(current[sectionKey] || []), validationResult.entryIndex]
      }));
    }

    setValidationError('');
    setActiveStep(validationResult.stepIndex);
    setPendingFocusPath(validationResult.fieldPath || '');
  }

  function validateRequiredFields() {
    for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex += 1) {
      const section = sections[sectionIndex];
      for (const field of section.fields) {
        if (field.enabled === false || !isFieldRequired(field)) {
          continue;
        }

        if (section.repeatable) {
          const entries = getArrayByPath(values, section.modelPath);
          const populatedEntryIndexes = entries
            .map((_entry, entryIndex) => entryIndex)
            .filter((entryIndex) => hasAnyValueInEntry(values, section, entryIndex));

          // Untouched repeatable sections are allowed; validate only populated entries.
          if (!populatedEntryIndexes.length) {
            continue;
          }

          for (const entryIndex of populatedEntryIndexes) {
            const fieldPath = withArrayIndex(field.path, entryIndex);
            if (!hasValue(getValueByPath(values, fieldPath))) {
              return {
                message: `${field.label} is required in ${section.label} ${entryIndex + 1}.`,
                stepIndex: sectionIndex,
                fieldPath,
                entryIndex
              };
            }
          }

          continue;
        }

        if (!hasValue(getValueByPath(values, field.path))) {
          const fieldPath = field.path.includes('[]') ? withArrayIndex(field.path, 0) : field.path;
          return {
            message: `${field.label} is required.`,
            stepIndex: sectionIndex,
            fieldPath,
            entryIndex: field.path.includes('[]') ? 0 : undefined
          };
        }
      }
    }

    return null;
  }

  function handleAddEntry(section) {
    setValues((currentValues) => {
      const entries = getArrayByPath(currentValues, section.modelPath);
      return setArrayByPath(currentValues, section.modelPath, [
        ...entries,
        createEmptyEntry(section)
      ]);
    });
    setOpenEntriesBySection((current) => ({
      ...current,
      [getSectionKey(section)]: [
        getArrayByPath(values, section.modelPath).length
      ]
    }));
  }

  function handleRemoveEntry(section, entryIndex) {
    setValues((currentValues) => {
      const entries = getArrayByPath(currentValues, section.modelPath);

      if (entries.length <= 1) {
        return currentValues;
      }

      return setArrayByPath(
        currentValues,
        section.modelPath,
        entries.filter((_entry, index) => index !== entryIndex)
      );
    });

    setOpenEntriesBySection((current) => {
      const sectionKey = getSectionKey(section);
      const nextOpenEntries = (current[sectionKey] || [0])
        .filter((index) => index !== entryIndex)
        .map((index) => (index > entryIndex ? index - 1 : index));

      return {
        ...current,
        [sectionKey]: nextOpenEntries.length ? nextOpenEntries : [0]
      };
    });
  }

  function handleToggleEntry(section, entryIndex) {
    setOpenEntriesBySection((current) => {
      const sectionKey = getSectionKey(section);
      const openEntries = current[sectionKey] || [0];
      const isOpen = openEntries.includes(entryIndex);

      return {
        ...current,
        [sectionKey]: isOpen
          ? openEntries.filter((index) => index !== entryIndex)
          : [...openEntries, entryIndex]
      };
    });
  }

  function goBack() {
    setActiveStep((current) => Math.max(current - 1, 0));
  }

  function goNext() {
    setActiveStep((current) =>
      Math.min(current + 1, sections.length)
    );
  }

  const isFirstStep = activeStep === 0;
  const isAttachmentStep = activeStep === sections.length;
  const isLastStep = activeStep === sections.length;
  const isLastDataStep = activeStep === sections.length - 1;
  const canSubmitFromCurrentStep = isLastStep || isLastDataStep;
  const steps = [
    ...sections.map((section) => ({
      id: section.id,
      label: section.label,
      description: section.repeatable ? 'Can include multiple records.' : ''
    })),
    {
      id: 'attachments',
      label: FORM_STATIC_LABELS.supportingDocuments,
      description: 'Upload supporting files before final submit.'
    }
  ];
  const progressPercent = ((activeStep + 1) / steps.length) * 100;

  if (!activeSection && !isAttachmentStep) {
    return null;
  }

  const repeatableEntries = activeSection?.repeatable
    ? getArrayByPath(values, activeSection.modelPath)
    : [];
  const parentEntries = activeSection && !activeSection.repeatable && activeSection.parentSection
    ? getArrayByPath(values, activeSection.parentSection)
    : [];
  const openEntries = activeSection
    ? openEntriesBySection[getSectionKey(activeSection)] || [0]
    : [0];
  const flatFields = sections.flatMap((section) => section.fields || []);

  function isConfigFieldEnabled(fieldPath) {
    const field = flatFields.find((item) => item.path === fieldPath);
    return field ? field.enabled !== false : true;
  }

  function getStepIndexByFieldPath(fieldPath) {
    const normalizedPath = fieldPath.replace(/\[\d+\]/g, '[]');
    const matchingIndex = sections.findIndex((section) =>
      (section.fields || []).some((field) => field.path === normalizedPath)
    );
    return matchingIndex >= 0 ? matchingIndex : 0;
  }

  function getStepIndexByPrefix(prefix) {
    const matchingIndex = sections.findIndex((section) =>
      (section.fields || []).some((field) => field.path.startsWith(prefix))
    );
    return matchingIndex >= 0 ? matchingIndex : 0;
  }

  function validateSubmissionReadiness() {
    const reporters = Array.isArray(values.primarysource) ? values.primarysource : [];
    const reporterIdentityFields = [
      'reportergivename',
      'reporterfamilyname',
      'reporterorganization',
      'reporteremail',
      'reporterphone',
      'reportercountry',
      'qualification'
    ].filter((name) => isConfigFieldEnabled(`primarysource[].${name}`));
    const hasIdentifiableReporter = !reporterIdentityFields.length || reporters.some((reporter) =>
      reporterIdentityFields.some((name) => hasReadinessValue(reporter?.[name]))
    );
    if (!hasIdentifiableReporter) {
      return {
        message: 'At least one identifiable reporter is required.',
        stepIndex: getStepIndexByPrefix('primarysource.')
      };
    }

    const patientIdentityChecks = [
      ['patientinitial'],
      ['patientgivename'],
      ['patientfamilyname'],
      ['patientgpmedicalrecordnumber'],
      ['patientspecialistrecordnumber'],
      ['patienthospitalrecordnumber'],
      ['patientinvestigationnumber'],
      ['patientbirthdate'],
      ['patientonsetage'],
      ['patientagegroup'],
      ['patientsex', ['unknown', 'not specified']]
    ];
    const enabledPatientIdentityChecks = patientIdentityChecks
      .filter(([name]) => isConfigFieldEnabled(`patient.${name}`));
    const hasIdentifiablePatient = !enabledPatientIdentityChecks.length || enabledPatientIdentityChecks.some(([name, unknownValues = []]) =>
      hasReadinessValue(values.patient?.[name], unknownValues)
    );
    if (!hasIdentifiablePatient) {
      return {
        message: 'At least one identifiable patient detail is required.',
        stepIndex: getStepIndexByPrefix('patient.')
      };
    }

    const reactions = Array.isArray(values.reaction) ? values.reaction : [];
    const reactionEnabled = isConfigFieldEnabled('reaction[].primarysourcereaction');
    const hasReaction = !reactionEnabled || reactions.some((reaction) =>
      hasReadinessValue(reaction?.primarysourcereaction)
    );
    const deathFields = [
      'patientdeath.patientdeathdate',
      'patientdeath.patientdeathreport',
      'patientdeath.patientautopsyyesno',
      'patientdeath.patientdetermineautopsy'
    ].filter((path) => isConfigFieldEnabled(path));
    const hasDeathDetail = !deathFields.length || deathFields.some((path) => {
      const key = path.split('.').pop();
      return hasReadinessValue(values.patientdeath?.[key]);
    });
    if (!hasReaction && !hasDeathDetail) {
      return {
        message: 'At least one reaction/event or death detail is required.',
        stepIndex: getStepIndexByPrefix('reaction.')
      };
    }

    const drugCharacterizationEnabled = isConfigFieldEnabled('drugs[].drugcharacterization');
    const medicinalProductEnabled = isConfigFieldEnabled('drugs[].medicinalproduct');
    const drugs = Array.isArray(values.drugs) ? values.drugs : [];
    const suspectEnum = config.enums?.DRUG_CHARACTERIZATION_MAP?.SUSPECT;
    const isSuspectDrug = (drug) => {
      if (!drugCharacterizationEnabled) return true;
      if (suspectEnum !== undefined) {
        return drug?.drugcharacterization === suspectEnum;
      }
      const normalized = String(drug?.drugcharacterization ?? '').trim().toLowerCase();
      return normalized === 'suspect' || normalized === '1';
    };
    const hasAtLeastOneSuspectDrug = (
      !drugCharacterizationEnabled ||
      !medicinalProductEnabled ||
      drugs.some((drug) =>
        isSuspectDrug(drug) &&
        hasReadinessValue(drug?.medicinalproduct)
      )
    );
    if (!hasAtLeastOneSuspectDrug) {
      return {
        message: 'At least one suspect drug with medicinal product name is required.',
        stepIndex: getStepIndexByPrefix('drugs.')
      };
    }

    for (const field of flatFields) {
      if (field.enabled === false || field.required !== true) {
        continue;
      }
      const valuesByPath = getValuesByConfigPath(values, field.path);
      if (!valuesByPath.some((value) => hasReadinessValue(value))) {
        return {
          message: `${field.label} is required.`,
          stepIndex: getStepIndexByFieldPath(field.path)
        };
      }
    }

    if (
      isConfigFieldEnabled('drugs[].drugrecurreadministration') &&
      isConfigFieldEnabled('drugs[].drugrecuraction')
    ) {
      for (let index = 0; index < drugs.length; index += 1) {
        if (
          drugs[index]?.drugrecurreadministration === true &&
          !hasReadinessValue(drugs[index]?.drugrecuraction)
        ) {
          return {
            message: 'Drug recurrence action is required when drug readministration recurrence is yes.',
            stepIndex: getStepIndexByPrefix('drugs.')
          };
        }
      }
    }

    return null;
  }

  return (
    <form
      className="grid h-[calc(100dvh-11rem)] min-h-0 grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]"
      onSubmit={(event) => {
        event.preventDefault();
        const validationResult = validateRequiredFields();

        if (validationResult) {
          moveToValidationTarget(validationResult);
          return;
        }

        const submissionValidationResult = validateSubmissionReadiness();
        if (submissionValidationResult) {
          setValidationError(submissionValidationResult.message);
          setActiveStep(submissionValidationResult.stepIndex);
          return;
        }

        onSubmitCase(values);
      }}
    >
      {validationError ? (
        <p className="lg:col-span-2 rounded-lg border border-border bg-muted px-4 py-3 text-sm text-foreground">
          {validationError}
        </p>
      ) : null}
      <aside className="hidden h-full lg:block">
        <section className="sticky top-0 h-full rounded-2xl border border-border bg-card p-3 shadow-sm">
          <div className="h-full space-y-1 overflow-y-auto pr-1">
            {steps.map((step, index) => {
              const isActive = index === activeStep;
              return (
                <button
                  key={step.id}
                  className={`flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left text-sm transition hover:bg-muted ${isActive ? 'bg-primary text-primary-foreground shadow-sm ring-1 ring-ring hover:bg-primary' : 'text-muted-foreground hover:text-foreground'}`}
                  onClick={() => setActiveStep(index)}
                  type="button"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${isActive ? 'bg-primary-foreground text-primary' : 'border border-border bg-background text-muted-foreground'}`}
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium">{step.label}</span>
                    {step.description ? (
                      <span className="mt-0.5 block text-xs opacity-80">{step.description}</span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </aside>

      <div className="flex h-full min-h-0 min-w-0 flex-col">
        <div className="lg:hidden">
          <div className="mb-4 overflow-x-auto">
            <div className="flex gap-2 pb-2">
              {steps.map((step, index) => {
                const isActive = index === activeStep;
                return (
                  <button
                    key={`${step.id}-mobile`}
                    className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ${isActive ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                    onClick={() => setActiveStep(index)}
                    type="button"
                  >
                    {index + 1}. {step.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {isAttachmentStep ? (
            <AttachmentStep
              attachments={values.attachments || []}
              caseNumber={caseNumber}
              draftToken={draftToken}
              values={values}
              pending={pending}
              onEnsureDraft={onEnsureDraft}
              onUploadAttachments={onUploadAttachments}
              onDeleteAttachment={onDeleteAttachment}
              onAttachmentsChange={(attachments) =>
                setValues((currentValues) => ({
                  ...currentValues,
                  attachments
                }))
              }
            />
          ) : (
            <section className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
              <div className="mb-6 border-b border-border pb-5">
                <p className="text-sm font-medium text-muted-foreground">
                  Step {activeStep + 1} of {steps.length}
                </p>

                <h3 className="mt-1 text-xl font-semibold tracking-tight text-foreground">{activeSection.label}</h3>

                {activeSection.repeatable ? (
                  <p className="mt-1 text-sm text-muted-foreground">This section can contain multiple records.</p>
                ) : null}

                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {activeSection.repeatable ? (
                <div className="flex flex-col gap-4">
                  {repeatableEntries.map((_entry, entryIndex) => (
                    <section className="rounded-xl border border-border bg-background/60 p-4" key={`${activeSection.id}-${entryIndex}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                        <button
                          aria-controls={`${activeSection.id}-${entryIndex}-body`}
                          aria-expanded={openEntries.includes(entryIndex)}
                          className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-muted"
                          onClick={() => handleToggleEntry(activeSection, entryIndex)}
                          type="button"
                        >
                          <span aria-hidden="true">
                            {openEntries.includes(entryIndex) ? 'v' : '>'}
                          </span>
                          <span>{activeSection.label} {entryIndex + 1}</span>
                        </button>
                        <button
                          className="h-9 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={pending || repeatableEntries.length <= 1}
                          onClick={() => handleRemoveEntry(activeSection, entryIndex)}
                          type="button"
                        >
                          Remove
                        </button>
                      </div>

                      {openEntries.includes(entryIndex) ? (
                        <div className="grid grid-cols-1 gap-x-6 gap-y-5 pt-4 md:grid-cols-2 xl:grid-cols-3" id={`${activeSection.id}-${entryIndex}-body`}>
                          {activeSection.fields.map((field) => (
                            <FieldRenderer
                              key={`${field.path}-${entryIndex}`}
                              field={{
                                ...field,
                                path: withArrayIndex(field.path, entryIndex)
                              }}
                              values={values}
                              onChange={handleFieldChange}
                            />
                          ))}
                        </div>
                      ) : null}
                    </section>
                  ))}

                  <button
                    className="h-10 w-fit rounded-lg border border-border bg-background px-5 text-sm font-medium text-foreground hover:bg-muted"
                    onClick={() => handleAddEntry(activeSection)}
                    type="button"
                  >
                    + Add another {activeSection.label}
                  </button>
                </div>
              ) : activeSection.parentSection ? (
                <div className="flex flex-col gap-4">
                  {parentEntries.map((_entry, entryIndex) => (
                    <section className="rounded-xl border border-border bg-background/60 p-4" key={`${activeSection.id}-${entryIndex}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                        <button
                          aria-controls={`${activeSection.id}-${entryIndex}-body`}
                          aria-expanded={openEntries.includes(entryIndex)}
                          className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-muted"
                          onClick={() => handleToggleEntry(activeSection, entryIndex)}
                          type="button"
                        >
                          <span aria-hidden="true">
                            {openEntries.includes(entryIndex) ? 'v' : '>'}
                          </span>
                          <span>{activeSection.label} {entryIndex + 1}</span>
                        </button>
                      </div>

                      {openEntries.includes(entryIndex) ? (
                        <div className="grid grid-cols-1 gap-x-6 gap-y-5 pt-4 md:grid-cols-2 xl:grid-cols-3" id={`${activeSection.id}-${entryIndex}-body`}>
                          {activeSection.fields.map((field) => (
                            <FieldRenderer
                              key={`${field.path}-${entryIndex}`}
                              field={{
                                ...field,
                                path: withArrayIndex(field.path, entryIndex)
                              }}
                              values={values}
                              onChange={handleFieldChange}
                            />
                          ))}
                        </div>
                      ) : null}
                    </section>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
                  {activeSection.fields.map((field) => (
                    <FieldRenderer
                      key={field.path}
                      field={field}
                      values={values}
                      onChange={handleFieldChange}
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        <section className="sticky bottom-0 z-10 mt-2 rounded-xl border border-border bg-card p-3 shadow-sm sm:p-4">
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <button
                className="h-10 rounded-lg border border-border bg-background px-5 text-sm font-medium text-foreground shadow-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                onClick={goBack}
                disabled={pending || isFirstStep}
              >
                {BUTTON_LABELS.back}
              </button>

              <button
                className="h-10 rounded-lg border border-border bg-background px-5 text-sm font-medium text-foreground shadow-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                onClick={() => onSaveDraft(values)}
                disabled={pending || caseStatus === submittedStatus}
              >
                {BUTTON_LABELS.saveDraft}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 sm:justify-end">
              {!isAttachmentStep ? (
                <button
                  className="h-10 rounded-lg border border-border bg-background px-5 text-sm font-medium text-foreground shadow-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                  type="button"
                  onClick={goNext}
                  disabled={pending}
                >
                  {isLastDataStep ? BUTTON_LABELS.addAttachments : BUTTON_LABELS.next}
                </button>
              ) : null}

              {canSubmitFromCurrentStep ? (
                <button
                  className="h-10 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                  type="submit"
                  disabled={pending || caseStatus === submittedStatus}
                >
                  {BUTTON_LABELS.submitCase}
                </button>
              ) : null}
            </div>
          </div>
        </section>
      </div>
    </form>
  );
}
