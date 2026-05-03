import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Case } from '../src/models/Case.js';
import * as caseConstants from '../src/constants/referenceData.js';

dotenv.config();

const MONGO_URI =
  process.env.MONGODB_URI ||
  process.env.MONGO_URI ||
  process.env.DATABASE_URL;

if (!MONGO_URI) {
  console.error('Missing MongoDB connection string. Set MONGODB_URI or MONGO_URI in .env');
  process.exit(1);
}

const normalize = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[_-]/g, ' ')
    .trim();

const enumValue = (values, preferredText, fallbackIndex = 0) => {
  if (!Array.isArray(values) || values.length === 0) return undefined;

  const preferred = normalize(preferredText);
  const found = values.find((value) => normalize(value).includes(preferred));

  return found || values[fallbackIndex] || values[0];
};

const statusValue = (preferredText) => {
  const values =
    caseConstants.CASE_STATUS ||
    Object.values(caseConstants.CASE_STATUS_MAP || {});

  return enumValue(values, preferredText);
};

const STATUS = {
  INCOMPLETE: statusValue('Incomplete'),
  MINIMUM_VALID: statusValue('Minimum valid'),
  READY_FOR_SAFETY_REVIEW: statusValue('Ready for safety review'),
  READY_FOR_REG_MAPPING: statusValue('Ready for reg mapping'),
  SUBMITTED: statusValue('Submitted')
};

const DATE_FORMAT = enumValue(caseConstants.E2B_DATE_FORMATS, '102');
const AGE_UNIT_YEAR = enumValue(caseConstants.AGE_UNITS, 'year');
const DURATION_UNIT_DAY = enumValue(caseConstants.DURATION_UNITS, 'day');
const SEX_FEMALE = enumValue(caseConstants.SEX_OPTIONS, 'female');
const SEX_MALE = enumValue(caseConstants.SEX_OPTIONS, 'male');
const AGE_GROUP_ADULT = enumValue(caseConstants.AGE_GROUPS, 'adult');
const REPORT_TYPE_SPONTANEOUS = enumValue(caseConstants.REPORT_TYPES, 'spontaneous');
const REPORTER_TITLE = enumValue(caseConstants.REPORTER_TITLES, 'mr');
const REPORTER_QUALIFICATION = enumValue(caseConstants.REPORTER_QUALIFICATION, 'consumer');
const SUSPECT_DRUG = enumValue(caseConstants.DRUG_CHARACTERIZATION, 'suspect');
const ROUTE_ORAL = enumValue(caseConstants.DRUG_ADMINISTRATION_ROUTES, 'oral');
const ACTION_WITHDRAWN = enumValue(caseConstants.ACTION_TAKEN, 'withdraw');
const OUTCOME_RECOVERED = enumValue(caseConstants.REACTION_OUTCOMES, 'recover');
const OUTCOME_NOT_RECOVERED = enumValue(caseConstants.REACTION_OUTCOMES, 'not');

const reviewerId = new mongoose.Types.ObjectId();

const daysAgo = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
};

const caseNumber = (suffix) => `MOCK-AE-2026-${suffix}`;

function audit(action, reason = '') {
  return {
    action,
    reason,
    changedBy: reviewerId,
    changedAt: new Date()
  };
}

function reporter(overrides = {}) {
  return {
    reportertitle: REPORTER_TITLE,
    reportergivename: 'Mock',
    reporterfamilyname: 'Reporter',
    reporterorganization: '',
    reportercity: 'Cork',
    reportercountry: 'IE',
    qualification: REPORTER_QUALIFICATION,
    reporteremail: 'mock.reporter@example.com',
    reporterphone: '+353871234567',
    followupconsent: true,
    ...overrides
  };
}

