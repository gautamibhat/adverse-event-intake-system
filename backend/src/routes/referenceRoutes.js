import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { lookupDrug, lookupMeddraTerms } from '../controllers/referenceController.js';
import { env } from '../config/env.js';

const router = Router();

const referenceLookupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.nodeEnv === 'test' ? 1000 : 45,
  standardHeaders: true,
  legacyHeaders: false
});

router.get('/drug', referenceLookupLimiter, lookupDrug);
router.get('/meddra-terms', referenceLookupLimiter, lookupMeddraTerms);

export default router;
