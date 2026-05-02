import { useEffect, useMemo, useState } from 'react';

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
      <label className="field">
        <span>{field.label}</span>

        <select value={value} onChange={handleChange}>
          <option value="">Select</option>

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
      <fieldset className="field">
        <legend>{field.label}</legend>

        {(field.options || []).map((option) => {
          const optionValue =
            typeof option === 'object' ? option.value : option;

          const optionLabel =
            typeof option === 'object' ? option.label : option;

          return (
            <label key={String(optionValue)} className="radio-option">
              <input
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
      <label className="field">
        <span>{field.label}</span>

        <input
          type="date"
          value={formatDateInputValue(value)}
          onChange={handleChange}
        />
      </label>
    );
  }

  if (field.component === 'number') {
    return (
      <label className="field">
        <span>{field.label}</span>

        <input
          type="number"
          value={value}
          onChange={handleChange}
        />
      </label>
    );
  }

  return (
    <label className="field">
      <span>{field.label}</span>

      <input
        type="text"
        value={value}
        onChange={handleChange}
      />
    </label>
  );
}

export default function MultiStepIntakeForm({
  config,
  initialValues,
  pending,
  caseStatus,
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
      Math.min(current + 1, sections.length - 1)
    );
  }

  const isFirstStep = activeStep === 0;
  const isLastStep = activeStep === sections.length - 1;

  if (!activeSection) {
    return null;
  }

  const repeatableEntries = activeSection.repeatable
    ? getArrayByPath(values, activeSection.modelPath)
    : [];
  const parentEntries = !activeSection.repeatable && activeSection.parentSection
    ? getArrayByPath(values, activeSection.parentSection)
    : [];
  const openEntries = openEntriesBySection[getSectionKey(activeSection)] || [0];

  return (
    <form
      className="intake-form stack"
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
      <section className="card">
        <div className="step-header">
          <p>
            Step {activeStep + 1} of {sections.length}
          </p>

          <h3>{activeSection.label}</h3>

          {activeSection.repeatable ? (
            <p className="muted">This section can contain multiple records.</p>
          ) : null}
        </div>

        {activeSection.repeatable ? (
          <div className="repeatable-list">
            {repeatableEntries.map((_entry, entryIndex) => (
              <section className="repeatable-entry" key={`${activeSection.id}-${entryIndex}`}>
                <div className="repeatable-entry-header">
                  <button
                    aria-controls={`${activeSection.id}-${entryIndex}-body`}
                    aria-expanded={openEntries.includes(entryIndex)}
                    className="accordion-toggle"
                    onClick={() => handleToggleEntry(activeSection, entryIndex)}
                    type="button"
                  >
                    <span aria-hidden="true">
                      {openEntries.includes(entryIndex) ? 'v' : '>'}
                    </span>
                    <span>{activeSection.label} {entryIndex + 1}</span>
                  </button>
                  <button
                    disabled={pending || repeatableEntries.length <= 1}
                    onClick={() => handleRemoveEntry(activeSection, entryIndex)}
                    type="button"
                  >
                    Remove
                  </button>
                </div>

                {openEntries.includes(entryIndex) ? (
                  <div className="form-grid" id={`${activeSection.id}-${entryIndex}-body`}>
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
              onClick={() => handleAddEntry(activeSection)}
              type="button"
            >
              + Add another {activeSection.label}
            </button>
          </div>
        ) : activeSection.parentSection ? (
          <div className="repeatable-list">
            {parentEntries.map((_entry, entryIndex) => (
              <section className="repeatable-entry" key={`${activeSection.id}-${entryIndex}`}>
                <div className="repeatable-entry-header">
                  <button
                    aria-controls={`${activeSection.id}-${entryIndex}-body`}
                    aria-expanded={openEntries.includes(entryIndex)}
                    className="accordion-toggle"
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
                  <div className="form-grid" id={`${activeSection.id}-${entryIndex}-body`}>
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
          <div className="form-grid">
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

      <section className="card actions form-actions">
        <button
          type="button"
          onClick={goBack}
          disabled={pending || isFirstStep}
        >
          Back
        </button>

        <button
          type="button"
          onClick={() => onSaveDraft(values)}
          disabled={pending || caseStatus === submittedStatus}
        >
          Save draft
        </button>

        {!isLastStep ? (
          <button
            type="button"
            onClick={goNext}
            disabled={pending}
          >
            Next
          </button>
        ) : (
          <button
            type="submit"
            disabled={pending || caseStatus === submittedStatus}
          >
            Submit case
          </button>
        )}
      </section>
    </form>
  );
}
