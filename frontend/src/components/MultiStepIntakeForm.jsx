import { useEffect, useMemo, useState } from 'react';
import { FORM_FALLBACK_LABELS, FORM_HELPER_TEXT, FORM_STATIC_LABELS, FORM_STATUS_MESSAGES, FORM_VALIDATION_MESSAGES } from '../constants/formText.js';
import { ATTACHMENT_TABLE_COLUMNS } from '../constants/tableColumns.js';
import { BUTTON_LABELS, COMMON_LABELS, PLACEHOLDER_TEXT } from '../constants/uiLabels.js';
import { formatFileSize } from '../utils/formatters.js';

const FIELD_CONTROL_INPUT =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60';

const FIELD_CONTROL_TEXTAREA =
  'min-h-24 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60';

function isLongTextField(field) {
  const path = field.path || '';
  const name = field.name || '';
  return (
    path.includes('medicalcomment') ||
    path.includes('patientmedicalhistorytext') ||
    path.includes('narrativeincludeclinical') ||
    path.includes('parentmedicalrelevanttext') ||
    path.includes('primarysourcereaction') ||
    name === 'patientmedicalhistorytext' ||
    name === 'narrativeincludeclinical' ||
    name === 'parentmedicalrelevanttext' ||
    name === 'medicalcomment' ||
    name === 'primarysourcereaction'
  );
}

function fieldWrapperClass(field) {
  return `flex flex-col space-y-1.5${isLongTextField(field) ? ' md:col-span-2 xl:col-span-3' : ''}`;
}

function parsePathSegment(rawPart) {
  const indexedMatch = rawPart.match(/^(.+)\[(\d+)\]$/);

  if (indexedMatch) {
    return {
      isArray: true,
      part: indexedMatch[1],
      index: Number(indexedMatch[2])
    };
  }

  return {
    isArray: rawPart.endsWith('[]'),
    part: rawPart.replace('[]', ''),
    index: 0
  };
}

function withArrayIndex(configPath, index) {
  return configPath.replace(/\[\]/g, `[${index}]`);
}

function getValueByPath(obj, configPath) {
  const parts = configPath.split('.');
  let current = obj;

  for (const rawPart of parts) {
    const { isArray, part, index } = parsePathSegment(rawPart);

    if (!current) return '';

    if (isArray) {
      current = current[part]?.[index];
    } else {
      current = current[part];
    }
  }

  return current ?? '';
}

function setValueByPath(obj, configPath, value) {
  const copy = structuredClone(obj);
  const parts = configPath.split('.');

  let current = copy;

  parts.forEach((rawPart, index) => {
    const segment = parsePathSegment(rawPart);
    const isLast = index === parts.length - 1;

    if (segment.isArray) {
      if (!Array.isArray(current[segment.part])) {
        current[segment.part] = [];
      }

      if (!current[segment.part][segment.index]) {
        current[segment.part][segment.index] = {};
      }

      current = current[segment.part][segment.index];
      return;
    }

    if (isLast) {
      current[segment.part] = value;
      return;
    }

    if (!current[segment.part]) {
      current[segment.part] = {};
    }

    current = current[segment.part];
  });

  return copy;
}

function getArrayByPath(obj, configPath) {
  const value = getValueByPath(obj, configPath);
  return Array.isArray(value) ? value : [];
}

function setArrayByPath(obj, configPath, nextArray) {
  const copy = structuredClone(obj);
  const parts = configPath.split('.');
  let current = copy;

  parts.forEach((rawPart, index) => {
    const segment = parsePathSegment(rawPart);
    const isLast = index === parts.length - 1;

    if (segment.isArray) {
      if (!Array.isArray(current[segment.part])) {
        current[segment.part] = [];
      }

      if (!current[segment.part][segment.index]) {
        current[segment.part][segment.index] = {};
      }

      current = current[segment.part][segment.index];
      return;
    }

    if (isLast) {
      current[segment.part] = nextArray;
      return;
    }

    if (!current[segment.part]) {
      current[segment.part] = {};
    }

    current = current[segment.part];
  });

  return copy;
}

function normalizeInputValue(field, rawValue) {
  if (field.dataType === 'number') {
    return rawValue === '' ? '' : Number(rawValue);
  }

  if (field.dataType === 'boolean') {
    if (rawValue === 'true') return true;
    if (rawValue === 'false') return false;
    return null;
  }

  return rawValue;
}

function formatDateInputValue(value) {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    return value.slice(0, 10);
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  return '';
}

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

function FieldRenderer({ field, values, onChange }) {
  const value = getValueByPath(values, field.path);

  function handleChange(event) {
    const nextValue = normalizeInputValue(field, event.target.value);
    onChange(field.path, nextValue);
  }

  if (field.component === 'dropdown') {
    return (
      <label className={fieldWrapperClass(field)}>
        <span className="text-sm font-medium text-foreground">{field.label}</span>

        <select className={FIELD_CONTROL_INPUT} value={value} onChange={handleChange}>
          <option value="">{FORM_FALLBACK_LABELS.select}</option>

          {(field.options || []).map((option) => {
            const optionValue =
              typeof option === 'object' ? option.value : option;

            const optionLabel =
              typeof option === 'object' ? option.label : option;

            return (
              <option key={String(optionValue)} value={optionValue}>
                {optionLabel}
              </option>
            );
          })}
        </select>
      </label>
    );
  }

  if (field.component === 'radio') {
    return (
      <fieldset
        className={`flex flex-col gap-3${isLongTextField(field) ? ' md:col-span-2 xl:col-span-3' : ''}`}
      >
        <legend className="text-sm font-medium text-foreground">{field.label}</legend>

        {(field.options || []).map((option) => {
          const optionValue =
            typeof option === 'object' ? option.value : option;

          const optionLabel =
            typeof option === 'object' ? option.label : option;

          return (
            <label key={String(optionValue)} className="flex items-center gap-2 text-sm text-foreground">
              <input
                className="h-4 w-4 shrink-0 border-input accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                type="radio"
                name={field.path}
                value={String(optionValue)}
                checked={String(value) === String(optionValue)}
                onChange={handleChange}
              />
              {optionLabel}
            </label>
          );
        })}
      </fieldset>
    );
  }

  if (field.component === 'date') {
    return (
      <label className={fieldWrapperClass(field)}>
        <span className="text-sm font-medium text-foreground">{field.label}</span>

        <input
          className={FIELD_CONTROL_INPUT}
          type="date"
          value={formatDateInputValue(value)}
          onChange={handleChange}
        />
      </label>
    );
  }

  if (field.component === 'number') {
    return (
      <label className={fieldWrapperClass(field)}>
        <span className="text-sm font-medium text-foreground">{field.label}</span>

        <input
          className={FIELD_CONTROL_INPUT}
          type="number"
          value={value}
          onChange={handleChange}
        />
      </label>
    );
  }

  if (field.component === 'text' && isLongTextField(field)) {
    return (
      <label className={fieldWrapperClass(field)}>
        <span className="text-sm font-medium text-foreground">{field.label}</span>

        <textarea
          className={FIELD_CONTROL_TEXTAREA}
          rows={6}
          value={value}
          onChange={handleChange}
        />
      </label>
    );
  }

  return (
    <label className={fieldWrapperClass(field)}>
      <span className="text-sm font-medium text-foreground">{field.label}</span>

      <input
        className={FIELD_CONTROL_INPUT}
        type="text"
        value={value}
        onChange={handleChange}
      />
    </label>
  );
}

function AttachmentStep({
  attachments = [],
  caseNumber,
  draftToken,
  values,
  pending,
  onEnsureDraft,
  onUploadAttachments,
  onDeleteAttachment,
  onAttachmentsChange
}) {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [metadata, setMetadata] = useState({
    description: '',
    category: 'supporting_document'
  });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  async function handleUpload() {
    if (!selectedFiles.length) {
      setError(FORM_VALIDATION_MESSAGES.selectFileToUpload);
      return;
    }

    setUploading(true);
    setError('');
    setStatus(FORM_STATUS_MESSAGES.savingDraftBeforeUpload);

    try {
      const draft = await onEnsureDraft(values);
      setStatus(FORM_STATUS_MESSAGES.uploadingAttachments);
      const uploadedAttachments = await onUploadAttachments(
        draft.caseNumber,
        draft.draftToken,
        selectedFiles,
        metadata
      );

      onAttachmentsChange(uploadedAttachments);
      setSelectedFiles([]);
      setMetadata({ description: '', category: 'supporting_document' });
      setStatus(FORM_STATUS_MESSAGES.attachmentUploadComplete);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to upload attachment.');
      setStatus('');
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(attachmentId) {
    if (!caseNumber || !draftToken) {
      setError(FORM_VALIDATION_MESSAGES.saveBeforeRemovingAttachments);
      return;
    }

    setUploading(true);
    setError('');
    setStatus(FORM_STATUS_MESSAGES.removingAttachment);

    try {
      const nextAttachments = await onDeleteAttachment(caseNumber, draftToken, attachmentId);
      onAttachmentsChange(nextAttachments);
      setStatus(FORM_STATUS_MESSAGES.attachmentRemoved);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to remove attachment.');
      setStatus('');
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="mb-6 border-b border-border pb-4">
        <p className="text-sm font-medium text-muted-foreground">Optional</p>
        <h3 className="mt-1 text-lg font-semibold text-foreground">{FORM_STATIC_LABELS.supportingDocuments}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{FORM_HELPER_TEXT.supportingDocuments}</p>
      </div>

      {error ? <p className="error">{error}</p> : null}
      {status ? <p className="success">{status}</p> : null}

      <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
        <label className="flex flex-col space-y-1.5">
          <span className="text-sm font-medium text-foreground">{ATTACHMENT_TABLE_COLUMNS.file}</span>
          <input
            accept=".pdf,.jpg,.jpeg,.png"
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground"
            disabled={pending || uploading}
            multiple
            onChange={(event) => setSelectedFiles([...event.target.files])}
            type="file"
          />
        </label>

        <label className="flex flex-col space-y-1.5">
          <span className="text-sm font-medium text-foreground">{COMMON_LABELS.category}</span>
          <select
            className={FIELD_CONTROL_INPUT}
            disabled={pending || uploading}
            onChange={(event) => setMetadata((current) => ({ ...current, category: event.target.value }))}
            value={metadata.category}
          >
            <option value="supporting_document">Supporting document</option>
            <option value="prescription">Prescription</option>
            <option value="lab_report">Lab report</option>
            <option value="photo">Photo</option>
            <option value="discharge_summary">Discharge summary</option>
          </select>
        </label>

        <label className="flex flex-col space-y-1.5 md:col-span-2 xl:col-span-3">
          <span className="text-sm font-medium text-foreground">Description</span>
          <input
            className={FIELD_CONTROL_INPUT}
            disabled={pending || uploading}
            maxLength="500"
            onChange={(event) => setMetadata((current) => ({ ...current, description: event.target.value }))}
            placeholder={PLACEHOLDER_TEXT.optionalShortDescription}
            value={metadata.description}
          />
        </label>
      </div>

      {selectedFiles.length ? (
        <ul className="attachment-list">
          {selectedFiles.map((file) => (
            <li key={`${file.name}-${file.size}`}>
              <span>{file.name}</span>
              <small>{file.type || 'Unknown type'} | {formatFileSize(file.size)} | Ready to upload</small>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-end">
        <button
          className="h-10 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={pending || uploading || !selectedFiles.length}
          onClick={handleUpload}
          type="button"
        >
          {uploading ? 'Working...' : caseNumber ? 'Upload attachments' : 'Save draft and upload'}
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{ATTACHMENT_TABLE_COLUMNS.file}</th>
              <th>{ATTACHMENT_TABLE_COLUMNS.type}</th>
              <th>{ATTACHMENT_TABLE_COLUMNS.size}</th>
              <th>{ATTACHMENT_TABLE_COLUMNS.category}</th>
              <th>{ATTACHMENT_TABLE_COLUMNS.status}</th>
              <th>{ATTACHMENT_TABLE_COLUMNS.remove}</th>
            </tr>
          </thead>
          <tbody>
            {attachments.map((attachment) => (
              <tr key={attachment.id || attachment.fileName}>
                <td>{attachment.fileName}</td>
                <td>{attachment.mimeType || attachment.fileType || '-'}</td>
                <td>{formatFileSize(attachment.sizeBytes)}</td>
                <td>{attachment.category || '-'}</td>
                <td>{FORM_STATIC_LABELS.uploaded}</td>
                <td>
                  <button
                    disabled={pending || uploading}
                    onClick={() => handleDelete(attachment.id)}
                    type="button"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            {attachments.length ? null : (
              <tr>
                <td colSpan="6">No attachments uploaded.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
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

  useEffect(() => {
    setValues(ensureRepeatableEntries(initialValues, sections));
    setActiveStep(0);
    setOpenEntriesBySection({});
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

  function handleFieldChange(path, value) {
    setValidationError('');
    setValues((currentValues) =>
      setValueByPath(currentValues, path, value)
    );
  }

  function validateRequiredFields() {
    for (const section of sections) {
      for (const field of section.fields) {
        if (field.enabled === false || field.required !== true) {
          continue;
        }

        if (section.repeatable) {
          const entries = getArrayByPath(values, section.modelPath);
          const hasAnyEntryValue = entries.some((_entry, entryIndex) =>
            hasValue(getValueByPath(values, withArrayIndex(field.path, entryIndex)))
          );

          if (!hasAnyEntryValue) {
            return `${field.label} is required.`;
          }

          continue;
        }

        if (!hasValue(getValueByPath(values, field.path))) {
          return `${field.label} is required.`;
        }
      }
    }

    return '';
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

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const error = validateRequiredFields();

        if (error) {
          setValidationError(error);
          return;
        }

        onSubmitCase(values);
      }}
    >
      {validationError ? <p className="error">{validationError}</p> : null}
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
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="mb-6 border-b border-border pb-4">
            <p className="text-sm font-medium text-muted-foreground">
              Step {activeStep + 1} of {sections.length + 1}
            </p>

            <h3 className="mt-1 text-lg font-semibold text-foreground">{activeSection.label}</h3>

            {activeSection.repeatable ? (
              <p className="mt-1 text-sm text-muted-foreground">This section can contain multiple records.</p>
            ) : null}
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

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <button
              className="h-10 rounded-lg border border-border bg-background px-5 text-sm font-medium text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
              type="button"
              onClick={goBack}
              disabled={pending || isFirstStep}
            >
              {BUTTON_LABELS.back}
            </button>

            <button
              className="h-10 rounded-lg border border-border bg-background px-5 text-sm font-medium text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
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
                className="h-10 rounded-lg border border-border bg-background px-5 text-sm font-medium text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                onClick={goNext}
                disabled={pending}
              >
                {isLastDataStep ? BUTTON_LABELS.addAttachments : BUTTON_LABELS.next}
              </button>
            ) : null}

            {canSubmitFromCurrentStep ? (
              <button
                className="h-10 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                type="submit"
                disabled={pending || caseStatus === submittedStatus}
              >
                {BUTTON_LABELS.submitCase}
              </button>
            ) : null}
          </div>
        </div>
      </section>
    </form>
  );
}
