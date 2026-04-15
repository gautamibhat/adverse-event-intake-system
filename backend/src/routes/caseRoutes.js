import { Router } from 'express';
import { createDraftCase, getCase, saveDraftCase, submitCase } from '../controllers/caseController.js';
import { validateBody } from '../middleware/validate.js';
import { saveDraftSchema } from '../validators/caseValidators.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.post('/draft', requireRole(['consumer', 'reviewer', 'admin']), createDraftCase);
router.get('/:caseId', requireRole(['consumer', 'reviewer', 'admin']), getCase);
router.put('/:caseId/intake', requireRole(['consumer', 'reviewer', 'admin']), validateBody(saveDraftSchema), saveDraftCase);
router.post('/:caseId/submit', requireRole(['consumer']), submitCase);

export default router;
