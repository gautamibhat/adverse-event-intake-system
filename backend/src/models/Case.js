import mongoose from 'mongoose';
import * as caseConstants from '../constants/referenceData.js';
import { randomUUID } from 'crypto';
import { AttachmentSchema } from './Attachment.js';

const { Schema } = mongoose;

const DrugReactionRelatednessSchema = new Schema(
  {
    drugreactionasses: { type: String, trim: true, default: '' },
    drugassessmentsource: { type: String, trim: true, default: '' },
    drugassessmentmethod: { type: String, trim: true, default: '' },
    drugresult: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const PatientSchema = new Schema(
  {
    patientinitial: { type: String, trim: true, uppercase: true, maxlength: 10},
    patientgivename: { type: String, trim: true, default: '' },
    patientfamilyname: { type: String, trim: true, default: '' },
    patientgpmedicalrecordnumber: { type: String, trim: true, default: '' },
    patientspecialistrecordnumber: { type: String, trim: true, default: '' },
    patienthospitalrecordnumber: { type: String, trim: true, default: '' },
    patientinvestigationnumber: { type: String, trim: true, default: '' },
    // patientbirthdateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null},
    patientbirthdate: { type: Date, default: null },
    patientonsetage: { type: Number, min: 0, max: 150, default: null },
    patientonsetageunit: { type: String, enum: caseConstants.AGE_UNITS, default: null},
    gestationperiod: { type: Number, default: null },
    gestationperiodunit: { type: String, enum: caseConstants.GESTATION_PERIOD_UNITS, default: null},
    patientagegroup: { type: String, enum: caseConstants.AGE_GROUPS, default: null},
    patientweight: { type: Number, min: 0, default: null },
    patientheight: { type: Number, min: 0, default: null },
    patientsex: { type: String, enum: caseConstants.SEX_OPTIONS, default: caseConstants.SEX_OPTIONS_MAP.UNKNOWN},
    // lastmenstrualdateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null},
    patientlastmenstrualdate: { type: Date, default: null },
    patientmedicalhistorytext: { type: String, trim: true, default: '' },
    resultstestsprocedures: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const ReporterSchema = new Schema(
  {
    reportertitle: { type: String, trim: true, enum: caseConstants.REPORTER_TITLES, default: caseConstants.REPORTER_TITLES_MAP.UNKNOWN },
    reportergivename: { type: String, trim: true, default: '' },
    reportermiddlename: { type: String, trim: true, default: '' },
    reporterfamilyname: { type: String, trim: true, default: '' },
    reporterorganization: { type: String, trim: true, default: '' },
    reporterdepartment: { type: String, trim: true, default: '' },
    reporterstreet: { type: String, trim: true, default: '' },
    reportercity: { type: String, trim: true, default: '' },
    reporterstate: { type: String, trim: true, default: '' },
    reporterpostcode: { type: String, trim: true, default: '' },
    reportercountry: { type: String, trim: true, default: '' },
    qualification: { type: String, trim: true, enum: caseConstants.REPORTER_QUALIFICATION, default: null },
    literaturereference: { type: String, trim: true, default: '' },
    studyname: { type: String, trim: true, default: '' },
    sponsorstudynumb: { type: String, trim: true, default: '' },
    observestudytype: { type: String, trim: true, enum: caseConstants.STUDY_TYPES, default: null },
    reporteremail: { type: String, email: true},
    reporterphone: { type: String, trim: true, default: '' },
    followupconsent: { type: Boolean, default: false }
  },
  { _id: false }
);

const MedicalHistorySchema = new Schema(
  {
    episodename: { type: String, trim: true, default: '' },
    // medicalstartdateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    medicalstartdate: { type: Date, default: null },
    medicalcontinue: { type: Boolean, default: null },
    // medicalenddateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    medicalenddate: { type: Date, default: null },
    medicalcomment: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

const PastDrugTherapySchema = new Schema(
  {
    drugname: { type: String, trim: true, default: '' },
    // drugstartdateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    drugstartdate: { type: Date, default: null },
    // drugenddateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    drugenddate: { type: Date, default: null },
    drugindication: { type: String, trim: true, default: '' },
    drugreaction: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const PatientDeathSchema = new Schema(
  {
    // patientdeathdateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    patientdeathdate: { type: Date, default: null },
    patientdeathreport: { type: String, trim: true, default: '' },
    patientautopsyyesno: { type: Boolean, default: null },
    patientdetermineautopsy: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const ParentSchema = new Schema(
  {
    parentidentification: { type: String, trim: true, default: '' },
    // parentbirthdateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    parentbirthdate: { type: Date, default: null },
    parentage: { type: Number, max: 150, default: null },
    parentageunit: { type: String, enum: caseConstants.AGE_UNITS, default: null},
    // parentlastmenstrualdateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    parentlastmenstrualdate: { type: Date, default: null },
    parentweight: { type: Number, min: 0, default: null },
    parentheight: { type: Number, min: 0, default: null },
    parentsex: { type: String, enum: caseConstants.SEX_OPTIONS, default: caseConstants.SEX_OPTIONS_MAP.UNKNOWN },
    parentmedicalrelevanttext: { type: String, trim: true, default: '' },
    parentmedicalhistory: { type: [MedicalHistorySchema], default: [] },
    parentpastdrugtherapy: { type: [PastDrugTherapySchema], default: [] },
  },
  { _id: false }
);

const DrugSchema = new Schema(
  {
    drugcharacterization: { type: String, enum: caseConstants.DRUG_CHARACTERIZATION },
    medicinalproduct: { type: String, trim: true, default: '' },
    // drugstartdateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    drugstartdate: { type: Date, default: null },
    // drugenddateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    drugenddate: { type: Date, default: null },
    obtaindrugcountry: { type: String, trim: true, default: '' },
    drugbatchnumb: { type: String, trim: true, default: '' },
    drugauthorizationnumb: { type: String, trim: true, default: '' },
    drugauthorizationcountry: { type: String, trim: true, default: '' },
    drugauthorizationholder: { type: String, trim: true, default: '' },
    drugstructuredosagenumb: { type: Number, default: null },
    drugstructuredosageunit: { type: String, trim: true, default: '' },
    drugseparatedosagenumb: {type: Number, default: null },
    drugintervaldosageunitnumb: {type: Number, default: null },
    drugintervaldosagedefinition: { type: String, enum: caseConstants.DURATION_UNITS, default: null},
    drugcumulativedosagenumb: {type: Number, default: null },
    drugcumulativedosageunit: { type: String, trim: true, default: '' },
    drugdosagetext: { type: String, trim: true, default: '' },
    drugdosageform: { type: String, trim: true, default: '' },
    drugadministrationroute: { type: String, enum: caseConstants.DRUG_ADMINISTRATION_ROUTES, trim: true, default: caseConstants.DRUG_ADMINISTRATION_ROUTES_MAP.UNKNOWN },
    drugparadministration: { type: String, enum: caseConstants.DRUG_ADMINISTRATION_ROUTES, trim: true, default: caseConstants.DRUG_ADMINISTRATION_ROUTES_MAP.UNKNOWN },
    reactiongestationperiod: { type: Number, default: null },
    reactiongestationperiodunit: { type: String, enum: caseConstants.GESTATION_PERIOD_UNITS, default: null},
    drugindication: { type: String, trim: true, default: '' },
    drugstartdateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    drugstartdate: { type: Date, default: null },
    drugstartperiod: { type: Number, default: null },
    drugstartperiodunit: { type: String, enum: caseConstants.DURATION_UNITS, default: null },
    druglastperiod: { type: Number, default: null },
    druglastperiodunit: { type: String, enum: caseConstants.DURATION_UNITS, default: null },
    drugenddateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    drugenddate: { type: Date, default: null },
    drugtreatmentduration: { type: Number, default: null },
    drugtreatmentdurationunit: { type: String, enum: caseConstants.DURATION_UNITS, default: null },
    actiondrug: { type: String, enum: caseConstants.ACTION_TAKEN, default: caseConstants.ACTION_TAKEN_MAP.UNKNOWN },
    drugrecurreadministration: { type: Boolean, default: null },
    drugadditional: { type: String, trim: true, default: '' },
    drugrecuraction: { type: String, trim: true, default: '' },
    drugreactionrelatedness: { type: DrugReactionRelatednessSchema, default: () => ({}) },
  },
  { _id: false }
);

const ReactionSchema = new Schema(
  {
    primarysourcereaction: { type: String, trim: true, default: '' },
    // reactionstartdateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    reactionstartdate: { type: Date, default: null },
    // reactionenddateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    reactionenddate: { type: Date, default: null },
    reactionduration: { type: Number, default: null },
    reactiondurationunit: { type: String, enum: caseConstants.DURATION_UNITS, default: null },
    reactionfirsttime: { type: Number, default: null },
    reactionfirsttimeunit: { type: String, enum: caseConstants.DURATION_UNITS, default: null },
    reactionlasttime: { type: Number, default: null },
    reactionlasttimeunit: { type: String, enum: caseConstants.DURATION_UNITS, default: null },
    reactionoutcome: { type: String, enum: caseConstants.REACTION_OUTCOMES, default: caseConstants.REACTION_OUTCOMES_MAP.UNKNOWN },
  },
  { _id: false }
);

const TestSchema = new Schema(
  {
    // testdateformat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    testdate: { type: Date, default: null },
    testname: { type: String, trim: true, default: '' },
    testresult: {type: String, trim: true, default: '' },
    testunit: { type: String, trim: true, default: '' },
    lowtestrange: { type: String, trim: true, default: '' },
    hightestrange: { type: String, trim: true, default: '' },
    moreinformation: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const SummarySchema = new Schema(
  {
    narrativeincludeclinical: { type: String, trim: true, default: '' },
    reportercomment: { type: String, trim: true, default: '' },
    senderdiagnosis: { type: String, trim: true, default: '' },
    sendercomment: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const SafetyReportSchema = new Schema(
  {
    reporttype: { type: String, enum: caseConstants.REPORT_TYPES, default: caseConstants.REPORT_TYPES_MAP.UNKNOWN },
    serious: { type: Boolean, default: null },
    seriousnessdeath: { type: Boolean, default: null },
    seriousnesslifethreatening: { type: Boolean, default: null },
    seriousnesshospitalization: { type: Boolean, default: null },
    seriousnessdisabling: { type: Boolean, default: null },
    seriousnesscongenitalanomali: { type: Boolean, default: null },
    seriousnessother: { type: Boolean, default: null },
    fulfillexpeditecriteria: { type: Boolean, default: null },
    casenullification: { type: Boolean, default: null },
    nullificationreason: { type: String, trim: true, default: '' },
    medicallyconfirm: { type: Boolean, default: false },
    duplicatesource: { type: String, trim: true, default: '' },
    duplicatenumb: { type: String, trim: true, default: '' },
    linkreportnumb: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const AuditTrailSchema = new Schema(
  {
    action: { type: String, trim: true, required: true },
    path: { type: String, trim: true, default: '' },
    oldValue: { type: Schema.Types.Mixed, default: null },
    newValue: { type: Schema.Types.Mixed, default: null },
    reason: { type: String, trim: true, default: '' },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    changedAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const ConsentSchema = new Schema(
  {
    consentObtained: { type: Boolean, default: false },
    // consentObtainedDateFormat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    consentObtainedDate: { type: Date, default: null },
    consentWithdrawn: { type: Boolean, default: false },
    // consentWithdrawnDateFormat: { type: String, enum: caseConstants.E2B_DATE_FORMATS, default: null },
    consentWithdrawnDate: { type: Date, default: null },
    consentComments: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

const ReviewerReviewSchema = new Schema(
  {
    reviewerNotes: { type: String, trim: true, default: '' },
    reviewOutcome: { type: String, trim: true, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null }
  },
  { _id: false }
);


const CaseSchema = new Schema(
  {
    uuid: { type: String, default: () => randomUUID(), unique: true, index: true },
    casenumber: { type: String, required: true, unique: true, trim: true, index: true },
    status: { type: String, enum: caseConstants.CASE_STATUS, index: true, default: caseConstants.CASE_STATUS_MAP.INCOMPLETE },
    assignedReviewer: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    assignedAt: { type: Date, default: null },
    draftTokenHash: { type: String, default: '', select: false },
    draftTokenCreatedAt: { type: Date, default: null, select: false },

    safetyreport: { type: SafetyReportSchema, default: () => ({}) },
    primarysource: { type: [ReporterSchema], default: [] },
    patient: { type: PatientSchema, default: () => ({}) },
    patientmedicalhistory: { type: [MedicalHistorySchema], default: [] },
    patientpastdrugtherapy: { type: [PastDrugTherapySchema], default: [] },
    patientdeath: { type: PatientDeathSchema, default: () => ({}) },
    parent: { type: ParentSchema, default: () => ({}) },
    reaction: { type: [ReactionSchema], default: [] },
    drugs: { type: [DrugSchema], default: [] },
    test: { type: [TestSchema], default: [] },
    summary: { type: SummarySchema, default: () => ({}) },
    
    
    attachments: { type: [AttachmentSchema], default: [] },
    consent: { type: ConsentSchema, default: () => ({}) },
    reviewerReview: { type: ReviewerReviewSchema, default: () => ({}) },
    auditTrail: { type: [AuditTrailSchema], default: [] }
  },
  {
    timestamps: true,
    minimize: false
  }
);

export const Case = mongoose.model('Case', CaseSchema);
