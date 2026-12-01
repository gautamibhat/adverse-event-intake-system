import crypto from 'crypto';
import mongoose from 'mongoose';

import { connectToDatabase, setupMongoEvents } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { validatePasswordStrength } from '../src/services/userService.js';
import { ROLES } from '../src/constants/auth.js';

import {
  ACTION_TAKEN_MAP,
  AGE_GROUPS_MAP,
  AGE_UNITS_MAP,
  DRUG_ADMINISTRATION_ROUTES_MAP,
  DRUG_CHARACTERIZATION_MAP,
  DURATION_UNITS_MAP,
  REACTION_OUTCOMES_MAP,
  REPORTER_QUALIFICATION_MAP,
  REPORTER_TITLES_MAP,
  REPORT_TYPES_MAP,
  SEX_OPTIONS_MAP,
  caseFollowUpStatusMap
} from '../src/constants/referenceData.js';

import { AuditLog } from '../src/models/AuditLog.js';
import { Case } from '../src/models/Case.js';
import { FollowUpRequest } from '../src/models/FollowUpRequest.js';
import { FormFieldOverride } from '../src/models/FormFieldOverride.js';
import { RefreshToken } from '../src/models/RefreshToken.js';
import { SystemSettings } from '../src/models/SystemSettings.js';
import { User } from '../src/models/User.js';

import { computeCaseReadinessStatus } from '../src/services/caseStatusService.js';
import { getSystemSettings } from '../src/services/systemSettingsService.js';

/**
 * Run:
 * cd backend
 * MOCK_RESET_CONFIRM=true npm run seed:mock
 *
 * Optional:
 * MOCK_RESET_CONFIRM=true MOCK_CASE_COUNT=150 MOCK_USER_PASSWORD=<local-password> npm run seed:mock
 */

const MOCK_CASE_COUNT = Math.max(
  Number.parseInt(process.env.MOCK_CASE_COUNT || '120', 10),
  100
);

const MOCK_USER_PASSWORD = process.env.MOCK_USER_PASSWORD || '';
const MOCK_DRAFT_TOKEN = process.env.MOCK_DRAFT_TOKEN || crypto.randomBytes(24).toString('base64url');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const MODELS_TO_SYNC = [
  AuditLog,
  Case,
  FollowUpRequest,
  FormFieldOverride,
  RefreshToken,
  SystemSettings,
  User
];

function daysAgo(days) {
  const date = new Date(Date.now() - days * MS_PER_DAY);
  date.setHours(10, 0, 0, 0);
  return date;
}

