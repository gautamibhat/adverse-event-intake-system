import { Router } from 'express';
import { getCase, createAndSaveDraftCase, updateDraftCase, submitCase } from '../controllers/caseController.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { aeCaseFormConfig } from '../config/consumerFieldConfig.js';

const router = Router();

// Landing-page bootstrap payload for rendering the intake experience.
router.get('/ae-case-form-config', requireRole(['consumer', 'reviewer', 'admin']), (_req, res) => {
  res.status(200).json({
    success: true,
    data: aeCaseFormConfig,
  });
});

// Create and save a new draft. The handler is responsible for generating
// a unique case number as part of draft creation.
router.post('/draft', requireRole(['consumer', 'reviewer', 'admin']), createAndSaveDraftCase);

// Edit an existing draft or case for editing/review.
router.put('/:caseNumber', requireRole(['consumer', 'reviewer', 'admin']), updateDraftCase);

// Load an existing draft or case for editing/review.
router.get('/:caseNumber', requireRole(['consumer', 'reviewer', 'admin']), getCase);

// Submit an existing draft/case.
router.post('/:caseNumber/submit', requireRole(['consumer']), submitCase);

export default router;
