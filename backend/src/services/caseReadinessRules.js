import {
  ACTION_TAKEN_MAP,
  CASE_READINESS_STATUS,
  DRUG_CHARACTERIZATION_MAP,
  REACTION_OUTCOMES_MAP,
  REPORT_TYPES_MAP,
  SEX_OPTIONS_MAP
} from '../constants/referenceData.js';

const PATIENT_IDENTITY_FIELDS = [
  'patient.patientinitial',
  'patient.patientgivename',
  'patient.patientfamilyname',
  'patient.patientgpmedicalrecordnumber',
  'patient.patientspecialistrecordnumber',
  'patient.patienthospitalrecordnumber',
  'patient.patientinvestigationnumber',
  'patient.patientbirthdate',
  'patient.patientonsetage',
  'patient.patientagegroup',
  'patient.patientsex'
];

const REPORTER_IDENTITY_FIELDS = [
  'primarysource[].reportergivename',
  'primarysource[].reporterfamilyname',
  'primarysource[].reporterorganization',
  'primarysource[].reporteremail',
  'primarysource[].reporterphone',
  'primarysource[].reportercountry',
  'primarysource[].qualification'
];

const DEATH_DETAIL_FIELDS = [
  'patientdeath.patientdeathdate',
  'patientdeath.patientdeathreport',
  'patientdeath.patientautopsyyesno',
  'patientdeath.patientdetermineautopsy'
];

const SERIOUSNESS_REASON_FIELDS = [
  'safetyreport.seriousnessdeath',
  'safetyreport.seriousnesslifethreatening',
  'safetyreport.seriousnesshospitalization',
  'safetyreport.seriousnessdisabling',
  'safetyreport.seriousnesscongenitalanomali',
  'safetyreport.seriousnessother'
];

const ACCEPTABLE_REVIEW_OUTCOMES = new Set([
  'Approved',
  'Ready for reg mapping',
  'Ready for mapping',
  'Safety review complete',
  'Valid case'
]);

export function isConfigFieldEnabled(formConfig, fieldPath) {
  if (!formConfig?.sections?.length) {
    return true;
  }

  const field = formConfig.sections
    .flatMap((section) => section.fields || [])
    .find((item) => item.path === fieldPath);

  return field ? field.enabled !== false : true;
}