function addDays(date, days) {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

function pick(items, index) {
  return items[index % items.length];
}

function makeDraftTokenHash(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function assertSafeReset() {
  if (!MOCK_USER_PASSWORD) {
    throw new Error('Set MOCK_USER_PASSWORD to a local password before resetting demo data.');
  }
  validatePasswordStrength(MOCK_USER_PASSWORD);
  if (env.nodeEnv === 'production') {
    throw new Error('Refusing to wipe data because NODE_ENV=production.');
  }

  if (process.env.MOCK_RESET_CONFIRM !== 'true') {
    throw new Error(
      'This script deletes all MongoDB documents. Run with MOCK_RESET_CONFIRM=true to confirm.'
    );
  }

  const dbName = mongoose.connection.name;

  if (!dbName || ['admin', 'local', 'config'].includes(dbName)) {
    throw new Error(`Refusing to wipe unsafe database: ${dbName || '(unknown)'}`);
  }
}

async function syncIndexes() {
  await Promise.all(MODELS_TO_SYNC.map((model) => model.syncIndexes()));
}

async function seedUsers() {
  const users = [
    {
      email: process.env.MOCK_ADMIN_EMAIL || 'admin1@example.com',
      name: 'Admin User 1',
      role: ROLES.ADMIN
    },
    {
      email: process.env.MOCK_REVIEWER_EMAIL || 'reviewer1@example.com',
      name: 'Safety Reviewer 1',
      role: ROLES.REVIEWER
    },
    {
      email: process.env.MOCK_REVIEWER2_EMAIL || 'reviewer2@example.com',
      name: 'Safety Reviewer 2',
      role: ROLES.REVIEWER
    },
    {
      email: process.env.MOCK_REVIEWER3_EMAIL || 'reviewer3@example.com',
      name: 'Regulatory Reviewer 3',
      role: ROLES.REVIEWER
    },
    {
      email: process.env.MOCK_REVIEWER4_EMAIL || 'reviewer4@example.com',
      name: 'Medical Reviewer 4',
      role: ROLES.REVIEWER
    }
  ].map((user) => ({
    ...user,
    email: user.email.toLowerCase().trim(),
    active: true,
    mustChangePassword: false,
    passwordHash: User.buildPasswordHash(MOCK_USER_PASSWORD)
  }));

  const insertedUsers = await User.insertMany(users);

  return {
    users: insertedUsers,
    admin: insertedUsers.find((user) => user.role === ROLES.ADMIN),
    reviewers: insertedUsers.filter((user) => user.role === ROLES.REVIEWER)
  };
}

const reporterTemplates = [
  {
    reportertitle: REPORTER_TITLES_MAP.DR,
    reportergivename: 'Asha',
    reporterfamilyname: 'Menon',
    reporterorganization: 'CityCare Medical Centre',
    reporterdepartment: 'General Medicine',
    reportercity: 'Cork',
    reportercountry: 'Ireland',
    qualification: REPORTER_QUALIFICATION_MAP.PHYSICIAN,
    reporteremail: 'asha.menon@examplehospital.test',
    reporterphone: '+353210000001',
    followupconsent: true
  },
  {
    reportertitle: REPORTER_TITLES_MAP.MR,
    reportergivename: 'Daniel',
    reporterfamilyname: 'OBrien',
    reporterorganization: 'Harbour Pharmacy',
    reporterdepartment: 'Community Pharmacy',
    reportercity: 'Galway',
    reportercountry: 'Ireland',
    qualification: REPORTER_QUALIFICATION_MAP.PHARMACIST,
    reporteremail: 'daniel.obrien@examplepharmacy.test',
    reporterphone: '+353910000002',
    followupconsent: true
  },
  {
    reportertitle: REPORTER_TITLES_MAP.MS,
    reportergivename: 'Leah',
    reporterfamilyname: 'Murphy',
    reporterorganization: 'Self-reported consumer',
    reportercity: 'Dublin',
    reportercountry: 'Ireland',
    qualification: REPORTER_QUALIFICATION_MAP.CONSUMER_NON_HCP,
    reporteremail: 'leah.murphy@example.test',
    reporterphone: '+353100000003',
    followupconsent: false
  },
  {
    reportertitle: REPORTER_TITLES_MAP.PROF,
    reportergivename: 'Ravi',
    reporterfamilyname: 'Shah',
    reporterorganization: 'University Hospital Limerick',
    reporterdepartment: 'Emergency Medicine',
    reportercity: 'Limerick',
    reportercountry: 'Ireland',
    qualification: REPORTER_QUALIFICATION_MAP.PHYSICIAN,
    reporteremail: 'ravi.shah@examplehospital.test',
    reporterphone: '+353610000004',
    followupconsent: true
  }
];

const scenarios = [
  {
    product: 'Amoxicillin',
    indication: 'acute sinusitis',
    dose: '500 mg three times daily',
    route: DRUG_ADMINISTRATION_ROUTES_MAP.ORAL,
    reactions: ['Rash', 'Urticaria'],
    outcome: REACTION_OUTCOMES_MAP.RECOVERED,
    action: ACTION_TAKEN_MAP.WITHDRAWN,
    medicalHistory: 'Seasonal allergic rhinitis. No previous beta-lactam allergy documented.',
    testName: 'Eosinophil count',
    testResult: '0.7',
    testUnit: '10^9/L',
    relatedness: 'Probable'
  },
  {
    product: 'Ibuprofen',
    indication: 'musculoskeletal pain',
    dose: '400 mg every 8 hours as needed',
    route: DRUG_ADMINISTRATION_ROUTES_MAP.ORAL,
    reactions: ['Gastrointestinal haemorrhage', 'Abdominal pain'],
    outcome: REACTION_OUTCOMES_MAP.RECOVERING,
    action: ACTION_TAKEN_MAP.WITHDRAWN,
    serious: true,
    hospitalization: true,
    medicalHistory: 'History of dyspepsia and occasional reflux symptoms.',
    testName: 'Haemoglobin',
    testResult: '9.8',
    testUnit: 'g/dL',
    relatedness: 'Possible'
  },
  {
    product: 'Metformin',
    indication: 'type 2 diabetes mellitus',
    dose: '1000 mg twice daily',
    route: DRUG_ADMINISTRATION_ROUTES_MAP.ORAL,
    reactions: ['Diarrhoea', 'Nausea'],
    outcome: REACTION_OUTCOMES_MAP.RECOVERED,
    action: ACTION_TAKEN_MAP.DOSE_REDUCED,
    medicalHistory: 'Type 2 diabetes mellitus. Normal renal function at baseline.',
    testName: 'Serum creatinine',
    testResult: '78',
    testUnit: 'umol/L',
    relatedness: 'Possible'
  },
  {
    product: 'Atorvastatin',
    indication: 'hypercholesterolaemia',
    dose: '40 mg once daily at night',
    route: DRUG_ADMINISTRATION_ROUTES_MAP.ORAL,
    reactions: ['Myalgia', 'Blood creatine phosphokinase increased'],
    outcome: REACTION_OUTCOMES_MAP.RECOVERING,
    action: ACTION_TAKEN_MAP.WITHDRAWN,
    medicalHistory: 'Hyperlipidaemia. No known neuromuscular disease.',
    testName: 'Creatine kinase',
    testResult: '685',
    testUnit: 'U/L',
    relatedness: 'Probable'
  },
  {
    product: 'Sertraline',
    indication: 'anxiety disorder',
    dose: '50 mg once daily',
    route: DRUG_ADMINISTRATION_ROUTES_MAP.ORAL,
    reactions: ['Insomnia', 'Headache'],
    outcome: REACTION_OUTCOMES_MAP.NOT_RECOVERED,
    action: ACTION_TAKEN_MAP.UNCHANGED,
    medicalHistory: 'Anxiety disorder treated in primary care.',
    testName: 'Blood pressure',
    testResult: '126/78',
    testUnit: 'mmHg',
    relatedness: 'Possible'
  },
  {
    product: 'Lisinopril',
    indication: 'hypertension',
    dose: '10 mg once daily',
    route: DRUG_ADMINISTRATION_ROUTES_MAP.ORAL,
    reactions: ['Angioedema', 'Dyspnoea'],
    outcome: REACTION_OUTCOMES_MAP.RECOVERED,
    action: ACTION_TAKEN_MAP.WITHDRAWN,
    serious: true,
    lifeThreatening: true,
    medicalHistory: 'Hypertension. No prior angioedema recorded.',
    testName: 'Oxygen saturation',
    testResult: '91',
    testUnit: '%',
    relatedness: 'Probable'
  },
  {
    product: 'Semaglutide',
    indication: 'type 2 diabetes mellitus',
    dose: '0.5 mg once weekly',
    route: DRUG_ADMINISTRATION_ROUTES_MAP.SUBCUTANEOUS,
    reactions: ['Vomiting', 'Dehydration'],
    outcome: REACTION_OUTCOMES_MAP.RECOVERING,
    action: ACTION_TAKEN_MAP.DOSE_REDUCED,
    serious: true,
    hospitalization: true,
    medicalHistory: 'Type 2 diabetes mellitus and obesity.',
    testName: 'Serum sodium',
    testResult: '132',
    testUnit: 'mmol/L',
    relatedness: 'Possible'
  },
  {
    product: 'Ciprofloxacin',
    indication: 'urinary tract infection',
    dose: '500 mg twice daily',
    route: DRUG_ADMINISTRATION_ROUTES_MAP.ORAL,
    reactions: ['Tendon pain', 'Gait disturbance'],
    outcome: REACTION_OUTCOMES_MAP.RECOVERING,
    action: ACTION_TAKEN_MAP.WITHDRAWN,
    medicalHistory: 'Recurrent urinary tract infections.',
    testName: 'C-reactive protein',
    testResult: '18',
    testUnit: 'mg/L',
    relatedness: 'Possible'
  },
  {
    product: 'Warfarin',
    indication: 'atrial fibrillation',
    dose: '5 mg once daily adjusted by INR',
    route: DRUG_ADMINISTRATION_ROUTES_MAP.ORAL,
    reactions: ['International normalised ratio increased', 'Epistaxis'],
    outcome: REACTION_OUTCOMES_MAP.RECOVERED,
    action: ACTION_TAKEN_MAP.DOSE_REDUCED,
    serious: true,
    otherSerious: true,
    medicalHistory: 'Atrial fibrillation. Variable dietary vitamin K intake.',
    testName: 'INR',
    testResult: '5.6',
    testUnit: 'ratio',
    relatedness: 'Probable'
  },
  {
    product: 'Insulin glargine',
    indication: 'type 1 diabetes mellitus',
    dose: '24 units once daily at bedtime',
    route: DRUG_ADMINISTRATION_ROUTES_MAP.SUBCUTANEOUS,
    reactions: ['Hypoglycaemia', 'Loss of consciousness'],
    outcome: REACTION_OUTCOMES_MAP.RECOVERED,
    action: ACTION_TAKEN_MAP.DOSE_REDUCED,
    serious: true,
    lifeThreatening: true,
    medicalHistory: 'Type 1 diabetes mellitus. Recent reduced appetite.',
    testName: 'Blood glucose',
    testResult: '2.1',
    testUnit: 'mmol/L',
    relatedness: 'Probable'
  }
];

const firstNames = [
  'Maya',
  'Noah',
  'Isha',
  'Liam',
  'Sara',
  'Ethan',
  'Anika',
  'Oscar',
  'Nina',
  'Ryan',
  'Meera',
  'Adam'
];

const lastNames = [
  'Nair',
  'Walsh',
  'Khan',
  'Byrne',
  'Patel',
  'Kelly',
  'Singh',
  'OConnor',
  'Das',
  'Murphy',
  'Sharma',
  'Doyle'
];

function getVariant(index) {
  const bucket = index % 12;

  if (bucket === 0) return 'incomplete_draft';
  if (bucket === 1) return 'minimum_valid_draft';
  if (bucket === 2) return 'minimum_valid_submitted';
  if ([3, 4, 5, 6].includes(bucket)) return 'ready_for_safety_review';
  if ([7, 8, 9].includes(bucket)) return 'ready_for_reg_mapping';
  if (bucket === 10) return 'high_priority';
  return 'follow_up_pending';
}

function buildPatient(index, scenario) {
  const age = 18 + ((index * 7) % 68);
  const firstName = pick(firstNames, index);
  const lastName = pick(lastNames, index);

  const sex =
    index % 3 === 0
      ? SEX_OPTIONS_MAP.FEMALE
      : index % 3 === 1
        ? SEX_OPTIONS_MAP.MALE
        : SEX_OPTIONS_MAP.NOT_SPECIFIED;

  return {
    patientinitial: `${firstName[0]}${lastName[0]}`,
    patientonsetage: age,
    patientonsetageunit: AGE_UNITS_MAP.YEAR,
    patientagegroup: age >= 65 ? AGE_GROUPS_MAP.ELDERLY : AGE_GROUPS_MAP.ADULT,
    patientsex: sex,
    patientweight: 48 + ((index * 5) % 45),
    patientheight: 152 + ((index * 3) % 35),
    patienthospitalrecordnumber: `MRN-${String(400000 + index).padStart(6, '0')}`,
    patientmedicalhistorytext: scenario.medicalHistory,
    resultstestsprocedures: `${scenario.testName}: ${scenario.testResult} ${scenario.testUnit}.`
  };
}

function buildReporter(index, variant) {
  if (variant === 'incomplete_draft' && index % 2 === 0) {
    return [];
  }

  const reporter = { ...pick(reporterTemplates, index) };

  if (variant === 'minimum_valid_submitted' && index % 3 === 0) {
    reporter.reporteremail = '';
    reporter.reporterphone = '';
  }

  return [reporter];
}

function buildSafetyReport(scenario, variant) {
  const fatal = variant === 'fatal';
  const serious = Boolean(
    scenario.serious ||
      scenario.hospitalization ||
      scenario.lifeThreatening ||
      scenario.otherSerious ||
      variant === 'high_priority' ||
      fatal
  );

  return {
    reporttype: REPORT_TYPES_MAP.SPONTANEOUS,
    serious,
    seriousnessdeath: fatal,
    seriousnesslifethreatening: Boolean(scenario.lifeThreatening || variant === 'high_priority'),
    seriousnesshospitalization: Boolean(scenario.hospitalization),
    seriousnessdisabling: false,
    seriousnesscongenitalanomali: false,
    seriousnessother: Boolean(scenario.otherSerious),
    fulfillexpeditecriteria: serious,
    casenullification: false,
    medicallyconfirm: true
  };
}

function buildDrugs(index, scenario, variant, drugStartDate) {
  if (variant === 'incomplete_draft' && index % 2 === 1) {
    return [];
  }

  const drugs = [
    {
      drugcharacterization: DRUG_CHARACTERIZATION_MAP.SUSPECT,
      medicinalproduct: scenario.product,
      obtaindrugcountry: 'Ireland',
      drugbatchnumb: `BATCH-${String(10000 + index)}`,
      drugstructuredosagenumb: 1,
      drugstructuredosageunit: 'dose',
      drugdosagetext: variant === 'minimum_valid_submitted' ? '' : scenario.dose,
      drugdosageform:
        scenario.route === DRUG_ADMINISTRATION_ROUTES_MAP.SUBCUTANEOUS
          ? 'Solution for injection'
          : 'Tablet',
      drugadministrationroute:
        variant === 'minimum_valid_submitted'
          ? DRUG_ADMINISTRATION_ROUTES_MAP.UNKNOWN
          : scenario.route,
      drugindication: scenario.indication,
      drugstartdate: drugStartDate,
      drugenddate:
        scenario.action === ACTION_TAKEN_MAP.UNCHANGED
          ? null
          : addDays(drugStartDate, 5 + (index % 10)),
      drugtreatmentduration: 5 + (index % 10),
      drugtreatmentdurationunit: DURATION_UNITS_MAP.DAY,
      actiondrug:
        variant === 'minimum_valid_submitted'
          ? ACTION_TAKEN_MAP.UNKNOWN
          : scenario.action,
      drugrecurreadministration: index % 10 === 0,
      drugrecuraction:
        index % 10 === 0
          ? `Reaction recurred when ${scenario.product} was restarted.`
          : '',
      drugadditional: 'No product quality complaint reported.',
      drugreactionrelatedness: {
        drugreactionasses: scenario.reactions[0],
        drugassessmentsource: 'Reporter',
        drugassessmentmethod: 'Temporal association and dechallenge assessment',
        drugresult: scenario.relatedness
      }
    }
  ];

  if (index % 4 === 0) {
    drugs.push({
      drugcharacterization: DRUG_CHARACTERIZATION_MAP.CONCOMITANT,
      medicinalproduct: index % 8 === 0 ? 'Omeprazole' : 'Vitamin D3',
      drugdosagetext: index % 8 === 0 ? '20 mg once daily' : '1000 IU once daily',
      drugadministrationroute: DRUG_ADMINISTRATION_ROUTES_MAP.ORAL,
      drugindication: index % 8 === 0 ? 'gastro-oesophageal reflux disease' : 'supplementation',
      actiondrug: ACTION_TAKEN_MAP.UNCHANGED
    });
  }

  return drugs;
}

function buildReactions(index, scenario, variant, reactionStartDate) {
  if (variant === 'incomplete_draft' && index % 3 === 0) {
    return [];
  }

  return scenario.reactions.map((reaction, reactionIndex) => ({
    primarysourcereaction: reaction,
    reactionstartdate: addDays(reactionStartDate, reactionIndex),
    reactionenddate:
      scenario.outcome === REACTION_OUTCOMES_MAP.NOT_RECOVERED
        ? null
        : addDays(reactionStartDate, 2 + reactionIndex),
    reactionduration:
      scenario.outcome === REACTION_OUTCOMES_MAP.NOT_RECOVERED
        ? null
        : 2 + reactionIndex,
    reactiondurationunit: DURATION_UNITS_MAP.DAY,
    reactionfirsttime: 2 + (index % 5),
    reactionfirsttimeunit: DURATION_UNITS_MAP.DAY,
    reactionlasttime: 1,
    reactionlasttimeunit: DURATION_UNITS_MAP.DAY,
    reactionoutcome:
      variant === 'minimum_valid_submitted'
        ? REACTION_OUTCOMES_MAP.UNKNOWN
        : scenario.outcome
  }));
}

function buildTests(scenario, variant, reactionStartDate) {
  if (variant === 'minimum_valid_submitted') {
    return [];
  }

  return [
    {
      testdate: addDays(reactionStartDate, 1),
      testname: scenario.testName,
      testresult: scenario.testResult,
      testunit: scenario.testUnit,
      lowtestrange: '',
      hightestrange: '',
      moreinformation: 'Result reviewed during adverse event assessment.'
    }
  ];
}

function buildNarrative(patient, scenario, variant, drugStartDate, reactionStartDate) {
  if (variant === 'minimum_valid_submitted') {
    return '';
  }

  const ageText = `${patient.patientonsetage}-year-old`;
  const sexText =
    patient.patientsex === SEX_OPTIONS_MAP.NOT_SPECIFIED
      ? 'patient'
      : `${patient.patientsex.toLowerCase()} patient`;

  return `A ${ageText} ${sexText} received ${scenario.product} for ${scenario.indication}. Treatment started on ${drugStartDate.toISOString().slice(0, 10)}. The patient developed ${scenario.reactions.join(' and ').toLowerCase()} on ${reactionStartDate.toISOString().slice(0, 10)}. Action taken with the suspect medicine was ${scenario.action.toLowerCase()}. The reported outcome was ${scenario.outcome.toLowerCase()}.`;
}

function buildAttachments(caseId, index, submittedAt) {
  if (index % 5 !== 0) {
    return [];
  }

  return [
    {
      caseId,
      fileName: `lab-report-${String(index + 1).padStart(3, '0')}.pdf`,
      fileType: 'pdf',
      mimeType: 'application/pdf',
      sizeBytes: 85000 + index * 100,
      storageKey: `mock/cases/${caseId}/lab-report.pdf`,
      storageUri: `mock://cases/${caseId}/lab-report.pdf`,
      description: 'Mock laboratory report for reviewer testing.',
      uploadedBy: 'consumer',
      uploadedAt: submittedAt || daysAgo(index % 60),
      category: 'laboratory_report'
    }
  ];
}

async function buildCase(index, reviewers) {
  const caseId = new mongoose.Types.ObjectId();

  const originalVariant = getVariant(index);
  const isFatal = index % 37 === 0 && originalVariant !== 'incomplete_draft';
  const variant = isFatal ? 'fatal' : originalVariant;

  const scenario = pick(scenarios, index);
  const createdAt = daysAgo(95 - (index % 90));
  const drugStartDate = addDays(createdAt, 1);
  const reactionStartDate = addDays(drugStartDate, 2 + (index % 6));

  const isDraft = originalVariant.endsWith('_draft');
  const submittedAt = isDraft ? null : addDays(reactionStartDate, 2 + (index % 4));

  const reviewer = pick(reviewers, index);
  const assignedReviewer = submittedAt && index % 3 !== 0 ? reviewer._id : null;

  const patient = buildPatient(index, scenario);

  const reviewerReview =
    originalVariant === 'ready_for_reg_mapping'
      ? {
          reviewerNotes:
            'Minimum validity and clinical narrative reviewed. No critical blocker identified.',
          reviewOutcome: index % 2 === 0 ? 'Valid case' : 'Ready for mapping',
          reviewedBy: reviewer._id,
          reviewedAt: addDays(submittedAt, 3)
        }
      : originalVariant === 'follow_up_pending'
        ? {
            reviewerNotes: 'Additional information required before final assessment.',
            reviewOutcome: 'Needs follow-up',
            reviewedBy: reviewer._id,
            reviewedAt: addDays(submittedAt, 2)
          }
        : {};

  const caseDoc = new Case({
    _id: caseId,
    uuid: crypto.randomUUID(),
    casenumber: `AE-${new Date().getFullYear()}-MOCK-${String(index + 1).padStart(4, '0')}`,

    caseSubmitted: Boolean(submittedAt),
    submittedAt,
    assignedReviewer,
    assignedAt: assignedReviewer ? addDays(submittedAt, 1) : null,

    draftTokenHash: submittedAt ? '' : makeDraftTokenHash(MOCK_DRAFT_TOKEN),
    draftTokenCreatedAt: submittedAt ? null : createdAt,

    safetyreport: buildSafetyReport(scenario, variant),
    primarysource: buildReporter(index, originalVariant),
    patient,

    patientmedicalhistory: [
      {
        episodename: scenario.indication,
        medicalstartdate: addDays(createdAt, -365 - index),
        medicalcontinue: true,
        medicalcomment: scenario.medicalHistory
      }
    ],

    patientpastdrugtherapy:
      index % 6 === 0
        ? [
            {
              drugname: scenario.product,
              drugstartdate: addDays(createdAt, -400),
              drugenddate: addDays(createdAt, -380),
              drugindication: scenario.indication,
              drugreaction: index % 12 === 0 ? '' : scenario.reactions[0]
            }
          ]
        : [],

    patientdeath:
      variant === 'fatal'
        ? {
            patientdeathdate: addDays(reactionStartDate, 3),
            patientdeathreport:
              'Death reported following cardiac arrest during hospital admission.',
            patientautopsyyesno: false,
            patientdetermineautopsy: ''
          }
        : {},

    parent: {},

    reaction: buildReactions(index, scenario, originalVariant, reactionStartDate),
    drugs: buildDrugs(index, scenario, originalVariant, drugStartDate),
    test: buildTests(scenario, originalVariant, reactionStartDate),

    summary: {
      narrativeincludeclinical: buildNarrative(
        patient,
        scenario,
        originalVariant,
        drugStartDate,
        reactionStartDate
      ),
      reportercomment:
        originalVariant === 'follow_up_pending'
          ? 'Reporter can provide additional chronology if contacted.'
          : 'Reporter considered a temporal relationship possible.',
      senderdiagnosis: scenario.reactions[0],
      sendercomment:
        originalVariant === 'ready_for_reg_mapping'
          ? 'Safety review complete; ready for regulatory mapping.'
          : ''
    },

    attachments: buildAttachments(caseId, index, submittedAt),

    consent: {
      consentObtained: Boolean(submittedAt) && index % 4 !== 0,
      consentObtainedDate:
        Boolean(submittedAt) && index % 4 !== 0 ? submittedAt : null,
      consentWithdrawn: false,
      consentComments: Boolean(submittedAt)
        ? 'Consent status captured during intake.'
        : ''
    },

    reviewerReview,

    createdAt,
    updatedAt: submittedAt ? addDays(submittedAt, 4) : addDays(createdAt, 1)
  });

  caseDoc.readinessStatus = await computeCaseReadinessStatus(caseDoc);

  return caseDoc;
}

function buildAuditLogs(cases, admin, reviewers) {
  const logs = [];

  for (const caseDoc of cases) {
    logs.push({
      caseId: caseDoc._id,
      actorRole: 'consumer',
      action: caseDoc.caseSubmitted ? 'case_submitted' : 'draft_saved',
      entityType: 'case',
      entityId: caseDoc.casenumber,
      metadata: {
        casenumber: caseDoc.casenumber,
        readinessStatus: caseDoc.readinessStatus
      },
      createdAt: caseDoc.submittedAt || caseDoc.createdAt,
      updatedAt: caseDoc.submittedAt || caseDoc.updatedAt
    });

    if (caseDoc.assignedReviewer) {
      const reviewer = reviewers.find((item) =>
        item._id.equals(caseDoc.assignedReviewer)
      );

      logs.push({
        caseId: caseDoc._id,
        actorId: admin._id,
        actorName: admin.name,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: 'admin_assigned_case',
        entityType: 'case',
        entityId: caseDoc.casenumber,
        metadata: {
          assignedReviewer: {
            id: reviewer?._id?.toString(),
            name: reviewer?.name,
            email: reviewer?.email
          }
        },
        createdAt: caseDoc.assignedAt,
        updatedAt: caseDoc.assignedAt
      });
    }

    if (caseDoc.reviewerReview?.reviewedBy) {
      const reviewer = reviewers.find((item) =>
        item._id.equals(caseDoc.reviewerReview.reviewedBy)
      );

      logs.push({
        caseId: caseDoc._id,
        actorId: reviewer?._id || null,
        actorName: reviewer?.name || '',
        actorEmail: reviewer?.email || '',
        actorRole: ROLES.REVIEWER,
        action: 'review_updated',
        entityType: 'case',
        entityId: caseDoc.casenumber,
        metadata: {
          reviewOutcome: caseDoc.reviewerReview.reviewOutcome,
          reviewerNotes: caseDoc.reviewerReview.reviewerNotes
        },
        createdAt: caseDoc.reviewerReview.reviewedAt,
        updatedAt: caseDoc.reviewerReview.reviewedAt
      });
    }
  }

  return logs;
}

async function seedFollowUps(cases, reviewers) {
  const candidates = cases.filter(
    (caseDoc, index) => caseDoc.caseSubmitted && (index % 12 === 11 || index % 17 === 0)
  );

  if (!candidates.length) {
    return [];
  }

  const followUps = candidates.map((caseDoc, index) => ({
    caseId: caseDoc._id,
    requestedByRole: ROLES.REVIEWER,
    questions:
      index % 2 === 0
        ? [
            'Please confirm the exact reaction end date.',
            'Please confirm whether the suspect medicine was restarted.'
          ]
        : [
            'Please provide discharge summary or relevant lab report.',
            'Please confirm if the patient has recovered fully.'
          ],
    status:
      index % 4 === 0
        ? caseFollowUpStatusMap.RESPONDED
        : caseFollowUpStatusMap.OPEN,
    responseText:
      index % 4 === 0
        ? 'Reporter confirmed dates and provided supporting information.'
        : '',
    createdAt: addDays(caseDoc.submittedAt, 3),
    updatedAt: addDays(caseDoc.submittedAt, index % 4 === 0 ? 6 : 3)
  }));

  const insertedFollowUps = await FollowUpRequest.insertMany(followUps);

  const logs = insertedFollowUps.map((request, index) => {
    const reviewer = pick(reviewers, index);

    return {
      caseId: request.caseId,
      actorId: reviewer._id,
      actorName: reviewer.name,
      actorEmail: reviewer.email,
      actorRole: ROLES.REVIEWER,
      action: 'follow_up_requested',
      entityType: 'follow_up_request',
      entityId: request._id.toString(),
      metadata: {
        status: request.status,
        questionCount: request.questions.length
      },
      createdAt: request.createdAt,
      updatedAt: request.updatedAt
    };
  });

  await AuditLog.insertMany(logs);

  return insertedFollowUps;
}

async function seedCases(admin, reviewers) {
  const cases = [];

  for (let index = 0; index < MOCK_CASE_COUNT; index += 1) {
    cases.push(await buildCase(index, reviewers));
  }

  await Case.insertMany(cases.map((caseDoc) => caseDoc.toObject({ depopulate: true })));

  await AuditLog.insertMany(buildAuditLogs(cases, admin, reviewers));

  const followUps = await seedFollowUps(cases, reviewers);

  return { cases, followUps };
}

function printSummary({ users, cases, followUps }) {
  const submittedCases = cases.filter((caseDoc) => caseDoc.caseSubmitted);
  const draftCases = cases.filter((caseDoc) => !caseDoc.caseSubmitted);

  const statusCounts = cases.reduce((acc, caseDoc) => {
    const key = caseDoc.caseSubmitted
      ? caseDoc.readinessStatus
      : `Draft - ${caseDoc.readinessStatus}`;

    acc[key] = (acc[key] || 0) + 1;

    return acc;
  }, {});

  const highPriorityCount = cases.filter(
    (caseDoc) =>
      caseDoc.safetyreport?.seriousnessdeath ||
      caseDoc.safetyreport?.seriousnesslifethreatening ||
      caseDoc.patientdeath?.patientdeathdate
  ).length;

  console.log('\nMock data created successfully.');
  console.log(`Users: ${users.length}`);
  console.log(`Cases: ${cases.length}`);
  console.log(`Submitted cases: ${submittedCases.length}`);
  console.log(`Draft cases: ${draftCases.length}`);
  console.log(`Follow-up requests: ${followUps.length}`);
  console.log(`High-priority cases: ${highPriorityCount}`);

  console.log('\nReadiness distribution:');
  Object.entries(statusCounts)
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([status, count]) => {
      console.log(`  - ${status}: ${count}`);
    });

  console.log('\nLogin accounts:');
  users.forEach((user) => {
    console.log(`  - ${user.role}: ${user.email}`);
  });

  console.log(`\nDraft retrieve token for seeded drafts: ${MOCK_DRAFT_TOKEN}`);
}

async function main() {
  setupMongoEvents();

  await connectToDatabase();

  assertSafeReset();

  console.log(`Connected to database: ${mongoose.connection.name}`);
  console.log('Dropping database and creating fresh mock data...');

  await mongoose.connection.db.dropDatabase();

  await syncIndexes();

  // Recreate default system settings because dropDatabase removes them.
  await getSystemSettings();

  const { users, admin, reviewers } = await seedUsers();

  const { cases, followUps } = await seedCases(admin, reviewers);

  printSummary({ users, cases, followUps });
}

main()
  .catch((error) => {
    console.error('\nMock data seeding failed:');
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });