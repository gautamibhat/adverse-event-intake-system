import { useEffect, useMemo, useState } from 'react';
import MultiStepIntakeForm from '../components/MultiStepIntakeForm.jsx';
import {
  getAeCaseFormConfig,
  createAndSaveDraftCase,
  updateDraftCase,
  submitCase
} from '../api/caseApi.js';

function getEmptyValue(field) {
  if (field.dataType === 'boolean') return null;
  return '';
}

function setValueByConfigPath(target, configPath, value) {
  const parts = configPath.split('.');
  let current = target;

  parts.forEach((rawPart, index) => {
    const isArray = rawPart.endsWith('[]');
    const part = rawPart.replace('[]', '');
    const isLast = index === parts.length - 1;

    if (isArray) {
      if (!Array.isArray(current[part])) {
        current[part] = [];
      }

      if (isLast) {
        current[part] = value;
        return;
      }

      if (!current[part][0]) {
        current[part][0] = {};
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
}

function buildInitialValuesFromConfig(config) {
  const initialValues = {};

  config.sections.forEach((section) => {
    if (section.repeatable) {
      setValueByConfigPath(initialValues, section.modelPath, []);
      return;
    }

    section.fields.forEach((field) => {
      setValueByConfigPath(
        initialValues,
        field.path,
        getEmptyValue(field)
      );

      if (field.dateFormatField) {
        const pathParts = field.path.split('.');
        pathParts.pop();

        const dateFormatPath = [
          ...pathParts,
          field.dateFormatField
        ].join('.');

        setValueByConfigPath(initialValues, dateFormatPath, '');
      }
    });
  });

  return initialValues;
}

export default function ConsumerWizardPage() {
  const [caseNumber, setCaseNumber] = useState('');
  const [status, setStatus] = useState('');

  const [formConfig, setFormConfig] = useState(null);
  const [initialValues, setInitialValues] = useState(null);

  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function initPage() {
      setPending(true);
      setError('');

      try {
        const config = await getAeCaseFormConfig();

        setFormConfig(config);
        setInitialValues(buildInitialValuesFromConfig(config));
      } catch (err) {
        setError(
          err.response?.data?.message ||
            'Unable to load form configuration.'
        );
      } finally {
        setPending(false);
      }
    }

    initPage();
  }, []);

  const heading = useMemo(() => {
    if (!caseNumber) return 'New adverse event case';
    return `Case ${caseNumber}`;
  }, [caseNumber]);

  const defaultCaseStatus =
    formConfig?.enums?.CASE_STATUS_MAP?.INCOMPLETE ?? 'Incomplete';

  async function handleSaveDraft(values) {
    setPending(true);
    setError('');

    try {
      let saved;

      if (caseNumber) {
        saved = await updateDraftCase(caseNumber, values);
      } else {
        saved = await createAndSaveDraftCase(values);
        setCaseNumber(saved.casenumber);
      }

      setStatus(saved.status || defaultCaseStatus);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save draft.');
    } finally {
      setPending(false);
    }
  }

  async function handleSubmit(values) {
    setPending(true);
    setError('');

    try {
      let activeCaseNumber = caseNumber;

      if (!activeCaseNumber) {
        const saved = await createAndSaveDraftCase(values);

        activeCaseNumber = saved.casenumber;
        setCaseNumber(saved.casenumber);
        setStatus(saved.status || defaultCaseStatus);
      } else {
        await updateDraftCase(activeCaseNumber, values);
      }

      const submitted = await submitCase(activeCaseNumber);
      setStatus(
        submitted.status ||
          formConfig?.enums?.CASE_STATUS_MAP?.SUBMITTED ||
          'Submitted'
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit case.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="stack">
      <section className="card">
        <h2>{heading}</h2>

        <p>
          Status: <strong>{status}</strong>
        </p>

        <p>
          This form is rendered dynamically from backend configuration.
          A draft is created only when you save or submit the case.
        </p>
      </section>

      {error ? <p className="error">{error}</p> : null}

      {!formConfig || !initialValues ? (
        <section className="card">
          <p>Loading form...</p>
        </section>
      ) : (
        <MultiStepIntakeForm
          config={formConfig}
          initialValues={initialValues}
          pending={pending}
          caseStatus={status}
          onSaveDraft={handleSaveDraft}
          onSubmitCase={handleSubmit}
        />
      )}
    </div>
  );
}