function patient(overrides = {}) {
  return {
    patientinitial: 'AB',
    patientgivename: 'Asha',
    patientfamilyname: 'Brown',
    patientbirthdateformat: DATE_FORMAT,
    patientbirthdate: daysAgo(31 * 365),
    patientonsetage: 31,
    patientonsetageunit: AGE_UNIT_YEAR,
    patientagegroup: AGE_GROUP_ADULT,
    patientweight: 62,
    patientheight: 164,
    patientsex: SEX_FEMALE,
    patientmedicalhistorytext: 'No significant medical history reported.',
    resultstestsprocedures: '',
    ...overrides
  };
}

function safetyReport(overrides = {}) {
  return {
    reporttype: REPORT_TYPE_SPONTANEOUS,
    serious: false,
    seriousnessdeath: false,
    seriousnesslifethreatening: false,
    seriousnesshospitalization: false,
    seriousnessdisabling: false,
    seriousnesscongenitalanomali: false,
    seriousnessother: false,
    fulfillexpeditecriteria: false,
    medicallyconfirm: false,
    ...overrides
  };
}

function drug(overrides = {}) {
  return {
    drugcharacterization: SUSPECT_DRUG,
    medicinalproduct: 'MockPain Relief 500mg',
    drugstartdateformat: DATE_FORMAT,
    drugstartdate: daysAgo(14),
    drugenddateformat: DATE_FORMAT,
    drugenddate: daysAgo(10),
    obtaindrugcountry: 'IE',
    drugbatchnumb: 'BATCH-MOCK-001',
    drugstructuredosagenumb: 1,
    drugstructuredosageunit: 'tablet',
    drugdosagetext: 'One tablet twice daily',
    drugdosageform: 'Tablet',
    drugadministrationroute: ROUTE_ORAL,
    drugindication: 'Headache',
    drugstartperiod: 2,
    drugstartperiodunit: DURATION_UNIT_DAY,
    druglastperiod: 1,
    druglastperiodunit: DURATION_UNIT_DAY,
    drugtreatmentduration: 4,
    drugtreatmentdurationunit: DURATION_UNIT_DAY,
    actiondrug: ACTION_WITHDRAWN,
    drugrecurreadministration: false,
    drugadditional: 'Mock product used for seeding reviewer dashboard.',
    ...overrides
  };
}

function reaction(overrides = {}) {
  return {
    primarysourcereaction: 'Rash and itching',
    reactionstartdateformat: DATE_FORMAT,
    reactionstartdate: daysAgo(12),
    reactionenddateformat: DATE_FORMAT,
    reactionenddate: daysAgo(8),
    reactionduration: 4,
    reactiondurationunit: DURATION_UNIT_DAY,
    reactionfirsttime: 2,
    reactionfirsttimeunit: DURATION_UNIT_DAY,
    reactionlasttime: 1,
    reactionlasttimeunit: DURATION_UNIT_DAY,
    reactionoutcome: OUTCOME_RECOVERED,
    ...overrides
  };
}

function consent(overrides = {}) {
  return {
    consentObtained: false,
    consentObtainedDateFormat: null,
    consentObtainedDate: null,
    consentWithdrawn: false,
    consentWithdrawnDateFormat: null,
    consentWithdrawnDate: null,
    consentComments: '',
    ...overrides
  };
}

function reviewerReview(overrides = {}) {
  return {
    reviewerNotes: '',
    reviewOutcome: '',
    reviewedBy: null,
    reviewedAt: null,
    ...overrides
  };
}

async function optionalFollowupSeed(savedCases) {
  try {
    const mod = await import('../src/models/FollowUpRequest.js');
    const FollowupRequest = mod.FollowUpRequest || mod.default;

    if (!FollowupRequest) {
      console.warn('FollowupRequest model export not found. Skipping follow-up mock data.');
      return;
    }

    await FollowupRequest.deleteMany({
      caseId: { $in: savedCases.map((item) => item._id) }
    });

    const targetCase = savedCases.find(
      (item) => item.casenumber === caseNumber('006-FOLLOWUP-PENDING')
    );

    if (!targetCase) return;

    await FollowupRequest.create({
      caseId: targetCase._id,
      requestedByRole: 'Reviewer',
      questions: [
        'Please confirm the exact dose taken.',
        'Please confirm whether the symptoms improved after stopping the product.'
      ],
      status: caseConstants.caseFollowUpStatusMap.OPEN,
      responseText: ''
    });

    console.log('Created 1 mock follow-up request.');
  } catch (error) {
    console.warn(
      'Skipping follow-up mock data because FollowupRequest model could not be used:',
      error.message
    );
  }
}

