import mongoose from 'mongoose';
import { randomUUID } from 'crypto';

import { Case } from '../src/models/Case.js';
import { User } from '../src/models/User.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { FollowUpRequest } from '../src/models/FollowUpRequest.js';
import { FormFieldOverride } from '../src/models/FormFieldOverride.js';
import { SystemSettings } from '../src/models/SystemSettings.js';

import * as caseConstants from '../src/constants/referenceData.js';

const MONGODB_URI = process.env.MONGODB_URI;

const ADMIN_EMAIL = 'admin@example.com';
const REVIEWER_EMAILS = ['reviewer@example.com', 'reviewer2@example.com'];

const MOCK_CASE_PREFIX = 'AE-MOCK-';
const TOTAL_CASES = 50;

function requiredEnv(value, name) {
  if (!value) {
    throw new Error(`${name} is required. Example: MONGODB_URI="mongodb+srv://..." node scripts/seedMockData.js`);
  }
}

function pick(list, index = 0) {
  if (!Array.isArray(list) || list.length === 0) return null;
  return list[index % list.length];
}

function enumValue(list, fallback, index = 0) {
  return pick(list, index) ?? fallback ?? null;
}

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function randomNumber(min, max, index) {
  return min + (index % (max - min + 1));
}

function getReadinessStatus(index) {
  const statuses = caseConstants.CASE_READINESS_STATUS ?? {};
  const values = caseConstants.CASE_READINESS_STATUS_VALUES ?? Object.values(statuses);

  const fallbackStatuses = [
    statuses.INCOMPLETE,
    statuses.MINIMUM_VALID,
    statuses.READY_FOR_SAFETY_REVIEW,
    statuses.READY_FOR_REG_MAPPING,
    statuses.SUBMITTED
  ].filter(Boolean);

  const usableStatuses = fallbackStatuses.length ? fallbackStatuses : values;

  return enumValue(usableStatuses, 'Incomplete', index);
}

function getFollowUpStatus(index) {
  const statuses = caseConstants.caseFollowUpStatus ?? [];
  const map = caseConstants.caseFollowUpStatusMap ?? {};

  if (index % 3 === 0 && map.OPEN) return map.OPEN;
  if (index % 3 === 1 && map.RESPONDED) return map.RESPONDED;
  if (index % 3 === 2 && map.CLOSED) return map.CLOSED;

  return enumValue(statuses, 'open', index);
}

function buildPatient(index) {
  const birthYear = 1965 + (index % 35);

  return {
    patientinitial: `P${String(index).padStart(2, '0')}`,
    patientgivename: `Patient${index}`,
    patientfamilyname: `Mock${index}`,
    patientgpmedicalrecordnumber: `GP-${10000 + index}`,
    patientspecialistrecordnumber: `SP-${20000 + index}`,
    patienthospitalrecordnumber: `HOSP-${30000 + index}`,
    patientinvestigationnumber: `INV-${40000 + index}`,
    patientbirthdate: new Date(`${birthYear}-${String((index % 12) + 1).padStart(2, '0')}-15`),
    patientonsetage: randomNumber(18, 82, index),
    patientonsetageunit: enumValue(caseConstants.AGE_UNITS, null, 0),
    patientagegroup: enumValue(caseConstants.AGE_GROUPS, null, index),
    patientweight: randomNumber(48, 96, index),
    patientheight: randomNumber(150, 188, index),
    patientsex: enumValue(
      caseConstants.SEX_OPTIONS,
      caseConstants.SEX_OPTIONS_MAP?.UNKNOWN ?? null,
      index
    ),
    patientmedicalhistorytext: [
      'History of seasonal allergy.',
      'History of hypertension.',
      'No significant prior medical history reported.',
      'History of migraine.',
      'History of gastritis.'
    ][index % 5],
    resultstestsprocedures: [
      'CBC and liver function tests reviewed.',
      'Vitals stable at time of report.',
      'No abnormal laboratory trend reported.',
      'Clinical assessment completed by physician.',
      'Follow-up tests pending.'
    ][index % 5]
  };
}