export function hasReadinessValue(value, { unknownValues = [] } = {}) {
  if (value === undefined || value === null) {
    return false;
  }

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

function toPlainObject(caseDoc) {
  if (!caseDoc) return {};
  if (typeof caseDoc.toObject === 'function') return caseDoc.toObject();
  return caseDoc;
}

function enabledFields(formConfig, fieldPaths) {
  return fieldPaths.filter((fieldPath) => isConfigFieldEnabled(formConfig, fieldPath));
}

function disabledFieldsSatisfy(formConfig, fieldPaths) {
  return enabledFields(formConfig, fieldPaths).length === 0;
}

function fieldName(configPath) {
  return configPath.split('.').pop().replace('[]', '');
}

function getEnabledFieldNames(formConfig, fieldPaths) {
  return enabledFields(formConfig, fieldPaths).map(fieldName);
}

function hasAnyEnabledValue(source = {}, fieldNames = [], options = {}) {
  return fieldNames.some((name) => hasReadinessValue(source?.[name], options));
}

function hasIdentifiablePatient(caseData, formConfig) {
  if (disabledFieldsSatisfy(formConfig, PATIENT_IDENTITY_FIELDS)) {
    return true;
  }

  const patient = caseData.patient || {};
  const fieldNames = getEnabledFieldNames(formConfig, PATIENT_IDENTITY_FIELDS);

  return fieldNames.some((name) => {
    const unknownValues = name === 'patientsex'
      ? [SEX_OPTIONS_MAP.UNKNOWN, SEX_OPTIONS_MAP.NOT_SPECIFIED]
      : [];
    return hasReadinessValue(patient[name], { unknownValues });
  });
}

function hasIdentifiableReporter(caseData, formConfig) {
  if (disabledFieldsSatisfy(formConfig, REPORTER_IDENTITY_FIELDS)) {
    return true;
  }

  const reporters = Array.isArray(caseData.primarysource) ? caseData.primarysource : [];
  const fieldNames = getEnabledFieldNames(formConfig, REPORTER_IDENTITY_FIELDS);

  return reporters.some((reporter) => hasAnyEnabledValue(reporter, fieldNames));
}

function hasAtLeastOneReaction(caseData, formConfig) {
  const reactionPath = 'reaction[].primarysourcereaction';

  if (!isConfigFieldEnabled(formConfig, reactionPath)) {
    return true;
  }

  const reactions = Array.isArray(caseData.reaction) ? caseData.reaction : [];
  return reactions.some((reaction) => hasReadinessValue(reaction?.primarysourcereaction));
}

function hasDeathDetail(caseData, formConfig) {
  if (disabledFieldsSatisfy(formConfig, DEATH_DETAIL_FIELDS)) {
    return true;
  }

  const patientdeath = caseData.patientdeath || {};
  const fieldNames = getEnabledFieldNames(formConfig, DEATH_DETAIL_FIELDS);

  return hasAnyEnabledValue(patientdeath, fieldNames);
}

function hasReactionOrDeath(caseData, formConfig) {
  return hasAtLeastOneReaction(caseData, formConfig) || hasDeathDetail(caseData, formConfig);
}

function hasAtLeastOneSuspectDrug(caseData, formConfig) {
  const requiredPaths = [
    'drugs[].drugcharacterization',
    'drugs[].medicinalproduct'
  ];

  if (disabledFieldsSatisfy(formConfig, requiredPaths)) {
    return true;
  }

  if (!requiredPaths.every((fieldPath) => isConfigFieldEnabled(formConfig, fieldPath))) {
    return true;
  }

  const drugs = Array.isArray(caseData.drugs) ? caseData.drugs : [];

  return drugs.some((drug) =>
    drug?.drugcharacterization === DRUG_CHARACTERIZATION_MAP.SUSPECT &&
    hasReadinessValue(drug?.medicinalproduct)
  );
}

function hasReportType(caseData, formConfig) {
  if (!isConfigFieldEnabled(formConfig, 'safetyreport.reporttype')) {
    return true;
  }

  return hasReadinessValue(caseData.safetyreport?.reporttype, {
    unknownValues: [REPORT_TYPES_MAP.UNKNOWN]
  });
}

function hasSeriousAnswered(caseData, formConfig) {
  if (!isConfigFieldEnabled(formConfig, 'safetyreport.serious')) {
    return true;
  }

  return caseData.safetyreport?.serious === true || caseData.safetyreport?.serious === false;
}

function seriousnessDetailsAreConsistent(caseData, formConfig) {
  const safetyreport = caseData.safetyreport || {};

  if (safetyreport.serious !== true) {
    return true;
  }

  if (!SERIOUSNESS_REASON_FIELDS.some((fieldPath) => isConfigFieldEnabled(formConfig, fieldPath))) {
    return true;
  }

  return SERIOUSNESS_REASON_FIELDS.some((fieldPath) =>
    isConfigFieldEnabled(formConfig, fieldPath) && safetyreport[fieldName(fieldPath)] === true
  );
}

function seriousnessDeathDetailsAreConsistent(caseData, formConfig) {
  if (caseData.safetyreport?.seriousnessdeath !== true) {
    return true;
  }

  const deathFields = [
    'patientdeath.patientdeathdate',
    'patientdeath.patientdeathreport'
  ];

  if (disabledFieldsSatisfy(formConfig, deathFields)) {
    return true;
  }

  const patientdeath = caseData.patientdeath || {};
  return enabledFields(formConfig, deathFields)
    .some((fieldPath) => hasReadinessValue(patientdeath[fieldName(fieldPath)]));
}

function reactionClinicalDetailsExist(caseData, formConfig) {
  const reactionNamePath = 'reaction[].primarysourcereaction';
  const detailPaths = [
    'reaction[].reactionstartdate',
    'reaction[].reactionoutcome',
    'reaction[].reactionduration'
  ];

  if (!isConfigFieldEnabled(formConfig, reactionNamePath) && disabledFieldsSatisfy(formConfig, detailPaths)) {
    return true;
  }

  const reactions = Array.isArray(caseData.reaction) ? caseData.reaction : [];
  const enabledDetailPaths = enabledFields(formConfig, detailPaths);

  return reactions.some((reaction) => {
    const hasReactionName = !isConfigFieldEnabled(formConfig, reactionNamePath) ||
      hasReadinessValue(reaction?.primarysourcereaction);

    if (!hasReactionName) {
      return false;
    }

    if (!enabledDetailPaths.length) {
      return true;
    }

    return enabledDetailPaths.some((fieldPath) => {
      const name = fieldName(fieldPath);
      const unknownValues = name === 'reactionoutcome'
        ? [REACTION_OUTCOMES_MAP.UNKNOWN]
        : [];

      return hasReadinessValue(reaction?.[name], { unknownValues });
    });
  });
}

function suspectDrugClinicalDetailsExist(caseData, formConfig) {
  const productPath = 'drugs[].medicinalproduct';
  const characterizationPath = 'drugs[].drugcharacterization';
  const detailPaths = [
    'drugs[].drugdosagetext',
    'drugs[].drugstructuredosagenumb',
    'drugs[].drugadministrationroute',
    'drugs[].drugstartdate',
    'drugs[].drugindication',
    'drugs[].actiondrug'
  ];

  if (
    !isConfigFieldEnabled(formConfig, productPath) &&
    !isConfigFieldEnabled(formConfig, characterizationPath) &&
    disabledFieldsSatisfy(formConfig, detailPaths)
  ) {
    return true;
  }

  const drugs = Array.isArray(caseData.drugs) ? caseData.drugs : [];
  const enabledDetailPaths = enabledFields(formConfig, detailPaths);

  return drugs.some((drug) => {
    const isSuspect = !isConfigFieldEnabled(formConfig, characterizationPath) ||
      drug?.drugcharacterization === DRUG_CHARACTERIZATION_MAP.SUSPECT;
    const hasProduct = !isConfigFieldEnabled(formConfig, productPath) ||
      hasReadinessValue(drug?.medicinalproduct);

    if (!isSuspect || !hasProduct) {
      return false;
    }

    if (!enabledDetailPaths.length) {
      return true;
    }

    return enabledDetailPaths.some((fieldPath) => {
      const name = fieldName(fieldPath);
      const unknownValues = ['drugadministrationroute', 'actiondrug'].includes(name)
        ? [ACTION_TAKEN_MAP.UNKNOWN, 'Unknown']
        : [];

      return hasReadinessValue(drug?.[name], { unknownValues });
    });
  });
}

function hasNarrative(caseData, formConfig) {
  if (!isConfigFieldEnabled(formConfig, 'summary.narrativeincludeclinical')) {
    return true;
  }

  return hasReadinessValue(caseData.summary?.narrativeincludeclinical);
}

function hasReviewerReview(caseData) {
  const review = caseData.reviewerReview || {};

  return (
    hasReadinessValue(review.reviewOutcome) &&
    ACCEPTABLE_REVIEW_OUTCOMES.has(String(review.reviewOutcome).trim()) &&
    hasReadinessValue(review.reviewedBy) &&
    hasReadinessValue(review.reviewedAt)
  );
}

export function evaluateMinimumValidCase(caseDoc, formConfig = null) {
  const caseData = toPlainObject(caseDoc);
  const details = {
    identifiableReporter: hasIdentifiableReporter(caseData, formConfig),
    identifiablePatient: hasIdentifiablePatient(caseData, formConfig),
    suspectProduct: hasAtLeastOneSuspectDrug(caseData, formConfig),
    eventOrDeath: hasReactionOrDeath(caseData, formConfig)
  };
  const missingMinimumFields = [];

  if (!details.identifiableReporter) missingMinimumFields.push('Reporter present');
  if (!details.identifiablePatient) missingMinimumFields.push('Patient present');
  if (!details.suspectProduct) missingMinimumFields.push('Suspect product present');
  if (!details.eventOrDeath) missingMinimumFields.push('Reaction/event or death detail present');

  return {
    minimumValid: missingMinimumFields.length === 0,
    missingMinimumFields,
    details
  };
}

export function evaluateSafetyReviewReadiness(caseDoc, formConfig = null) {
  const caseData = toPlainObject(caseDoc);
  const minimum = evaluateMinimumValidCase(caseData, formConfig);
  const checks = {
    caseSubmitted: caseData.caseSubmitted === true,
    reportType: hasReportType(caseData, formConfig),
    seriousAnswered: hasSeriousAnswered(caseData, formConfig),
    seriousnessConsistent: seriousnessDetailsAreConsistent(caseData, formConfig),
    seriousnessDeathConsistent: seriousnessDeathDetailsAreConsistent(caseData, formConfig),
    reactionClinicalDetails: reactionClinicalDetailsExist(caseData, formConfig),
    suspectDrugClinicalDetails: suspectDrugClinicalDetailsExist(caseData, formConfig),
    narrative: hasNarrative(caseData, formConfig)
  };
  const missingSafetyReviewFields = [];

  if (!checks.caseSubmitted) missingSafetyReviewFields.push('Case submitted');
  if (!checks.reportType) missingSafetyReviewFields.push('Report type');
  if (!checks.seriousAnswered) missingSafetyReviewFields.push('Seriousness answered');
  if (!checks.seriousnessConsistent) missingSafetyReviewFields.push('Seriousness reason');
  if (!checks.seriousnessDeathConsistent) missingSafetyReviewFields.push('Death detail');
  if (!checks.reactionClinicalDetails) missingSafetyReviewFields.push('Reaction clinical detail');
  if (!checks.suspectDrugClinicalDetails) missingSafetyReviewFields.push('Suspect drug clinical detail');
  if (!checks.narrative) missingSafetyReviewFields.push('Case narrative');

  return {
    ...minimum,
    readyForSafetyReview: minimum.minimumValid && missingSafetyReviewFields.length === 0,
    missingSafetyReviewFields,
    details: {
      ...minimum.details,
      safetyReview: checks
    }
  };
}

export function evaluateRegMappingReadiness(caseDoc, formConfig = null) {
  const caseData = toPlainObject(caseDoc);
  const safety = evaluateSafetyReviewReadiness(caseData, formConfig);
  const checks = {
    reviewerReviewComplete: hasReviewerReview(caseData),
    noCriticalMappingBlockers: safety.minimumValid && safety.missingSafetyReviewFields.length === 0
  };
  const missingRegMappingFields = [];

  if (!checks.reviewerReviewComplete) missingRegMappingFields.push('Reviewer review complete');
  if (!checks.noCriticalMappingBlockers) missingRegMappingFields.push('No critical mapping blockers');

  return {
    ...safety,
    readyForRegMapping: safety.readyForSafetyReview && missingRegMappingFields.length === 0,
    missingRegMappingFields,
    details: {
      ...safety.details,
      regMapping: checks
    }
  };
}

export function evaluateCaseReadiness(caseDoc, formConfig = null) {
  const evaluation = evaluateRegMappingReadiness(caseDoc, formConfig);
  let readinessStatus = CASE_READINESS_STATUS.READY_FOR_REG_MAPPING;

  if (!evaluation.minimumValid) {
    readinessStatus = CASE_READINESS_STATUS.INCOMPLETE;
  } else if (!evaluation.readyForSafetyReview) {
    readinessStatus = CASE_READINESS_STATUS.MINIMUM_VALID;
  } else if (!evaluation.readyForRegMapping) {
    readinessStatus = CASE_READINESS_STATUS.READY_FOR_SAFETY_REVIEW;
  }

  return {
    ...evaluation,
    isMinimumValid: evaluation.minimumValid,
    isReadyForSafetyReview: evaluation.readyForSafetyReview,
    isReadyForRegMapping: evaluation.readyForRegMapping,
    missing: [
      ...evaluation.missingMinimumFields,
      ...evaluation.missingSafetyReviewFields,
      ...evaluation.missingRegMappingFields
    ],
    readinessStatus
  };
}
