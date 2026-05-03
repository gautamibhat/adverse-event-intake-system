import assert from 'node:assert/strict';
import test from 'node:test';
import { aeCaseFormConfig } from '../src/config/consumerFieldConfig.js';
import {
  CASE_READINESS_STATUS,
  DRUG_CHARACTERIZATION_MAP,
  REPORT_TYPES_MAP
} from '../src/constants/referenceData.js';
import { evaluateCaseReadiness } from '../src/services/caseReadinessRules.js';
import { computeCaseReadinessStatus } from '../src/services/caseStatusService.js';
import { validateCase } from '../src/services/caseValidationService.js';

function formConfigWithDisabledFields(fieldPaths = []) {
  const disabled = new Set(fieldPaths);
  const config = structuredClone(aeCaseFormConfig);

  config.sections = config.sections.map((section) => ({
    ...section,
    fields: section.fields.map((field) => ({
      ...field,
      enabled: disabled.has(field.path) ? false : field.enabled
    }))
  }));

  return config;
}

function minimumValidCase(overrides = {}) {
  return {
    casenumber: 'AE-TEST-1',
    caseSubmitted: false,
    safetyreport: {},
    primarysource: [
      {
        reportergivename: 'Ada',
        reporteremail: 'ada@example.com'
      }
    ],
    patient: {
      patientinitial: 'AB'
    },
    reaction: [
      {
        primarysourcereaction: 'Headache'
      }
    ],
    drugs: [
      {
        drugcharacterization: DRUG_CHARACTERIZATION_MAP.SUSPECT,
        medicinalproduct: 'Test product'
      }
    ],
    patientdeath: {},
    summary: {},
    consent: {},
    reviewerReview: {},
    ...overrides
  };
}

function safetyReviewReadyCase(overrides = {}) {
  return minimumValidCase({
    caseSubmitted: true,
    safetyreport: {
      reporttype: REPORT_TYPES_MAP.SPONTANEOUS,
      serious: false
    },
    reaction: [
      {
        primarysourcereaction: 'Headache',
        reactionstartdate: new Date('2026-01-01')
      }
    ],
    drugs: [
      {
        drugcharacterization: DRUG_CHARACTERIZATION_MAP.SUSPECT,
        medicinalproduct: 'Test product',
        drugdosagetext: '10 mg daily'
      }
    ],
    summary: {
      narrativeincludeclinical: 'Patient developed headache after starting test product.'
    },
    ...overrides
  });
}

test('incomplete case returns Incomplete', () => {
  const result = evaluateCaseReadiness({ casenumber: 'AE-EMPTY' }, aeCaseFormConfig);

  assert.equal(result.minimumValid, false);
  assert.equal(result.readinessStatus, CASE_READINESS_STATUS.INCOMPLETE);
});

test('minimum valid case returns Minimum valid when safety review details are missing', async () => {
  const caseData = minimumValidCase();
  const result = evaluateCaseReadiness(caseData, aeCaseFormConfig);

  assert.equal(result.minimumValid, true);
  assert.equal(result.readyForSafetyReview, false);
  assert.equal(result.readinessStatus, CASE_READINESS_STATUS.MINIMUM_VALID);
  assert.equal(await computeCaseReadinessStatus(caseData, aeCaseFormConfig), CASE_READINESS_STATUS.MINIMUM_VALID);
});

test('missing reporter fails minimum-valid checks when reporter fields are enabled', async () => {
  const caseData = minimumValidCase({ primarysource: [] });
  const result = evaluateCaseReadiness(caseData, aeCaseFormConfig);
  const validation = await validateCase(caseData, aeCaseFormConfig);

  assert.equal(result.minimumValid, false);
  assert.equal(result.readinessStatus, CASE_READINESS_STATUS.INCOMPLETE);
  assert.equal(validation.isValid, false);
  assert.ok(validation.errors.some((error) => error.field === 'primarysource'));
});

test('disabled readiness-critical reporter fields are ignored consistently', async () => {
  const config = formConfigWithDisabledFields([
    'primarysource[].reportergivename',
    'primarysource[].reporterfamilyname',
    'primarysource[].reporterorganization',
    'primarysource[].reporteremail',
    'primarysource[].reporterphone',
    'primarysource[].reportercountry',
    'primarysource[].qualification'
  ]);
  const caseData = minimumValidCase({ primarysource: [] });
  const result = evaluateCaseReadiness(caseData, config);
  const validation = await validateCase(caseData, config);
  const status = await computeCaseReadinessStatus(caseData, config);

  assert.equal(result.minimumValid, true);
  assert.equal(validation.errors.some((error) => error.field === 'primarysource'), false);
  assert.equal(status, CASE_READINESS_STATUS.MINIMUM_VALID);
});