function buildReporter(index) {
  const countries = ['Ireland', 'India', 'United Kingdom', 'Germany', 'France'];
  const cities = ['Cork', 'Dublin', 'Mumbai', 'London', 'Berlin', 'Paris'];

  return {
    reportertitle: enumValue(
      caseConstants.REPORTER_TITLES,
      caseConstants.REPORTER_TITLES_MAP?.UNKNOWN ?? null,
      index
    ),
    reportergivename: `Reporter${index}`,
    reportermiddlename: '',
    reporterfamilyname: `Test${index}`,
    reporterorganization: [
      'City Medical Centre',
      'Green Valley Hospital',
      'Community Health Clinic',
      'Northside Pharmacy',
      'Regional Safety Unit'
    ][index % 5],
    reporterdepartment: ['General Medicine', 'Pharmacy', 'Emergency', 'Clinical Research', 'Safety'][index % 5],
    reporterstreet: `${10 + index} Mock Street`,
    reportercity: cities[index % cities.length],
    reporterstate: '',
    reporterpostcode: `T${String(index).padStart(4, '0')}`,
    reportercountry: countries[index % countries.length],
    qualification: enumValue(caseConstants.REPORTER_QUALIFICATION, null, index),
    literaturereference: index % 7 === 0 ? `Mock literature reference ${index}` : '',
    studyname: index % 6 === 0 ? `Mock Observational Study ${index}` : '',
    sponsorstudynumb: index % 6 === 0 ? `STUDY-${5000 + index}` : '',
    observestudytype: enumValue(caseConstants.STUDY_TYPES, null, index),
    reporteremail: `reporter${index}@example.com`,
    reporterphone: `+35387000${String(index).padStart(4, '0')}`,
    followupconsent: index % 2 === 0
  };
}

function buildSafetyReport(index) {
  const serious = index % 4 === 0 || index % 9 === 0;

  return {
    reporttype: enumValue(
      caseConstants.REPORT_TYPES,
      caseConstants.REPORT_TYPES_MAP?.UNKNOWN ?? null,
      index
    ),
    serious,
    seriousnessdeath: index % 17 === 0,
    seriousnesslifethreatening: serious && index % 5 === 0,
    seriousnesshospitalization: serious && index % 3 === 0,
    seriousnessdisabling: serious && index % 8 === 0,
    seriousnesscongenitalanomali: false,
    seriousnessother: serious && index % 7 === 0,
    fulfillexpeditecriteria: serious,
    casenullification: false,
    nullificationreason: '',
    medicallyconfirm: index % 2 === 0,
    duplicatesource: index % 13 === 0 ? 'Legacy safety database' : '',
    duplicatenumb: index % 13 === 0 ? `DUP-${9000 + index}` : '',
    linkreportnumb: index % 10 === 0 ? `LINK-${8000 + index}` : ''
  };
}

function buildMedicalHistory(index) {
  return [
    {
      episodename: ['Hypertension', 'Migraine', 'Asthma', 'Diabetes mellitus', 'Hypothyroidism'][index % 5],
      medicalstartdate: daysAgo(1200 + index),
      medicalcontinue: index % 3 !== 0,
      medicalenddate: index % 3 === 0 ? daysAgo(500 + index) : null,
      medicalcomment: 'Mock medical history entry.'
    }
  ];
}

function buildPastDrugTherapy(index) {
  return [
    {
      drugname: ['Paracetamol', 'Ibuprofen', 'Cetirizine', 'Omeprazole', 'Metformin'][index % 5],
      drugstartdate: daysAgo(800 + index),
      drugenddate: daysAgo(700 + index),
      drugindication: ['Pain', 'Fever', 'Allergy', 'Acidity', 'Blood sugar control'][index % 5],
      drugreaction: index % 4 === 0 ? 'Mild rash' : ''
    }
  ];
}

function buildParent(index) {
  return {
    parentidentification: index % 8 === 0 ? `Parent-${index}` : '',
    parentbirthdate: index % 8 === 0 ? new Date(`1970-${String((index % 12) + 1).padStart(2, '0')}-10`) : null,
    parentage: index % 8 === 0 ? randomNumber(35, 70, index) : null,
    parentageunit: index % 8 === 0 ? enumValue(caseConstants.AGE_UNITS, null, 0) : null,
    parentlastmenstrualdate: null,
    parentweight: index % 8 === 0 ? randomNumber(50, 85, index) : null,
    parentheight: index % 8 === 0 ? randomNumber(150, 180, index) : null,
    parentsex: enumValue(
      caseConstants.SEX_OPTIONS,
      caseConstants.SEX_OPTIONS_MAP?.UNKNOWN ?? null,
      index
    ),
    parentmedicalrelevanttext: index % 8 === 0 ? 'Relevant parent history captured for mock case.' : '',
    parentmedicalhistory: index % 8 === 0 ? buildMedicalHistory(index) : [],
    parentpastdrugtherapy: index % 8 === 0 ? buildPastDrugTherapy(index) : []
  };
}

