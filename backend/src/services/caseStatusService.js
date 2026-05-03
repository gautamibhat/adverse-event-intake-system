import {
  CASE_STATUS_MAP,
  DRUG_CHARACTERIZATION_MAP
} from '../constants/referenceData.js';

function hasIdentifiablePrimarySource(primarysource = []) {
  if (!Array.isArray(primarysource)) {
    return false;
  }

  return primarysource.some((reporter) =>
    hasAnyValue(reporter, [
      'reportergivename',
      'reporterfamilyname',
      'reporterorganization',
      'reporterdepartment',
      'reportercity',
      'reportercountry',
      'qualification',
      'reporteremail',
      'reporterphone'
    ])
  );
}

function hasIdentifiablePatient(patient = {}) {
  return hasAnyValue(patient, [
    'patientinitial',
    'patientgivename',
    'patientfamilyname',
    'patientgpmedicalrecordnumber',
    'patientspecialistrecordnumber',
    'patienthospitalrecordnumber',
    'patientinvestigationnumber',
    'patientbirthdate',
    'patientonsetage',
    'patientagegroup',
    'patientsex'
  ]);
}

function hasSuspectDrug(drugs = []) {
  if (!Array.isArray(drugs)) {
    return false;
  }

  return drugs.some((drug) => {
    const isSuspect = drug?.drugcharacterization === DRUG_CHARACTERIZATION_MAP.SUSPECT;
    const hasProductName = hasValue(drug?.medicinalproduct);

    return isSuspect && hasProductName;
  });
}

function hasAdverseReaction(reaction = []) {
  if (!Array.isArray(reaction)) {
    return false;
  }

  return reaction.some((item) =>
    hasAnyValue(item, [
      'primarysourcereaction',
      'reactionmeddraversionpt',
      'reactionmeddrapt',
      'reactionstartdate',
      'reactionoutcome'
    ])
  );
}

function hasDeathReport(patientdeath = {}) {
  return hasAnyValue(patientdeath, [
    'patientdeathdate',
    'patientdeathreport',
    'patientautopsyyesno',
    'patientdetermineautopsy'
  ]);
}

function hasAdverseEventOrDeath(caseDoc) {
  return (
    hasAdverseReaction(caseDoc.reaction) ||
    hasDeathReport(caseDoc.patientdeath)
  );
}

function hasReviewReadyData(caseDoc) {
  const firstReaction = Array.isArray(caseDoc.reaction)
    ? caseDoc.reaction[0]
    : null;

  const firstSuspectDrug = Array.isArray(caseDoc.drugs)
    ? caseDoc.drugs.find((drug) => drug?.drugcharacterization === DRUG_CHARACTERIZATION_MAP.SUSPECT)
    : null;

  const hasReactionTiming = hasAnyValue(firstReaction, [
    'reactionstartdate',
    'reactionenddate'
  ]);

  const hasDrugTreatmentInfo = hasAnyValue(firstSuspectDrug, [
    'drugstartdate',
    'drugenddate',
    'drugdosagetext',
    'drugstructuredosagenumb',
    'drugstructuredosageunit',
    'drugadministrationroute'
  ]);

  return hasReactionTiming && hasDrugTreatmentInfo;
}

function hasConsentForRegMapping(consent = {}) {
  return consent?.consentObtained === true;
}

export function evaluateCaseFlags(caseDoc) {
  const minValid =
    hasIdentifiablePrimarySource(caseDoc.primarysource) &&
    hasIdentifiablePatient(caseDoc.patient) &&
    hasSuspectDrug(caseDoc.drugs) &&
    hasAdverseEventOrDeath(caseDoc);

  const reviewReady = minValid && hasReviewReadyData(caseDoc);

  const regMappingReady =
    reviewReady && hasConsentForRegMapping(caseDoc.consent);

  let status = CASE_STATUS_MAP.INCOMPLETE;

  if (regMappingReady) {
    status = CASE_STATUS_MAP.READY_FOR_REG_MAPPING;
  } else if (reviewReady) {
    status = CASE_STATUS_MAP.READY_FOR_SAFETY_REVIEW;
  } else if (minValid) {
    status = CASE_STATUS_MAP.MINIMUM_VALID;
  }

  return {
    minValid,
    reviewReady,
    regMappingReady,
    status
  };
}

export function getMinimumValidChecklist(caseDoc) {
  const checklist = [
    {
      key: 'reporter',
      label: 'Reporter present',
      complete: hasIdentifiablePrimarySource(caseDoc.primarysource)
    },
    {
      key: 'patient',
      label: 'Patient present',
      complete: hasIdentifiablePatient(caseDoc.patient)
    },
    {
      key: 'suspectProduct',
      label: 'Suspect product present',
      complete: hasSuspectDrug(caseDoc.drugs)
    },
    {
      key: 'reactionOrDeath',
      label: 'Reaction/event or death detail present',
      complete: hasAdverseEventOrDeath(caseDoc)
    }
  ];

  return checklist;
}

export function getMinimumValidAssessment(caseDoc) {
  const checklist = getMinimumValidChecklist(caseDoc);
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

function hasAnyValue(source = {}, fieldNames = []) {
  if (!source || typeof source !== 'object') {
    return false;
  }

  return fieldNames.some((fieldName) => hasValue(source[fieldName]));
}

function hasValue(value) {
  if (value === undefined || value === null) {
    return false;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();

    return normalized !== '' && normalized !== 'unknown';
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
