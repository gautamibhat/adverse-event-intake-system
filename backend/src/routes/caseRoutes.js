import { Router } from 'express';
import { createAndSaveDraftCase, retrieveDraft, updateDraftCase, submitCase } from '../controllers/caseController.js';
import { aeCaseFormConfig } from '../config/consumerFieldConfig.js';

const router = Router();

// Landing-page bootstrap payload for rendering the intake experience.
router.get('/ae-case-form-config', (_req, res) => {
  res.status(200).json({
    success: true,
    data: aeCaseFormConfig,
  });
});

// Create and save a new draft. The handler is responsible for generating
// a unique case number as part of draft creation.
router.post('/draft', createAndSaveDraftCase);

// Retrieve a guest draft with the case ID and draft token.
router.post('/draft/retrieve', retrieveDraft);

// Edit an existing draft or case for editing/review.
router.put('/:caseNumber', updateDraftCase);

// Submit an existing draft/case.
router.post('/:caseNumber/submit', submitCase);

export default router;