function buildReaction(index) {
  const startDate = daysAgo(40 + index);
  const endDate = index % 3 === 0 ? addDays(startDate, 5 + (index % 4)) : null;

  return [
    {
      primarysourcereaction: [
        'Headache',
        'Nausea',
        'Rash',
        'Dizziness',
        'Fatigue',
        'Vomiting',
        'Abdominal pain',
        'Injection site pain',
        'Fever',
        'Pruritus'
      ][index % 10],
      reactionstartdate: startDate,
      reactionenddate: endDate,
      reactionduration: endDate ? 5 + (index % 4) : null,
      reactiondurationunit: endDate ? enumValue(caseConstants.DURATION_UNITS, null, 0) : null,
      reactionfirsttime: index % 2 === 0 ? 2 + (index % 5) : null,
      reactionfirsttimeunit: index % 2 === 0 ? enumValue(caseConstants.DURATION_UNITS, null, 1) : null,
      reactionlasttime: index % 3 === 0 ? 1 + (index % 3) : null,
      reactionlasttimeunit: index % 3 === 0 ? enumValue(caseConstants.DURATION_UNITS, null, 1) : null,
      reactionoutcome: enumValue(
        caseConstants.REACTION_OUTCOMES,
        caseConstants.REACTION_OUTCOMES_MAP?.UNKNOWN ?? null,
        index
      )
    }
  ];
}

function buildDrugs(index) {
  const startDate = daysAgo(70 + index);
  const endDate = index % 4 === 0 ? addDays(startDate, 20 + (index % 10)) : null;

  return [
    {
      drugcharacterization: enumValue(caseConstants.DRUG_CHARACTERIZATION, null, index),
      medicinalproduct: [
        'Mockpril 10 mg tablet',
        'Safecetamol 500 mg tablet',
        'Dermaclear topical gel',
        'Gastrocalm capsule',
        'Respiraid inhaler',
        'Neurofenix tablet',
        'Cardiostat tablet',
        'Allerstop syrup'
      ][index % 8],
      obtaindrugcountry: ['Ireland', 'India', 'United Kingdom', 'Germany'][index % 4],
      drugbatchnumb: `BATCH-${7000 + index}`,
      drugauthorizationnumb: `AUTH-${6000 + index}`,
      drugauthorizationcountry: ['IE', 'IN', 'GB', 'DE'][index % 4],
      drugauthorizationholder: [
        'Mock Pharma Ltd',
        'Safety Bio Labs',
        'Northstar Therapeutics',
        'Greenline Pharma'
      ][index % 4],
      drugstructuredosagenumb: [1, 2, 5, 10, 20][index % 5],
      drugstructuredosageunit: ['mg', 'ml', 'tablet', 'capsule'][index % 4],
      drugseparatedosagenumb: 1,
      drugintervaldosageunitnumb: [1, 2, 3][index % 3],
      drugintervaldosagedefinition: enumValue(caseConstants.DURATION_UNITS, null, index),
      drugcumulativedosagenumb: index % 2 === 0 ? 10 + index : null,
      drugcumulativedosageunit: index % 2 === 0 ? 'mg' : '',
      drugdosagetext: ['Once daily', 'Twice daily', 'As needed', 'At night'][index % 4],
      drugdosageform: ['Tablet', 'Capsule', 'Syrup', 'Gel', 'Injection'][index % 5],
      drugadministrationroute: enumValue(
        caseConstants.DRUG_ADMINISTRATION_ROUTES,
        caseConstants.DRUG_ADMINISTRATION_ROUTES_MAP?.UNKNOWN ?? null,
        index
      ),
      drugparadministration: enumValue(
        caseConstants.DRUG_ADMINISTRATION_ROUTES,
        caseConstants.DRUG_ADMINISTRATION_ROUTES_MAP?.UNKNOWN ?? null,
        index + 1
      ),
      reactiongestationperiod: null,
      reactiongestationperiodunit: null,
      drugindication: [
        'Pain management',
        'Fever',
        'Skin irritation',
        'Gastritis',
        'Breathing difficulty',
        'Headache',
        'Blood pressure control',
        'Allergy'
      ][index % 8],
      drugstartdate: startDate,
      drugstartperiod: index % 2 === 0 ? 3 + (index % 5) : null,
      drugstartperiodunit: index % 2 === 0 ? enumValue(caseConstants.DURATION_UNITS, null, 0) : null,
      druglastperiod: index % 3 === 0 ? 2 + (index % 3) : null,
      druglastperiodunit: index % 3 === 0 ? enumValue(caseConstants.DURATION_UNITS, null, 0) : null,
      drugenddate: endDate,
      drugtreatmentduration: endDate ? 20 + (index % 10) : null,
      drugtreatmentdurationunit: endDate ? enumValue(caseConstants.DURATION_UNITS, null, 0) : null,
      actiondrug: enumValue(
        caseConstants.ACTION_TAKEN,
        caseConstants.ACTION_TAKEN_MAP?.UNKNOWN ?? null,
        index
      ),
      drugrecurreadministration: index % 5 === 0 ? true : null,
      drugadditional: index % 6 === 0 ? 'Additional drug information available in attachment.' : '',
      drugrecuraction: index % 5 === 0 ? 'Reaction recurred on readministration.' : '',
      drugreactionrelatedness: {
        drugreactionasses: ['Possible', 'Probable', 'Unlikely', 'Not assessable'][index % 4],
        drugassessmentsource: ['Reporter', 'Company', 'Physician'][index % 3],
        drugassessmentmethod: ['WHO-UMC', 'Naranjo', 'Clinical judgement'][index % 3],
        drugresult: ['Related', 'Not related', 'Unknown'][index % 3]
      }
    }
  ];
}

