import mongoose from 'mongoose';
import { CASE_STATUS, DATE_PRECISION, EVENT_OUTCOMES, REPORTER_TYPES, SEX_OPTIONS } from '../constants/referenceData.js';

const ReporterSchema = new mongoose.Schema(
  {
    type: { type: String, enum: REPORTER_TYPES, default: 'other' },
    nameOrInitials: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    relationshipToPatient: { type: String, default: '' },
    countryCode: { type: String, default: 'US' },
    followupConsent: { type: Boolean, default: true }
  },
  { _id: false }
);

const PatientSchema = new mongoose.Schema(
  {
    identifierToken: { type: String, default: '' },
    ageValue: { type: Number, min: 0, max: 120 },
    ageGroup: { type: String, default: '' },
    sex: { type: String, enum: SEX_OPTIONS, default: 'unknown' },
    countryCode: { type: String, default: 'US' }
  },
  { _id: false }
);

const ProductSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['suspect', 'concomitant'], default: 'suspect' },
    name: { type: String, default: '' },
    doseText: { type: String, default: '' },
    route: { type: String, default: '' },
    indication: { type: String, default: '' },
    startDate: { type: String, default: '' },
    stopDate: { type: String, default: '' }
  },
  { _id: false }
);

const EventSchema = new mongoose.Schema(
  {
    descriptionVerbatim: { type: String, default: '' },
    onsetDate: { type: String, default: '' },
    onsetPrecision: { type: String, enum: DATE_PRECISION, default: 'unknown' },
    seriousFlag: { type: Boolean, default: false },
    seriousnessCriteria: [{ type: String }],
    outcome: { type: String, enum: EVENT_OUTCOMES, default: 'unknown' },
    ongoingFlag: { type: Boolean, default: false },
    deathFlag: { type: Boolean, default: false }
  },
  { _id: false }
);

const ConsentSchema = new mongoose.Schema(
  {
    privacyAck: { type: Boolean, default: false },
    truthDeclaration: { type: Boolean, default: false }
  },
  { _id: false }
);

const CaseSchema = new mongoose.Schema(
  {
    caseNumber: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: Object.values(CASE_STATUS),
      default: CASE_STATUS.INCOMPLETE
    },
    minValid: { type: Boolean, default: false },
    reviewReady: { type: Boolean, default: false },
    regMappingReady: { type: Boolean, default: false },
    submittedAt: { type: Date },
    reporter: { type: ReporterSchema, default: () => ({}) },
    patient: { type: PatientSchema, default: () => ({}) },
    products: { type: [ProductSchema], default: [] },
    events: { type: [EventSchema], default: [] },
    consent: { type: ConsentSchema, default: () => ({}) },
    sectionMeta: {
      reporter: { requiredLevel: { type: String, default: 'required' } },
      patient: { requiredLevel: { type: String, default: 'required' } },
      product: { requiredLevel: { type: String, default: 'required' } },
      event: { requiredLevel: { type: String, default: 'required' } },
      consent: { requiredLevel: { type: String, default: 'required' } }
    }
  },
  { timestamps: true }
);

export const Case = mongoose.model('Case', CaseSchema);
