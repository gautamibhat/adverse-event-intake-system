import { useMemo, useState } from 'react';

function getValueByPath(obj, configPath) {
  const parts = configPath.split('.');
  let current = obj;

  for (const rawPart of parts) {
    const isArray = rawPart.endsWith('[]');
    const part = rawPart.replace('[]', '');

    if (!current) return '';

    if (isArray) {
      current = current[part]?.[0];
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
    const isArray = rawPart.endsWith('[]');
    const part = rawPart.replace('[]', '');
    const isLast = index === parts.length - 1;

    if (isArray) {
      if (!Array.isArray(current[part])) {
        current[part] = [{}];
      }

      current = current[part][0];
      return;
    }

    if (isLast) {
      current[part] = value;
      return;
    }

    if (!current[part]) {
      current[part] = {};
    }

    current = current[part];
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
          value={value}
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
  const [values, setValues] = useState(initialValues);
  const [activeStep, setActiveStep] = useState(0);

  const sections = useMemo(() => config.sections || [], [config]);
  const submittedStatus = config.enums?.CASE_STATUS_MAP?.SUBMITTED ?? 'Submitted';

  const activeSection = sections[activeStep];

  function handleFieldChange(path, value) {
    setValues((currentValues) =>
      setValueByPath(currentValues, path, value)
    );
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

  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmitCase(values);
      }}
    >
      <section className="card form-card">
        <div className="step-header">
          <p>
            Step {activeStep + 1} of {sections.length}
          </p>

          <h3>{activeSection.label}</h3>

          {activeSection.repeatable ? (
            <p className="muted">This section can contain multiple records.</p>
          ) : null}
        </div>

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
      </section>

      <section className="card actions">
        <button
          className="btn-secondary"
          type="button"
          onClick={goBack}
          disabled={pending || isFirstStep}
        >
          Back
        </button>

        <button
          className="btn-secondary"
          type="button"
          onClick={() => onSaveDraft(values)}
          disabled={pending || caseStatus === submittedStatus}
        >
          Save draft
        </button>

        {!isLastStep ? (
          <button
            className="btn-primary"
            type="button"
            onClick={goNext}
            disabled={pending}
          >
            Next
          </button>
        ) : (
          <button
            className="btn-primary"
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