function buildTests(index) {
  return [
    {
      testdate: daysAgo(15 + index),
      testname: ['CBC', 'LFT', 'RFT', 'CRP', 'Blood glucose'][index % 5],
      testresult: ['Normal', 'Mildly elevated', 'Pending', 'Within range'][index % 4],
      testunit: ['g/L', 'U/L', 'mg/dL', 'mmol/L'][index % 4],
      lowtestrange: '10',
      hightestrange: '100',
      moreinformation: index % 5 === 0 ? 'Repeat test advised.' : ''
    }
  ];
}

function buildSummary(index) {
  const reaction = [
    'headache',
    'nausea',
    'rash',
    'dizziness',
    'fatigue',
    'vomiting',
    'abdominal pain',
    'injection site pain',
    'fever',
    'pruritus'
  ][index % 10];

  return {
    narrativeincludeclinical: `Mock narrative: patient experienced ${reaction} after exposure to suspected product. Event details captured for testing reviewer workflow.`,
    reportercomment: index % 2 === 0 ? 'Reporter considers the event possibly related.' : 'Reporter provided limited additional details.',
    senderdiagnosis: reaction,
    sendercomment: index % 3 === 0 ? 'Case requires reviewer assessment.' : 'Case generated as mock seed data.'
  };
}

function buildConsent(index) {
  return {
    consentObtained: index % 2 === 0,
    consentObtainedDate: index % 2 === 0 ? daysAgo(20 + index) : null,
    consentWithdrawn: false,
    consentWithdrawnDate: null,
    consentComments: index % 2 === 0 ? 'Consent obtained for follow-up contact.' : ''
  };
}

function buildReviewerReview(index, reviewer) {
  const reviewed = index % 5 === 0 || index % 7 === 0;

  return {
    reviewerNotes: reviewed
      ? `Initial reviewer assessment completed for mock case ${index}.`
      : '',
    reviewOutcome: reviewed
      ? ['Needs follow-up', 'Ready for regulatory mapping', 'Minimum criteria confirmed'][index % 3]
      : '',
    reviewedBy: reviewed ? reviewer._id : null,
    reviewedAt: reviewed ? daysAgo(index % 20) : null
  };
}

