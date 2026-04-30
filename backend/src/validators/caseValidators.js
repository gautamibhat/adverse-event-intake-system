/*TODO: This file is currently not being used. We should implement it in the case validation service.*/

import { z } from 'zod';
import * as caseConstants from '../constants/referenceData.js';

const reporterSchema = z.object({
  qualification: z.enum(caseConstants.REPORTER_QUALIFICATION).optional(),
  reportergivename: z.string().max(100).optional(),
  reportermiddlename: z.string().max(100).optional(),
  reporterfamilyname: z.string().max(100).optional(),
  reporteremail: z.string().email().or(z.literal('')).optional(),
  reporterphone: z.string().max(30).optional(),
  followupconsent: z.boolean().optional()
});

const patientSchema = z.object({
  patientgivename: z.string().max(30).optional(),
  patientfamilyname: z.string().max(30).optional(),
  patientonsetage: z.number().min(0).max(150).optional(),
  patientagegroup: z.enum(caseConstants.AGE_GROUPS).optional(),
  patientsex: z.enum(caseConstants.SEX_OPTIONS).optional(),
});