test('patient death details satisfy event/death minimum-valid logic without a reaction', () => {
  const caseData = minimumValidCase({
    reaction: [],
    patientdeath: {
      patientdeathreport: 'Reported fatal event'
    }
  });
  const result = evaluateCaseReadiness(caseData, aeCaseFormConfig);

  assert.equal(result.minimumValid, true);
  assert.equal(result.details.eventOrDeath, true);
});

test('missing suspect drug remains incomplete', () => {
  const caseData = minimumValidCase({
    drugs: [
      {
        drugcharacterization: DRUG_CHARACTERIZATION_MAP.CONCOMITANT,
        medicinalproduct: 'Background product'
      }
    ]
  });
  const result = evaluateCaseReadiness(caseData, aeCaseFormConfig);

  assert.equal(result.minimumValid, false);
  assert.equal(result.readinessStatus, CASE_READINESS_STATUS.INCOMPLETE);
});

test('review-ready case becomes Ready for safety review', async () => {
  const caseData = safetyReviewReadyCase();
  const result = evaluateCaseReadiness(caseData, aeCaseFormConfig);

  assert.equal(result.readyForSafetyReview, true);
  assert.equal(result.readyForRegMapping, false);
  assert.equal(result.readinessStatus, CASE_READINESS_STATUS.READY_FOR_SAFETY_REVIEW);
  assert.equal(await computeCaseReadinessStatus(caseData, aeCaseFormConfig), CASE_READINESS_STATUS.READY_FOR_SAFETY_REVIEW);
});

test('review-ready case with completed reviewer review becomes Ready for reg mapping', async () => {
  const caseData = safetyReviewReadyCase({
    reviewerReview: {
      reviewOutcome: 'Ready for mapping',
      reviewedBy: '507f1f77bcf86cd799439011',
      reviewedAt: new Date('2026-01-02')
    }
  });
  const result = evaluateCaseReadiness(caseData, aeCaseFormConfig);

  assert.equal(result.readyForRegMapping, true);
  assert.equal(result.readinessStatus, CASE_READINESS_STATUS.READY_FOR_REG_MAPPING);
  assert.equal(await computeCaseReadinessStatus(caseData, aeCaseFormConfig), CASE_READINESS_STATUS.READY_FOR_REG_MAPPING);
});

test('drug recurrence action validation remains enforced', async () => {
  const caseData = minimumValidCase({
    drugs: [
      {
        drugcharacterization: DRUG_CHARACTERIZATION_MAP.SUSPECT,
        medicinalproduct: 'Test product',
        drugrecurreadministration: true,
        drugrecuraction: ''
      }
    ]
  });
  const validation = await validateCase(caseData, aeCaseFormConfig);

  assert.equal(validation.isValid, false);
  assert.ok(validation.errors.some((error) => error.field === 'drugs[0].drugrecuraction'));
});

test('submission validation and status agree on minimum-valid result for the same config', async () => {
  const cases = [
    minimumValidCase(),
    minimumValidCase({ primarysource: [] }),
    minimumValidCase({ drugs: [] })
  ];

  for (const caseData of cases) {
    const validation = await validateCase(caseData, aeCaseFormConfig);
    const status = await computeCaseReadinessStatus(caseData, aeCaseFormConfig);
    const validationMinimumValid = !validation.errors.some((error) =>
      ['primarysource', 'patient', 'reaction', 'drugs'].includes(error.field)
    );

    assert.equal(
      status !== CASE_READINESS_STATUS.INCOMPLETE,
      validationMinimumValid
    );
  }
});

test('serious false counts as answered', () => {
  const result = evaluateCaseReadiness(safetyReviewReadyCase(), aeCaseFormConfig);

  assert.equal(result.details.safetyReview.seriousAnswered, true);
  assert.equal(result.readyForSafetyReview, true);
});

test('Unknown values do not satisfy readiness-critical enum fields', () => {
  const result = evaluateCaseReadiness(
    safetyReviewReadyCase({
      safetyreport: {
        reporttype: REPORT_TYPES_MAP.UNKNOWN,
        serious: false
      }
    }),
    aeCaseFormConfig
  );

  assert.equal(result.readyForSafetyReview, false);
  assert.equal(result.readinessStatus, CASE_READINESS_STATUS.MINIMUM_VALID);
  assert.ok(result.missingSafetyReviewFields.includes('Report type'));
});
