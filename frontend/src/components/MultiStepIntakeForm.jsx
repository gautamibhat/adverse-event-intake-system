import { useMemo, useState } from 'react';
import FormField from './FormField.jsx';
import StepIndicator from './StepIndicator.jsx';
import { reporterTypes, sexOptions } from '../constants/referenceData.js';

const steps = ['Reporter', 'Patient', 'Product + Event', 'Review'];

export default function MultiStepIntakeForm({ initialValues, onSaveDraft, onSubmitCase, pending, caseStatus }) {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState(initialValues);

  const helperSummary = useMemo(() => {
    const hasReporter = Boolean(values.reporter.email || values.reporter.phone);
    const hasPatient = Boolean(values.patient.identifierToken && (values.patient.ageValue || values.patient.ageGroup));
    const hasProduct = Boolean(values.products[0]?.name);
    const hasEvent = Boolean(values.events[0]?.descriptionVerbatim || values.events[0]?.deathFlag);
    return { hasReporter, hasPatient, hasProduct, hasEvent };
  }, [values]);

  function updateSection(section, field, value) {
    setValues((prev) => ({ ...prev, [section]: { ...prev[section], [field]: value } }));
  }

  function updateProduct(field, value) {
    setValues((prev) => ({ ...prev, products: [{ ...prev.products[0], [field]: value }] }));
  }

  function updateEvent(field, value) {
    setValues((prev) => ({ ...prev, events: [{ ...prev.events[0], [field]: value }] }));
  }

  async function saveDraft() {
    await onSaveDraft(values);
  }

  return (
    <section className="card">
      <StepIndicator steps={steps} currentStep={step} />

      {step === 0 ? (
        <div className="stack">
          <h2>Reporter details</h2>
          <FormField label="Reporter type" helperText="Tell us who is reporting this event.">
            <select
              value={values.reporter.type}
              onChange={(e) => updateSection('reporter', 'type', e.target.value)}
            >
              {reporterTypes.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Email" helperText="Provide email or phone so safety staff can ask clarifying questions.">
            <input value={values.reporter.email} onChange={(e) => updateSection('reporter', 'email', e.target.value)} />
          </FormField>

          <FormField label="Phone">
            <input value={values.reporter.phone} onChange={(e) => updateSection('reporter', 'phone', e.target.value)} />
          </FormField>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="stack">
          <h2>Patient details</h2>
          <FormField label="Patient initials or alias" helperText="Use initials, not full legal names.">
            <input
              value={values.patient.identifierToken}
              onChange={(e) => updateSection('patient', 'identifierToken', e.target.value)}
            />
          </FormField>

          <FormField label="Age">
            <input
              type="number"
              value={values.patient.ageValue}
              onChange={(e) => updateSection('patient', 'ageValue', Number(e.target.value || 0))}
            />
          </FormField>

          <FormField label="Sex at birth">
            <select value={values.patient.sex} onChange={(e) => updateSection('patient', 'sex', e.target.value)}>
              {sexOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="stack">
          <h2>Suspect product and event</h2>
          <FormField label="Suspect product name">
            <input value={values.products[0].name} onChange={(e) => updateProduct('name', e.target.value)} />
          </FormField>

          <FormField label="Dose (recommended)">
            <input value={values.products[0].doseText} onChange={(e) => updateProduct('doseText', e.target.value)} />
          </FormField>

          <FormField label="What happened?" helperText="Describe the adverse event in plain language.">
            <textarea
              value={values.events[0].descriptionVerbatim}
              onChange={(e) => updateEvent('descriptionVerbatim', e.target.value)}
            />
          </FormField>

          <FormField label="Event onset date">
            <input value={values.events[0].onsetDate} onChange={(e) => updateEvent('onsetDate', e.target.value)} />
          </FormField>

          <FormField label="Did this involve a death report?">
            <select
              value={values.events[0].deathFlag ? 'yes' : 'no'}
              onChange={(e) => updateEvent('deathFlag', e.target.value === 'yes')}
            >
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </FormField>

          <FormField label="I confirm the privacy notice and truth declaration">
            <input
              type="checkbox"
              checked={values.consent.privacyAck && values.consent.truthDeclaration}
              onChange={(e) => {
                updateSection('consent', 'privacyAck', e.target.checked);
                updateSection('consent', 'truthDeclaration', e.target.checked);
              }}
            />
          </FormField>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="stack">
          <h2>Review before submit</h2>
          <p>Case status preview: <strong>{caseStatus || 'incomplete'}</strong></p>
          <ul>
            <li>Identifiable reporter: {helperSummary.hasReporter ? 'Yes' : 'No'}</li>
            <li>Identifiable patient: {helperSummary.hasPatient ? 'Yes' : 'No'}</li>
            <li>Suspect product: {helperSummary.hasProduct ? 'Yes' : 'No'}</li>
            <li>Adverse event/death report: {helperSummary.hasEvent ? 'Yes' : 'No'}</li>
          </ul>
          <pre>{JSON.stringify(values, null, 2)}</pre>
          {/* TODO: Replace JSON view with a polished summary card layout. */}
        </div>
      ) : null}

      <div className="actions">
        <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || pending}>
          Back
        </button>
        <button type="button" onClick={saveDraft} disabled={pending}>
          Save draft
        </button>
        {step < steps.length - 1 ? (
          <button type="button" onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))} disabled={pending}>
            Next
          </button>
        ) : (
          <button type="button" onClick={() => onSubmitCase(values)} disabled={pending}>
            Submit case
          </button>
        )}
      </div>
    </section>
  );
}
