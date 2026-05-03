import assert from 'node:assert/strict';
import test from 'node:test';
import { aeCaseFormConfig } from '../src/config/consumerFieldConfig.js';
import { PERMISSIONS } from '../src/constants/auth.js';
import { authorizePermissions } from '../src/middleware/authMiddleware.js';
import {
  CASE_RESPONSE_PROFILES,
  toAdminCaseDetailDto,
  toCaseListDto,
  toReviewerCaseDetailDto
} from '../src/serializers/caseSerializer.js';

const PII_VALUES = [
  'ada@example.com',
  '+3531234567',
  '1 Privacy Street',
  'Dublin',
  'D02 ABC',
  'PatientGiven',
  'PatientFamily',
  'MRN-12345',
  'Clinical narrative with reporter contact data',
  'private-storage-key.pdf',
  'actor@example.com'
];

function buildCase(overrides = {}) {
  return {
    _id: 'case-object-id',
    uuid: 'case-uuid',
    casenumber: 'AE-PII-1',
    caseSubmitted: true,
    readinessStatus: 'Ready for safety review',
    assignedReviewer: {
      _id: 'reviewer-id',
      name: 'Review User',
      email: 'reviewer@example.com',
      role: 'reviewer',
      active: true
    },
    safetyreport: {
      reporttype: 'Spontaneous',
      serious: true
    },
    primarysource: [
      {
        reportergivename: 'Ada',
        reporterfamilyname: 'Lovelace',
        reporterorganization: 'Maths Lab',
        qualification: 'Physician',
        reportercountry: 'IE',
        reporteremail: 'ada@example.com',
        reporterphone: '+3531234567',
        reporterstreet: '1 Privacy Street',
        reportercity: 'Dublin',
        reporterpostcode: 'D02 ABC'
      }
    ],
    patient: {
      patientinitial: 'AL',
      patientgivenname: 'PatientGiven',
      patientfamilyname: 'PatientFamily',
      patientmedicalrecordnumber: 'MRN-12345',
      patientagegroup: 'Adult',
      patientsex: 'Female',
      patientmedicalhistorytext: 'Hypertension'
    },
    reaction: [
      {
        primarysourcereaction: 'Headache'
      }
    ],
    drugs: [
      {
        drugcharacterization: 'Suspect',
        medicinalproduct: 'Test product'
      }
    ],
    patientdeath: {
      patientdeathreport: 'Clinical narrative with reporter contact data'
    },
    summary: {
      narrativeincludeclinical: 'Clinical narrative with reporter contact data'
    },
    attachments: [
      {
        _id: 'attachment-id',
        fileName: 'report.pdf',
        fileType: 'pdf',
        mimeType: 'application/pdf',
        sizeBytes: 100,
        storageKey: 'private-storage-key.pdf',
        storageUri: '/uploads/private-storage-key.pdf'
      }
    ],
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-02T00:00:00Z'),
    ...overrides
  };
}

function jsonContainsValue(value, needle) {
  return JSON.stringify(value).includes(needle);
}

test('case list DTO uses an allowlisted dashboard shape and does not leak direct PII', async () => {
  const dto = await toCaseListDto(buildCase(), {
    formConfig: aeCaseFormConfig
  });

  assert.equal(dto.casenumber, 'AE-PII-1');
  assert.equal(dto.status, 'Submitted');
  assert.equal(dto.assignedReviewer.name, 'Review User');
  assert.equal(dto.suspectProduct, 'Test product');
  assert.equal(dto.reactionSummary, 'Headache');
  assert.equal(dto.patientIdentifierSummary, 'Provided');
  assert.ok(Array.isArray(dto.completenessBadges));

  assert.equal('patient' in dto, false);
  assert.equal('primarysource' in dto, false);
  assert.equal('summary' in dto, false);
  assert.equal('attachments' in dto, false);
  assert.equal('auditTrail' in dto, false);

  for (const value of PII_VALUES) {
    assert.equal(jsonContainsValue(dto, value), false, `${value} should not appear in list DTO`);
  }
});

test('reviewer detail DTO keeps required detail UI fields but removes unneeded contact and storage data', async () => {
  const dto = await toReviewerCaseDetailDto(buildCase(), {
    formConfig: aeCaseFormConfig,
    followUpRequests: [],
    auditLogs: [
      {
        _id: 'log-id',
        actorId: 'actor-id',
        actorName: 'Reviewer',
        actorEmail: 'actor@example.com',
        actorRole: 'reviewer',
        action: 'reviewer_review_updated',
        metadata: {
          reporterEmail: 'ada@example.com'
        },
        createdAt: new Date('2026-01-03T00:00:00Z')
      }
    ]
  });

  assert.equal(dto.patient.patientinitial, 'AL');
  assert.equal(dto.patient.patientagegroup, 'Adult');
  assert.equal(dto.primarysource[0].reportergivename, 'Ada');
  assert.equal(dto.primarysource[0].reporterfamilyname, 'Lovelace');
  assert.equal(dto.safetyreport.reporttype, 'Spontaneous');
  assert.equal(dto.attachments[0].fileName, 'report.pdf');
  assert.equal(dto.auditTrail[0].actor.name, 'Reviewer');

  assert.equal(dto.primarysource[0].reporteremail, undefined);
  assert.equal(dto.primarysource[0].reporterphone, undefined);
  assert.equal(dto.primarysource[0].reporterstreet, undefined);
  assert.equal(dto.patient.patientmedicalrecordnumber, undefined);
  assert.equal(dto.patient.patientgivenname, undefined);
  assert.equal(dto.attachments[0].storageKey, undefined);
  assert.equal(dto.attachments[0].storageUri, undefined);
  assert.equal(dto.auditTrail[0].actor.email, undefined);
  assert.equal(dto.auditTrail[0].details, undefined);
});

test('admin detail DTO returns the admin case panel fields without reporter contact details', () => {
  const dto = toAdminCaseDetailDto(buildCase());

  assert.equal(dto.casenumber, 'AE-PII-1');
  assert.equal(dto.assignedReviewer.name, 'Review User');
  assert.equal(dto.patient.patientinitial, 'AL');
  assert.equal(dto.safetyreport.reporttype, 'Spontaneous');
  assert.equal(dto.reactionCount, 1);
  assert.equal(dto.drugCount, 1);

  assert.equal('primarysource' in dto, false);
  assert.equal('summary' in dto, false);
  assert.equal('attachments' in dto, false);

  for (const value of PII_VALUES) {
    assert.equal(jsonContainsValue(dto, value), false, `${value} should not appear in admin detail DTO`);
  }
});

test('case response profiles provide one shared serializer configuration surface', () => {
  assert.deepEqual(CASE_RESPONSE_PROFILES.LIST.patientFields, []);
  assert.equal(CASE_RESPONSE_PROFILES.LIST.includeAttachments, false);
  assert.ok(CASE_RESPONSE_PROFILES.REVIEWER_DETAIL.patientFields.includes('patientinitial'));
  assert.ok(CASE_RESPONSE_PROFILES.REVIEWER_DETAIL.reporterFields.includes('reportergivename'));
  assert.equal(CASE_RESPONSE_PROFILES.ADMIN_DETAIL.includeNarrative, false);
});

test('case review permission middleware blocks unauthorised users from reviewer detail routes', async () => {
  const req = {
    user: {
      permissions: []
    }
  };
  const error = await new Promise((resolve) => {
    authorizePermissions([PERMISSIONS.CASE_REVIEW])(req, {}, resolve);
  });

  assert.equal(error.statusCode, 403);
  assert.equal(error.message, 'Forbidden');
});
