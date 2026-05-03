import { useEffect, useMemo, useState } from 'react';
import MultiStepIntakeForm from '../components/MultiStepIntakeForm.jsx';
import {
  getAeCaseFormConfig,
  createAndSaveDraftCase,
  retrieveDraft,
  updateDraftCase,
  uploadCaseAttachments,
  deleteCaseAttachment,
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
  const [flowMode, setFlowMode] = useState('choose');
  const [caseNumber, setCaseNumber] = useState('');
  const [draftToken, setDraftToken] = useState('');
  const [newDraftToken, setNewDraftToken] = useState('');
  const [status, setStatus] = useState('');
  const [retrievalForm, setRetrievalForm] = useState({
    caseId: '',
    draftToken: ''
  });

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

  function handleStartNewReport() {
    setFlowMode('form');
    setCaseNumber('');
    setDraftToken('');
    setNewDraftToken('');
    setStatus('');
    setError('');

    if (formConfig) {
      setInitialValues(buildInitialValuesFromConfig(formConfig));
    }
  }

  async function handleRetrieveDraft(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    setNewDraftToken('');

    try {
      const draft = await retrieveDraft(
        retrievalForm.caseId.trim(),
        retrievalForm.draftToken.trim()
      );

      setCaseNumber(draft.casenumber);
      setDraftToken(retrievalForm.draftToken.trim());
      setStatus(draft.status || defaultCaseStatus);
      setInitialValues(draft);
      setFlowMode('form');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to retrieve draft.');
    } finally {
      setPending(false);
    }
  }

  async function copyText(text) {
    await navigator.clipboard?.writeText(text);
  }

  async function handleSaveDraft(values) {
    setPending(true);
    setError('');

    try {
      let saved;
      let activeDraftToken = draftToken;

      if (caseNumber) {
        saved = await updateDraftCase(caseNumber, values, draftToken);
      } else {
        const draft = await createAndSaveDraftCase(values);
        saved = draft.case;
        activeDraftToken = draft.draftToken;
        setCaseNumber(saved.casenumber);
        setDraftToken(activeDraftToken);
        setNewDraftToken(activeDraftToken);
      }

      setStatus(saved.status || defaultCaseStatus);
      return {
        caseNumber: saved.casenumber,
        draftToken: activeDraftToken,
        case: saved
      };
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save draft.');
      throw err;
    } finally {
      setPending(false);
    }
  }

  async function handleEnsureDraft(values) {
    let saved;

    if (caseNumber) {
      saved = await updateDraftCase(caseNumber, values, draftToken);
      setStatus(saved.status || defaultCaseStatus);
      return { caseNumber, draftToken, case: saved };
    }

    const draft = await createAndSaveDraftCase(values);
    saved = draft.case;
    setCaseNumber(saved.casenumber);
    setDraftToken(draft.draftToken);
    setNewDraftToken(draft.draftToken);
    setStatus(saved.status || defaultCaseStatus);

    return {
      caseNumber: saved.casenumber,
      draftToken: draft.draftToken,
      case: saved
    };
  }

  async function handleUploadAttachments(activeCaseNumber, activeDraftToken, files, metadata) {
    return uploadCaseAttachments(activeCaseNumber, activeDraftToken, files, metadata);
  }

  async function handleDeleteAttachment(activeCaseNumber, activeDraftToken, attachmentId) {
    return deleteCaseAttachment(activeCaseNumber, attachmentId, activeDraftToken);
  }

  async function handleSubmit(values) {
    setPending(true);
    setError('');

    try {
      let activeCaseNumber = caseNumber;
      let activeDraftToken = draftToken;

      if (!activeCaseNumber) {
        const draft = await createAndSaveDraftCase(values);
        const saved = draft.case;

        activeCaseNumber = saved.casenumber;
        activeDraftToken = draft.draftToken;
        setCaseNumber(saved.casenumber);
        setDraftToken(draft.draftToken);
        setNewDraftToken(draft.draftToken);
        setStatus(saved.status || defaultCaseStatus);
      } else {
        await updateDraftCase(activeCaseNumber, values, activeDraftToken);
      }

      const submitted = await submitCase(activeCaseNumber, activeDraftToken, values);
      setDraftToken('');
      setNewDraftToken('');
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
    <div className="consumer-intake stack">
      <section className="card consumer-choice">
        <button
          className={flowMode === 'form' ? 'active' : ''}
          onClick={handleStartNewReport}
          type="button"
        >
          Start a New Report
        </button>
        <button
          className={flowMode === 'retrieve' ? 'active' : ''}
          onClick={() => {
            setFlowMode('retrieve');
            setError('');
          }}
          type="button"
        >
          Continue a Saved Draft
        </button>
      </section>

      {flowMode === 'retrieve' ? (
        <section className="card stack">
          <h2>Continue a saved draft</h2>
          <form className="retrieve-form" onSubmit={handleRetrieveDraft}>
            <label className="field">
              Case ID
              <input
                onChange={(event) =>
                  setRetrievalForm((current) => ({
                    ...current,
                    caseId: event.target.value
                  }))
                }
                required
                value={retrievalForm.caseId}
              />
            </label>
            <label className="field">
              Draft token
              <input
                onChange={(event) =>
                  setRetrievalForm((current) => ({
                    ...current,
                    draftToken: event.target.value
                  }))
                }
                required
                value={retrievalForm.draftToken}
              />
            </label>
            <div className="actions">
              <button disabled={pending} type="submit">
                {pending ? 'Retrieving...' : 'Retrieve Draft'}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {flowMode === 'choose' ? (
        <section className="card">
          <p>Start a new adverse event report, or retrieve a saved draft using your case ID and draft token.</p>
        </section>
      ) : null}

      {flowMode === 'form' ? (
        <section className="card consumer-summary">
          <div>
            <h2>{heading}</h2>
            <p className="helper">
              A draft is created only when you save or submit the case.
            </p>
          </div>

          <p className="status-pill">
            Status: <strong>{status || defaultCaseStatus}</strong>
          </p>
        </section>
      ) : null}

      {flowMode === 'form' && newDraftToken ? (
        <section className="card token-notice stack">
          <strong>Save this case ID and draft token.</strong>
          <p>
            You will need both to continue this draft later. For security reasons,
            the draft token cannot be shown again.
          </p>
          <div className="token-grid">
            <div>
              <span className="helper">Case ID</span>
              <code>{caseNumber}</code>
              <button type="button" onClick={() => copyText(caseNumber)}>Copy</button>
            </div>
            <div>
              <span className="helper">Draft token</span>
              <code>{newDraftToken}</code>
              <button type="button" onClick={() => copyText(newDraftToken)}>Copy</button>
            </div>
          </div>
        </section>
      ) : null}

      {error ? <p className="error">{error}</p> : null}

      {flowMode !== 'form' ? null : !formConfig || !initialValues ? (
        <section className="card">
          <p>Loading form...</p>
        </section>
      ) : (
        <MultiStepIntakeForm
          config={formConfig}
          initialValues={initialValues}
          pending={pending}
          caseStatus={status}
          caseNumber={caseNumber}
          draftToken={draftToken}
          onEnsureDraft={handleEnsureDraft}
          onUploadAttachments={handleUploadAttachments}
          onDeleteAttachment={handleDeleteAttachment}
          onSaveDraft={handleSaveDraft}
          onSubmitCase={handleSubmit}
        />
      )}
    </div>
  );
}
