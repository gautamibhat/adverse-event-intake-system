import { useEffect, useMemo, useState } from 'react';
import MultiStepIntakeForm from '../components/MultiStepIntakeForm.jsx';
import { createDraftCase, saveDraftCase, submitCase } from '../api/caseApi.js';

const initialModel = {
  reporter: {
    type: 'patient',
    email: '',
    phone: '',
    countryCode: 'US'
  },
  patient: {
    identifierToken: '',
    ageValue: '',
    ageGroup: '',
    sex: 'unknown',
    countryCode: 'US'
  },
  products: [{ role: 'suspect', name: '', doseText: '', route: '', indication: '' }],
  events: [{ descriptionVerbatim: '', onsetDate: '', onsetPrecision: 'unknown', deathFlag: false }],
  consent: { privacyAck: false, truthDeclaration: false }
};

export default function ConsumerWizardPage() {
  const [caseId, setCaseId] = useState('');
  const [caseNumber, setCaseNumber] = useState('');
  const [status, setStatus] = useState('incomplete');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function initDraft() {
      setPending(true);
      try {
        const draft = await createDraftCase();
        setCaseId(draft._id);
        setCaseNumber(draft.caseNumber);
        setStatus(draft.status);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to create draft case.');
      } finally {
        setPending(false);
      }
    }

    initDraft();
  }, []);

  const heading = useMemo(() => {
    if (!caseNumber) return 'Creating your draft case...';
    return `Case ${caseNumber}`;
  }, [caseNumber]);

  async function handleSaveDraft(values) {
    if (!caseId) return;
    setPending(true);
    setError('');
    try {
      const saved = await saveDraftCase(caseId, values);
      setStatus(saved.status);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save draft');
    } finally {
      setPending(false);
    }
  }

  async function handleSubmit(values) {
    if (!caseId) return;
    setPending(true);
    setError('');

    try {
      await saveDraftCase(caseId, values);
      const submitted = await submitCase(caseId);
      setStatus(submitted.status);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit case');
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
          This starter flow intentionally captures only core sections (reporter, patient, suspect product, event, consent). TODO:
          add other PRD sections progressively.
        </p>
      </section>

      {error ? <p className="error">{error}</p> : null}

      <MultiStepIntakeForm
        initialValues={initialModel}
        pending={pending}
        caseStatus={status}
        onSaveDraft={handleSaveDraft}
        onSubmitCase={handleSubmit}
      />
    </div>
  );
}
