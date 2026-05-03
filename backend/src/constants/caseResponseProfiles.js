export const CASE_RESPONSE_PROFILES = Object.freeze({
  LIST: Object.freeze({
    name: 'list',
    patientFields: Object.freeze([]),
    reporterFields: Object.freeze([]),
    includeAttachments: false,
    includeAuditTrail: false,
    includeNarrative: false
  }),
  REVIEWER_DETAIL: Object.freeze({
    name: 'reviewer_detail',
    patientFields: Object.freeze([
      'patientinitial',
      'patientagegroup',
      'patientonsetage',
      'patientonsetageunit',
      'patientsex',
      'patientmedicalhistorytext'
    ]),
    reporterFields: Object.freeze([
      'reportertitle',
      'reportergivename',
      'reporterfamilyname',
      'reporterorganization',
      'qualification',
      'reportercountry',
      'followupconsent'
    ]),
    includeAttachments: true,
    includeAuditTrail: true,
    includeNarrative: true
  }),
  ADMIN_DETAIL: Object.freeze({
    name: 'admin_detail',
    patientFields: Object.freeze([
      'patientinitial'
    ]),
    reporterFields: Object.freeze([]),
    includeAttachments: false,
    includeAuditTrail: false,
    includeNarrative: false
  }),
  EXPORT: Object.freeze({
    name: 'export',
    includeStructuredCase: true
  })
});
