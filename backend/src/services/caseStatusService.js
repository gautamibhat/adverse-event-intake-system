import { getEffectiveFormConfig } from './formConfigService.js';
import { evaluateCaseReadiness } from './caseReadinessRules.js';

async function evaluate(caseDoc, formConfig = null) {
  const config = formConfig ?? await getEffectiveFormConfig({ includeDisabled: true });
  return evaluateCaseReadiness(caseDoc, config);
}

export async function getCaseReadinessFlags(caseDoc, formConfig = null) {
  const evaluation = await evaluate(caseDoc, formConfig);

  return {
    minValid: evaluation.minimumValid,
    reviewReady: evaluation.readyForSafetyReview,
    regMappingReady: evaluation.readyForRegMapping
  };
}

export async function computeCaseReadinessStatus(caseDoc, formConfig = null) {
  return (await evaluate(caseDoc, formConfig)).readinessStatus;
}

export async function getMinimumValidChecklist(caseDoc, formConfig = null) {
  const evaluation = await evaluate(caseDoc, formConfig);

  return [
    {
      key: 'reporter',
      label: 'Reporter present',
      complete: evaluation.details.identifiableReporter
    },
    {
      key: 'patient',
      label: 'Patient present',
      complete: evaluation.details.identifiablePatient
    },
    {
      key: 'suspectProduct',
      label: 'Suspect product present',
      complete: evaluation.details.suspectProduct
    },
    {
      key: 'reactionOrDeath',
      label: 'Reaction/event or death detail present',
      complete: evaluation.details.eventOrDeath
    }
  ];
}

export async function getMinimumValidAssessment(caseDoc, formConfig = null) {
  const checklist = await getMinimumValidChecklist(caseDoc, formConfig);
  const missingItems = checklist
    .filter((item) => !item.complete)
    .map((item) => item.label);

  return {
    identifiableReporter: Boolean(checklist.find((item) => item.key === 'reporter')?.complete),
    identifiablePatient: Boolean(checklist.find((item) => item.key === 'patient')?.complete),
    suspectProduct: Boolean(checklist.find((item) => item.key === 'suspectProduct')?.complete),
    eventOrDeath: Boolean(checklist.find((item) => item.key === 'reactionOrDeath')?.complete),
    missingItems,
    minimumValid: missingItems.length === 0,
    checklist
  };
}