async function seed() {
  await mongoose.connect(MONGO_URI);

  console.log('Connected to MongoDB.');
  console.log('Deleting old mock reviewer cases...');

  await Case.deleteMany({
    casenumber: /^MOCK-AE-2026-/
  });

  const mockCases = [
    {
      casenumber: caseNumber('001-INCOMPLETE'),
      status: STATUS.INCOMPLETE,
      safetyreport: safetyReport(),
      primarysource: [],
      patient: patient({
        patientinitial: 'GB',
        patientgivename: '',
        patientfamilyname: ''
      }),
      drugs: [],
      reaction: [],
      consent: consent(),
      reviewerReview: reviewerReview({
        reviewerNotes: 'Missing reporter, suspect product, and reaction details.',
        reviewOutcome: 'Insufficient information'
      }),
      auditTrail: [
        audit('MOCK_CASE_CREATED', 'Incomplete mock case for reviewer queue testing.')
      ],
      createdAt: daysAgo(7),
      updatedAt: daysAgo(7)
    },

    {
      casenumber: caseNumber('002-MINIMUM-VALID'),
      status: STATUS.MINIMUM_VALID,
      safetyreport: safetyReport(),
      primarysource: [reporter()],
      patient: patient({
        patientinitial: 'RK',
        patientgivename: '',
        patientfamilyname: ''
      }),
      drugs: [
        drug({
          medicinalproduct: 'MockCold Syrup'
        })
      ],
      reaction: [
        reaction({
          primarysourcereaction: 'Nausea',
          reactionstartdateformat: null,
          reactionstartdate: null,
          reactionenddateformat: null,
          reactionenddate: null,
          reactionduration: null,
          reactiondurationunit: null
        })
      ],
      consent: consent(),
      reviewerReview: reviewerReview({
        reviewerNotes: 'Minimum valid but chronology is missing.',
        reviewOutcome: 'Needs follow-up'
      }),
      auditTrail: [
        audit('MOCK_CASE_CREATED', 'Minimum valid case with missing chronology.')
      ],
      createdAt: daysAgo(6),
      updatedAt: daysAgo(5)
    },

    {
      casenumber: caseNumber('003-READY-REVIEW'),
      status: STATUS.READY_FOR_SAFETY_REVIEW,
      assignedReviewer: reviewerId,
      assignedAt: daysAgo(3),
      safetyreport: safetyReport({
        serious: false
      }),
      primarysource: [
        reporter({
          reportergivename: 'Neha',
          reporterfamilyname: 'Sharma'
        })
      ],
      patient: patient({
        patientinitial: 'NS',
        patientgivename: 'Neha',
        patientfamilyname: 'Sharma'
      }),
      patientmedicalhistory: [
        {
          episodename: 'Seasonal allergy',
          medicalcontinue: true,
          medicalcomment: 'Reported by consumer.'
        }
      ],
      drugs: [
        drug({
          medicinalproduct: 'MockPain Relief 500mg',
          drugindication: 'Migraine'
        })
      ],
      reaction: [
        reaction({
          primarysourcereaction: 'Itching and skin rash'
        })
      ],
      test: [
        {
          testdateformat: DATE_FORMAT,
          testdate: daysAgo(9),
          testname: 'CBC',
          testresult: 'Normal',
          testunit: '',
          moreinformation: 'N'
        }
      ],
      summary: {
        narrativeincludeclinical:
          'Consumer reported rash and itching two days after starting product. Product was stopped and symptoms improved.',
        reportercomment: 'Reporter willing to provide follow-up information.',
        senderdiagnosis: '',
        sendercomment: ''
      },
      consent: consent(),
      reviewerReview: reviewerReview({
        reviewerNotes: 'Case appears ready for reviewer assessment.',
        reviewOutcome: 'Valid case',
        reviewedBy: reviewerId,
        reviewedAt: daysAgo(2)
      }),
      auditTrail: [
        audit('MOCK_CASE_CREATED', 'Ready for safety review mock case.'),
        audit('REVIEWER_ASSIGNED', 'Assigned to mock reviewer.'),
        audit('REVIEW_NOTE_ADDED', 'Reviewer note added for mock data.')
      ],
      createdAt: daysAgo(5),
      updatedAt: daysAgo(2)
    },

    {
      casenumber: caseNumber('004-READY-MAPPING'),
      status: STATUS.READY_FOR_REG_MAPPING,
      assignedReviewer: reviewerId,
      assignedAt: daysAgo(4),
      safetyreport: safetyReport({
        serious: true,
        seriousnesshospitalization: true,
        fulfillexpeditecriteria: true,
        medicallyconfirm: true
      }),
      primarysource: [
        reporter({
          reportergivename: 'Daniel',
          reporterfamilyname: 'Murphy',
          reporteremail: 'daniel.murphy@example.com'
        })
      ],
      patient: patient({
        patientinitial: 'DM',
        patientgivename: 'Daniel',
        patientfamilyname: 'Murphy',
        patientsex: SEX_MALE,
        patientonsetage: 45,
        patientbirthdate: daysAgo(45 * 365)
      }),
      drugs: [
        drug({
          medicinalproduct: 'MockAntibiotic 250mg',
          drugindication: 'Chest infection',
          drugdosagetext: 'One capsule three times daily'
        })
      ],
      reaction: [
        reaction({
          primarysourcereaction: 'Severe dizziness and hospitalization',
          reactionoutcome: OUTCOME_NOT_RECOVERED
        })
      ],
      summary: {
        narrativeincludeclinical:
          'Patient experienced severe dizziness after starting suspected antibiotic and was hospitalized for observation.',
        reportercomment: 'Hospital discharge summary available.',
        senderdiagnosis: 'Suspected adverse drug reaction',
        sendercomment: 'Ready for downstream mapping review.'
      },
      consent: consent({
        consentObtained: true,
        consentObtainedDateFormat: DATE_FORMAT,
        consentObtainedDate: daysAgo(3),
        consentComments: 'Consent obtained for follow-up and processing.'
      }),
      reviewerReview: reviewerReview({
        reviewerNotes: 'Serious case with consent. Ready for mapping/export check.',
        reviewOutcome: 'Ready for mapping',
        reviewedBy: reviewerId,
        reviewedAt: daysAgo(1)
      }),
      auditTrail: [
        audit('MOCK_CASE_CREATED', 'Ready for mapping mock case.'),
        audit('REVIEW_OUTCOME_CHANGED', 'Marked ready for mapping.')
      ],
      createdAt: daysAgo(4),
      updatedAt: daysAgo(1)
    },

    {
      casenumber: caseNumber('005-SUBMITTED-DEATH'),
      status: STATUS.SUBMITTED,
      safetyreport: safetyReport({
        serious: true,
        seriousnessdeath: true,
        fulfillexpeditecriteria: true
      }),
      primarysource: [
        reporter({
          reportergivename: 'Sarah',
          reporterfamilyname: 'Walsh'
        })
      ],
      patient: patient({
        patientinitial: 'JW',
        patientgivename: '',
        patientfamilyname: '',
        patientsex: SEX_MALE,
        patientonsetage: 72,
        patientbirthdate: daysAgo(72 * 365)
      }),
      drugs: [
        drug({
          medicinalproduct: 'MockCardio Tablet',
          drugindication: 'Blood pressure control'
        })
      ],
      reaction: [],
      patientdeath: {
        patientdeathdateformat: DATE_FORMAT,
        patientdeathdate: daysAgo(2),
        patientdeathreport: 'Cardiac arrest reported by family member.',
        patientautopsyyesno: false,
        patientdetermineautopsy: ''
      },
      summary: {
        narrativeincludeclinical:
          'Reporter stated patient died two days after suspected product use. Further medical confirmation required.',
        reportercomment: 'Family member submitted report.',
        senderdiagnosis: '',
        sendercomment: ''
      },
      consent: consent(),
      reviewerReview: reviewerReview({
        reviewerNotes: 'High priority death case. Needs urgent review and possible follow-up.',
        reviewOutcome: 'Needs follow-up'
      }),
      auditTrail: [
        audit('MOCK_CASE_CREATED', 'Submitted death case for high-priority reviewer testing.')
      ],
      createdAt: daysAgo(3),
      updatedAt: daysAgo(2)
    },

    {
      casenumber: caseNumber('006-FOLLOWUP-PENDING'),
      status: STATUS.SUBMITTED,
      assignedReviewer: reviewerId,
      assignedAt: daysAgo(2),
      safetyreport: safetyReport(),
      primarysource: [
        reporter({
          reportergivename: 'Priya',
          reporterfamilyname: 'Nair',
          reporteremail: 'priya.nair@example.com'
        })
      ],
      patient: patient({
        patientinitial: 'PN',
        patientgivename: 'Priya',
        patientfamilyname: 'Nair'
      }),
      drugs: [
        drug({
          medicinalproduct: 'MockVitamin Plus',
          drugdosagetext: '',
          drugstructuredosagenumb: null,
          drugstructuredosageunit: ''
        })
      ],
      reaction: [
        reaction({
          primarysourcereaction: 'Stomach pain',
          reactionstartdate: daysAgo(4),
          reactionenddate: null,
          reactionenddateformat: null,
          reactionoutcome: OUTCOME_NOT_RECOVERED
        })
      ],
      consent: consent({
        consentObtained: true,
        consentObtainedDateFormat: DATE_FORMAT,
        consentObtainedDate: daysAgo(2)
      }),
      reviewerReview: reviewerReview({
        reviewerNotes: 'Dose information unclear. Follow-up requested.',
        reviewOutcome: 'Needs follow-up'
      }),
      auditTrail: [
        audit('MOCK_CASE_CREATED', 'Follow-up pending mock case.'),
        audit('FOLLOW_UP_REQUESTED', 'Dose and dechallenge details requested.')
      ],
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1)
    }
  ];

  const savedCases = [];

  for (const mockCase of mockCases) {
    const saved = await Case.create(mockCase);

    if (
      saved.casenumber === caseNumber('004-READY-MAPPING') ||
      saved.casenumber === caseNumber('005-SUBMITTED-DEATH')
    ) {
      saved.attachments.push({
        caseId: saved._id,
        fileName:
          saved.casenumber === caseNumber('004-READY-MAPPING')
            ? 'mock-discharge-summary.pdf'
            : 'mock-medical-note.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 245760,
        storageUri: `mock://attachments/${saved.casenumber}.pdf`,
        category: 'supporting_document'
      });

      await saved.save();
    }

    savedCases.push(saved);
  }

  await optionalFollowupSeed(savedCases);

  console.log('');
  console.log(`Seeded ${savedCases.length} mock reviewer cases:`);
  savedCases.forEach((item) => {
    console.log(`- ${item.casenumber} | ${item.status}`);
  });

  console.log('');
  console.log('Mock reviewerId used for assigned cases:');
  console.log(String(reviewerId));

  await mongoose.disconnect();
  console.log('Done.');
}

seed().catch(async (error) => {
  console.error('Failed to seed reviewer mock data:');
  console.error(error);

  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect failure
  }

  process.exit(1);
});