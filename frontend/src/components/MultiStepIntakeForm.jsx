import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Paperclip } from 'lucide-react';
import { FORM_FALLBACK_LABELS, FORM_HELPER_TEXT, FORM_STATIC_LABELS, FORM_STATUS_MESSAGES, FORM_VALIDATION_MESSAGES } from '../constants/formText.js';
import { ATTACHMENT_TABLE_COLUMNS } from '../constants/tableColumns.js';
import { BUTTON_LABELS, COMMON_LABELS, PLACEHOLDER_TEXT } from '../constants/uiLabels.js';
import { formatFileSize } from '../utils/formatters.js';
import { isIntakeFieldRequired } from '../utils/formFieldRequired.js';

const FIELD_CONTROL_INPUT =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60';

const FIELD_CONTROL_TEXTAREA =
  'min-h-24 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60';

function IntakeProgressFill({ percent }) {
  const widthPercent = Math.min(100, Math.max(0, Number(percent) || 0));
  return (
    <div
      className="h-full rounded-full bg-primary transition-all"
      style={{ width: `${widthPercent}%` }}
    />
  );
}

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

function intakeStepSidebarIcon(step, isActive) {
  const tone = isActive ? 'text-primary-foreground/85' : 'text-muted-foreground opacity-80';
  const toneSubtle = isActive ? 'text-primary-foreground/75' : 'text-muted-foreground opacity-60';
  if (step.id === 'attachments') {
    return <Paperclip className={`h-3.5 w-3.5 shrink-0 ${tone}`} aria-hidden />;
  }
  return <ChevronRight className={`h-3.5 w-3.5 shrink-0 ${toneSubtle}`} aria-hidden />;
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

// Mirrors backend config-required checks (caseValidationService).
function requiredFieldSatisfied(field, rawValue) {
  if (field.dataType === 'boolean') {
    return rawValue !== null && rawValue !== undefined;
  }
  if (typeof rawValue === 'number') {
    return Number.isFinite(rawValue);
  }
  if (rawValue instanceof Date && !Number.isNaN(rawValue.getTime())) {
    return true;
  }
  if (typeof rawValue === 'string') {
    return hasReadinessValue(rawValue);
  }
  return hasReadinessValue(rawValue);
}

function requiredIndicator(field) {
  if (!isIntakeFieldRequired(field)) {
    return null;
  }
  return (
    <abbr className="ml-0.5 shrink-0 cursor-help font-semibold text-red-600 no-underline dark:text-red-400" title="Required">
      *
    </abbr>
  );
}

function validateSectionAtIndex(sectionIndex, values, sections) {
  const section = sections[sectionIndex];
  if (!section) {
    return null;
  }

  for (const field of section.fields || []) {
    if (!isIntakeFieldRequired(field)) {
      continue;
    }

    if (section.repeatable) {
      const entries = getArrayByPath(values, section.modelPath);
      const populatedEntryIndexes = entries
        .map((_entry, entryIndex) => entryIndex)
        .filter((entryIndex) => hasAnyValueInEntry(values, section, entryIndex));

      if (!populatedEntryIndexes.length) {
        continue;
      }

      for (const entryIndex of populatedEntryIndexes) {
        const path = withArrayIndex(field.path, entryIndex);
        if (!requiredFieldSatisfied(field, getValueByPath(values, path))) {
          return {
            message: `${field.label} is required in ${section.label} ${entryIndex + 1}.`,
            stepIndex: sectionIndex
          };
        }
      }

      continue;
    }

    if (section.parentSection) {
      const parentEntries = getArrayByPath(values, section.parentSection);
      for (let entryIndex = 0; entryIndex < parentEntries.length; entryIndex += 1) {
        const path = withArrayIndex(field.path, entryIndex);
        if (!requiredFieldSatisfied(field, getValueByPath(values, path))) {
          return {
            message: `${field.label} is required in ${section.label} (record ${entryIndex + 1}).`,
            stepIndex: sectionIndex
          };
        }
      }

      continue;
    }

    if (!requiredFieldSatisfied(field, getValueByPath(values, field.path))) {
      return {
        message: `${field.label} is required.`,
        stepIndex: sectionIndex
      };
    }
  }

  return null;
}

function getValuesByConfigPath(source, configPath) {
  const results = [];

  function walk(current, parts) {
    if (!parts.length) {
      results.push(current);
      return;
    }

    const [rawPart, ...rest] = parts;
    const isArray = rawPart.includes('[]');
    const part = rawPart.replace('[]', '');

    if (isArray) {
      const entries = Array.isArray(current?.[part]) ? current[part] : [];
      entries.forEach((entry) => walk(entry, rest));
      return;
    }

    walk(current?.[part], rest);
  }

  walk(source, configPath.split('.'));
  return results;
}

function FieldRenderer({ field, values, onChange }) {
  const value = getValueByPath(values, field.path);
  const required = isIntakeFieldRequired(field);

  function handleChange(event) {
    const nextValue = normalizeInputValue(field, event.target.value);
    onChange(field.path, nextValue);
  }

  if (field.component === 'dropdown') {
    return (
      <label className={fieldWrapperClass(field)}>
        <span className="text-sm font-medium text-foreground">
          {field.label}
          {requiredIndicator(field)}
        </span>

        <select
          aria-required={required}
          className={FIELD_CONTROL_INPUT}
          value={value}
          onChange={handleChange}
        >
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
        aria-required={required}
        className={`flex flex-col gap-3${isLongTextField(field) ? ' md:col-span-2 xl:col-span-3' : ''}`}
      >
        <legend className="text-sm font-medium text-foreground">
          {field.label}
          {requiredIndicator(field)}
        </legend>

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
        <span className="text-sm font-medium text-foreground">
          {field.label}
          {requiredIndicator(field)}
        </span>

        <input
          aria-required={required}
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
        <span className="text-sm font-medium text-foreground">
          {field.label}
          {requiredIndicator(field)}
        </span>

        <input
          aria-required={required}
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
        <span className="text-sm font-medium text-foreground">
          {field.label}
          {requiredIndicator(field)}
        </span>

        <textarea
          aria-required={required}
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
      <span className="text-sm font-medium text-foreground">
        {field.label}
        {requiredIndicator(field)}
      </span>

      <input
        aria-required={required}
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
  onAttachmentsChange,
  embedded = false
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

  const inner = (
    <>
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
    </>
  );

  if (embedded) {
    return inner;
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="mb-6 border-b border-border pb-4">
        <p className="text-sm font-medium text-muted-foreground">Optional</p>
        <h3 className="mt-1 text-lg font-semibold text-foreground">{FORM_STATIC_LABELS.supportingDocuments}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{FORM_HELPER_TEXT.supportingDocuments}</p>
      </div>

      {inner}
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
    for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex += 1) {
      const sectionError = validateSectionAtIndex(sectionIndex, values, sections);
      if (sectionError) {
        return sectionError;
      }
    }
    return null;
  }

  function attemptGoToStep(nextIndex) {
    if (nextIndex <= activeStep) {
      setValidationError('');
      setActiveStep(nextIndex);
      return;
    }
    for (let i = activeStep; i < nextIndex; i += 1) {
      const sectionError = validateSectionAtIndex(i, values, sections);
      if (sectionError) {
        setValidationError(sectionError.message);
        setActiveStep(sectionError.stepIndex);
        return;
      }
    }
    setValidationError('');
    setActiveStep(nextIndex);
  }

  function attemptGoNext() {
    const sectionError = validateSectionAtIndex(activeStep, values, sections);
    if (sectionError) {
      setValidationError(sectionError.message);
      return;
    }
    setValidationError('');
    setActiveStep((current) => Math.min(current + 1, sections.length));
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
      if (!isIntakeFieldRequired(field)) {
        continue;
      }
      const valuesByPath = getValuesByConfigPath(values, field.path);
      if (!valuesByPath.some((value) => requiredFieldSatisfied(field, value))) {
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

  const formGridRows = validationError
    ? 'lg:grid-rows-[auto_minmax(0,1fr)_auto]'
    : 'lg:grid-rows-[minmax(0,1fr)_auto]';
  const asideGridPlacement = validationError
    ? 'lg:row-start-2 lg:row-span-2'
    : 'lg:row-start-1 lg:row-span-2';
  const mainScrollGridPlacement = validationError ? 'lg:row-start-2' : 'lg:row-start-1';
  const actionsGridPlacement = validationError ? 'lg:row-start-3' : 'lg:row-start-2';

  return (
    <form
      className={`flex h-full min-h-0 w-full min-w-0 flex-col gap-3 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-x-4 lg:gap-y-2 ${formGridRows}`}
      onSubmit={(event) => {
        event.preventDefault();
        const validationResult = validateRequiredFields();

        if (validationResult) {
          setValidationError(validationResult.message);
          setActiveStep(validationResult.stepIndex);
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
        <p className="shrink-0 rounded-lg border border-border bg-muted px-4 py-3 text-sm text-foreground lg:col-span-2 lg:row-start-1">
          {validationError}
        </p>
      ) : null}
      <aside
        className={`hidden min-h-0 shrink-0 lg:col-start-1 lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:self-stretch ${asideGridPlacement}`}
      >
        <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <nav
            className="relative min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-3 py-2 pr-2"
            aria-label="Form steps"
          >
            <div
              className="pointer-events-none absolute bottom-5 left-[2.375rem] top-5 z-0 w-px bg-border"
              aria-hidden
            />
            <ol className="relative z-[1] m-0 list-none space-y-0.5 p-0">
              {steps.map((step, index) => {
                const isActive = index === activeStep;
                return (
                  <li key={step.id}>
                    <button
                      className={`flex w-full items-start gap-1 rounded-xl py-2 pl-2 pr-2 text-left text-sm transition hover:bg-muted ${isActive ? 'bg-primary text-primary-foreground shadow-sm ring-1 ring-ring hover:bg-primary' : 'text-muted-foreground hover:text-foreground'}`}
                      onClick={() => attemptGoToStep(index)}
                      type="button"
                    >
                      <span className="flex w-9 shrink-0 justify-center pt-0.5">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ring-2 ${isActive ? 'bg-primary-foreground text-primary ring-primary' : 'border border-border bg-background text-muted-foreground ring-card'}`}
                        >
                          {index + 1}
                        </span>
                      </span>
                      <span className="flex min-w-0 flex-1 items-start gap-2">
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium leading-snug">{step.label}</span>
                          {step.description ? (
                            <span className={`mt-0.5 block text-xs leading-snug ${isActive ? 'text-primary-foreground/85' : 'opacity-80'}`}>
                              {step.description}
                            </span>
                          ) : null}
                        </span>
                        <span className="shrink-0 pt-0.5">{intakeStepSidebarIcon(step, isActive)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </section>
      </aside>

      <div className="mb-3 shrink-0 lg:hidden">
        <div className="overflow-x-auto">
          <div className="flex gap-2 pb-1">
            {steps.map((step, index) => {
              const isActive = index === activeStep;
              return (
                <button
                  key={`${step.id}-mobile`}
                  className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ${isActive ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                  onClick={() => attemptGoToStep(index)}
                  type="button"
                >
                  {index + 1}. {step.label}
                </button>
              );
            })}
          </div>
          </div>
        </div>

      <div
        className={`min-h-0 w-full min-w-0 flex-1 overflow-y-auto overscroll-y-contain scroll-pt-2 lg:col-start-2 lg:min-h-0 ${mainScrollGridPlacement}`}
      >
          {isAttachmentStep ? (
            <div className="min-w-0 rounded-2xl border border-border bg-card shadow-sm">
              <div className="sticky top-0 z-30 border-b border-border bg-card px-5 pb-4 pt-4 shadow-sm backdrop-blur-md supports-[backdrop-filter]:bg-card/95 sm:px-6">
                <p className="text-sm font-medium text-muted-foreground">
                  Step {activeStep + 1} of {steps.length}
                </p>
                <p className="mt-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Optional</p>
                <h3 className="mt-1 text-xl font-semibold tracking-tight text-foreground">{FORM_STATIC_LABELS.supportingDocuments}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{FORM_HELPER_TEXT.supportingDocuments}</p>
                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-muted">
                  <IntakeProgressFill percent={progressPercent} />
                </div>
              </div>
              <div className="px-5 py-6 sm:px-6">
                <AttachmentStep
                  attachments={values.attachments || []}
                  caseNumber={caseNumber}
                  draftToken={draftToken}
                  embedded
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
              </div>
            </div>
          ) : (
            <div className="min-w-0 rounded-2xl border border-border bg-card shadow-sm">
              <div className="sticky top-0 z-30 border-b border-border bg-card px-5 pb-4 pt-4 shadow-sm backdrop-blur-md supports-[backdrop-filter]:bg-card/95 sm:px-6">
                <p className="text-sm font-medium text-muted-foreground">
                  Step {activeStep + 1} of {steps.length}
                </p>

                <h3 className="mt-1 text-xl font-semibold tracking-tight text-foreground">{activeSection.label}</h3>

                {activeSection.repeatable ? (
                  <p className="mt-1 text-sm text-muted-foreground">This section can contain multiple records.</p>
                ) : null}

                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-muted">
                  <IntakeProgressFill percent={progressPercent} />
                </div>
              </div>

              {activeSection.repeatable ? (
                <div className="flex flex-col gap-5 px-5 py-6 sm:px-6">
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
                        <div className="grid grid-cols-1 gap-x-6 gap-y-6 pt-4 md:grid-cols-2 xl:grid-cols-3" id={`${activeSection.id}-${entryIndex}-body`}>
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
                <div className="flex flex-col gap-5 px-5 py-6 sm:px-6">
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
                        <div className="grid grid-cols-1 gap-x-6 gap-y-6 pt-4 md:grid-cols-2 xl:grid-cols-3" id={`${activeSection.id}-${entryIndex}-body`}>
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
                <div className="grid grid-cols-1 gap-x-6 gap-y-6 px-5 py-6 sm:px-6 md:grid-cols-2 xl:grid-cols-3">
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
            </div>
          )}
      </div>

      <section
        className={`shrink-0 w-full min-w-0 border-t border-border bg-card px-4 py-3 shadow-[0_-8px_24px_-8px_rgb(0_0_0/0.08)] sm:px-5 sm:py-4 lg:col-start-2 lg:rounded-b-xl lg:border-x lg:border-b lg:border-border ${actionsGridPlacement}`}
      >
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
                onClick={attemptGoNext}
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
    </form>
  );
}