function buildCaseBase(index, reviewer) {
  const caseNumber = `${MOCK_CASE_PREFIX}${String(index).padStart(4, '0')}`;
  const submitted = index % 4 !== 1;
  const submittedAt = submitted ? daysAgo(60 - index) : null;

  return {
    uuid: randomUUID(),
    casenumber: caseNumber,
    caseSubmitted: submitted,
    readinessStatus: getReadinessStatus(index),
    assignedReviewer: reviewer._id,
    assignedAt: daysAgo(58 - index),
    submittedAt,
    draftTokenHash: '',
    draftTokenCreatedAt: null,

    safetyreport: buildSafetyReport(index),
    primarysource: [buildReporter(index)],
    patient: buildPatient(index),
    patientmedicalhistory: buildMedicalHistory(index),
    patientpastdrugtherapy: buildPastDrugTherapy(index),
    patientdeath: {
      patientdeathdate: index % 17 === 0 ? daysAgo(30 + index) : null,
      patientdeathreport: index % 17 === 0 ? 'Death reported in mock serious case.' : '',
      patientautopsyyesno: index % 17 === 0 ? false : null,
      patientdetermineautopsy: ''
    },
    parent: buildParent(index),
    reaction: buildReaction(index),
    drugs: buildDrugs(index),
    test: buildTests(index),
    summary: buildSummary(index),
    attachments: [],
    consent: buildConsent(index),
    reviewerReview: buildReviewerReview(index, reviewer)
  };
}

function buildEmbeddedAttachments(caseDoc, index) {
  if (index % 3 !== 0) return [];

  return [
    {
      caseId: caseDoc._id,
      fileName: `mock-lab-report-${index}.pdf`,
      fileType: 'pdf',
      mimeType: 'application/pdf',
      sizeBytes: 120000 + index * 1000,
      storageKey: `mock/cases/${caseDoc.casenumber}/lab-report-${index}.pdf`,
      storageUri: `mock://cases/${caseDoc.casenumber}/lab-report-${index}.pdf`,
      description: 'Mock lab report attachment.',
      uploadedBy: 'consumer',
      uploadedAt: daysAgo(40 - index),
      category: 'supporting_document'
    }
  ];
}

async function findExistingUsers() {
  const emails = [ADMIN_EMAIL, ...REVIEWER_EMAILS];

  const users = await User.find({
    email: { $in: emails.map((email) => email.toLowerCase()) }
  });

  const byEmail = new Map(users.map((user) => [user.email.toLowerCase(), user]));

  const missing = emails.filter((email) => !byEmail.has(email.toLowerCase()));

  if (missing.length) {
    throw new Error(
      `Missing required existing users: ${missing.join(', ')}. Create these users first, then run the seed script again.`
    );
  }

  return {
    admin: byEmail.get(ADMIN_EMAIL),
    reviewers: REVIEWER_EMAILS.map((email) => byEmail.get(email))
  };
}

async function deleteExistingMockData() {
  const existingMockCases = await Case.find({
    casenumber: { $regex: `^${MOCK_CASE_PREFIX}` }
  }).select('_id casenumber');

  const caseIds = existingMockCases.map((caseDoc) => caseDoc._id);
  const caseNumbers = existingMockCases.map((caseDoc) => caseDoc.casenumber);

  if (caseIds.length) {
    await FollowUpRequest.deleteMany({ caseId: { $in: caseIds } });
    await AuditLog.deleteMany({ caseId: { $in: caseIds } });
    await Case.deleteMany({ _id: { $in: caseIds } });
  }

  if (caseNumbers.length) {
    await AuditLog.deleteMany({
      entityId: { $in: caseNumbers }
    });
  }

  await FormFieldOverride.deleteMany({
    formId: 'mock-ae-intake-form'
  });
}

async function seedSystemSettings(admin) {
  await SystemSettings.findOneAndUpdate(
    { key: 'default' },
    {
      $setOnInsert: {
        key: 'default'
      },
      $set: {
        sessionTimeoutMinutes: 30,
        rememberedSessionDays: 7,
        autoSignOutEnabled: true,
        minimumPasswordLength: 10,
        passwordRequireUppercase: true,
        passwordRequireLowercase: true,
        passwordRequireNumber: true,
        passwordRequireSpecialCharacter: false,
        mustChangePasswordOnFirstLogin: false,
        draftExpiryDays: 30,
        draftTokenRequired: true,
        guestCanEditSubmittedCases: false
      }
    },
    {
      upsert: true,
      new: true
    }
  );

  await AuditLog.create({
    actorId: admin._id,
    actorName: admin.name,
    actorEmail: admin.email,
    actorRole: admin.role,
    action: 'MOCK_SYSTEM_SETTINGS_UPSERTED',
    entityType: 'system_settings',
    entityId: 'default',
    metadata: {
      source: 'seedMockData.js'
    }
  });
}

