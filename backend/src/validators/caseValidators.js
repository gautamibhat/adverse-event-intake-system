import { z } from 'zod';
import { DATE_PRECISION, EVENT_OUTCOMES, REPORTER_TYPES, SEX_OPTIONS } from '../constants/referenceData.js';

const reporterSchema = z.object({
  type: z.enum(REPORTER_TYPES).optional(),
  nameOrInitials: z.string().max(100).optional(),
  email: z.string().email().or(z.literal('')).optional(),
  phone: z.string().max(30).optional(),
  relationshipToPatient: z.string().max(50).optional(),
  countryCode: z.string().max(3).optional(),
  followupConsent: z.boolean().optional()
});

const patientSchema = z.object({
  identifierToken: z.string().max(30).optional(),
  ageValue: z.number().min(0).max(120).optional(),
  ageGroup: z.string().max(30).optional(),
  sex: z.enum(SEX_OPTIONS).optional(),
  countryCode: z.string().max(3).optional()
});

const productSchema = z.object({
  role: z.enum(['suspect', 'concomitant']).optional(),
  name: z.string().max(200).optional(),
  doseText: z.string().max(100).optional(),
  route: z.string().max(50).optional(),
  indication: z.string().max(150).optional(),
  startDate: z.string().max(20).optional(),
  stopDate: z.string().max(20).optional()
});

const eventSchema = z.object({
  descriptionVerbatim: z.string().max(3000).optional(),
  onsetDate: z.string().max(20).optional(),
  onsetPrecision: z.enum(DATE_PRECISION).optional(),
  seriousFlag: z.boolean().optional(),
  seriousnessCriteria: z.array(z.string().max(80)).optional(),
  outcome: z.enum(EVENT_OUTCOMES).optional(),
  ongoingFlag: z.boolean().optional(),
  deathFlag: z.boolean().optional()
});

const consentSchema = z.object({
  privacyAck: z.boolean().optional(),
  truthDeclaration: z.boolean().optional()
});

export const saveDraftSchema = z.object({
  reporter: reporterSchema.optional(),
  patient: patientSchema.optional(),
  products: z.array(productSchema).optional(),
  events: z.array(eventSchema).optional(),
  consent: consentSchema.optional()
});
