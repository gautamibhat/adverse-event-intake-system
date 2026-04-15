import { CASE_STATUS } from '../constants/referenceData.js';

function hasIdentifiableReporter(reporter) {
  return Boolean(reporter?.type) && Boolean(reporter?.email || reporter?.phone);
}

function hasIdentifiablePatient(patient) {
  const hasToken = Boolean(patient?.identifierToken);
  const hasAge = Number.isFinite(patient?.ageValue) || Boolean(patient?.ageGroup);
  return hasToken && hasAge;
}

function hasSuspectProduct(products = []) {
  return products.some((product) => product.role === 'suspect' && product.name?.trim());
}

function hasAdverseEvent(events = []) {
  return events.some((event) => event.descriptionVerbatim?.trim() || event.deathFlag);
}

function hasReviewReadyData(caseDoc) {
  const firstEvent = caseDoc.events?.[0];
  const firstSuspect = caseDoc.products?.find((p) => p.role === 'suspect');

  return Boolean(firstEvent?.onsetDate && firstSuspect?.doseText);
}

export function evaluateCaseFlags(caseDoc) {
  const minValid =
    hasIdentifiableReporter(caseDoc.reporter) &&
    hasIdentifiablePatient(caseDoc.patient) &&
    hasSuspectProduct(caseDoc.products) &&
    hasAdverseEvent(caseDoc.events);

  const reviewReady = minValid && hasReviewReadyData(caseDoc);
  const regMappingReady = reviewReady && Boolean(caseDoc.consent?.privacyAck && caseDoc.consent?.truthDeclaration);

  let status = CASE_STATUS.INCOMPLETE;
  if (regMappingReady) status = CASE_STATUS.READY_FOR_REG_MAPPING;
  else if (reviewReady) status = CASE_STATUS.READY_FOR_SAFETY_REVIEW;
  else if (minValid) status = CASE_STATUS.MINIMUM_VALID;

  return { minValid, reviewReady, regMappingReady, status };
}