async function seedFormFieldOverrides(admin) {
  await FormFieldOverride.insertMany([
    {
      formId: 'mock-ae-intake-form',
      configVersion: 1,
      sectionId: 'patient',
      fieldPath: 'patient.patientinitial',
      requiredOverride: true,
      enabledOverride: true,
      updatedBy: admin._id
    },
    {
      formId: 'mock-ae-intake-form',
      configVersion: 1,
      sectionId: 'reaction',
      fieldPath: 'reaction[].primarysourcereaction',
      requiredOverride: true,
      enabledOverride: true,
      updatedBy: admin._id
    },
    {
      formId: 'mock-ae-intake-form',
      configVersion: 1,
      sectionId: 'drugs',
      fieldPath: 'drugs[].medicinalproduct',
      requiredOverride: true,
      enabledOverride: true,
      updatedBy: admin._id
    },
    {
      formId: 'mock-ae-intake-form',
      configVersion: 1,
      sectionId: 'primarysource',
      fieldPath: 'primarysource[].reporteremail',
      requiredOverride: false,
      enabledOverride: true,
      updatedBy: admin._id
    }
  ]);
}

async function seedCases(admin, reviewers) {
  const createdCases = [];

  for (let index = 1; index <= TOTAL_CASES; index += 1) {
    const reviewer = reviewers[(index - 1) % reviewers.length];

    const caseDoc = new Case(buildCaseBase(index, reviewer));
    caseDoc.attachments = buildEmbeddedAttachments(caseDoc, index);

    await caseDoc.save();
    createdCases.push(caseDoc);

    await AuditLog.create({
      caseId: caseDoc._id,
      actorId: admin._id,
      actorName: admin.name,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: 'MOCK_CASE_CREATED',
      entityType: 'case',
      entityId: caseDoc.casenumber,
      metadata: {
        casenumber: caseDoc.casenumber,
        assignedReviewer: reviewer.email,
        readinessStatus: caseDoc.readinessStatus,
        caseSubmitted: caseDoc.caseSubmitted
      }
    });

    await AuditLog.create({
      caseId: caseDoc._id,
      actorId: reviewer._id,
      actorName: reviewer.name,
      actorEmail: reviewer.email,
      actorRole: reviewer.role,
      action: 'MOCK_CASE_ASSIGNED_TO_REVIEWER',
      entityType: 'case',
      entityId: caseDoc.casenumber,
      metadata: {
        casenumber: caseDoc.casenumber
      }
    });

    if (index % 4 === 0) {
      await FollowUpRequest.create({
        caseId: caseDoc._id,
        requestedByRole: 'reviewer',
        questions: [
          'Please confirm the date when the reaction first started.',
          'Please provide any available lab reports or discharge summary.',
          'Please confirm whether the suspected product was stopped.'
        ],
        status: getFollowUpStatus(index),
        responseText:
          index % 8 === 0
            ? 'Mock response: reporter confirmed onset date and shared additional details.'
            : ''
      });

      await AuditLog.create({
        caseId: caseDoc._id,
        actorId: reviewer._id,
        actorName: reviewer.name,
        actorEmail: reviewer.email,
        actorRole: reviewer.role,
        action: 'MOCK_FOLLOW_UP_REQUEST_CREATED',
        entityType: 'follow_up_request',
        entityId: caseDoc.casenumber,
        metadata: {
          questionCount: 3
        }
      });
    }
  }

  return createdCases;
}

async function main() {
  requiredEnv(MONGODB_URI, 'MONGODB_URI');

  await mongoose.connect(MONGODB_URI);

  console.log('Connected to MongoDB');

  const { admin, reviewers } = await findExistingUsers();

  console.log('Using existing users:');
  console.log(`Admin: ${admin.email}`);
  console.log(`Reviewer 1: ${reviewers[0].email}`);
  console.log(`Reviewer 2: ${reviewers[1].email}`);

  await deleteExistingMockData();
  console.log('Deleted old mock data');

  await seedSystemSettings(admin);
  console.log('Seeded system settings');

  await seedFormFieldOverrides(admin);
  console.log('Seeded form field overrides');

  const createdCases = await seedCases(admin, reviewers);

  console.log(`Seeded ${createdCases.length} mock cases`);
  console.log('Done');
}

main()
  .catch((error) => {
    console.error('Seed failed');
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
