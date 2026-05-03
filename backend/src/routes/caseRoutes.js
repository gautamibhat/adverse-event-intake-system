import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createAndSaveDraftCase, retrieveDraft, updateDraftCase, submitCase } from '../controllers/caseController.js';
import { deleteAttachment, listAttachments, uploadAttachments } from '../controllers/attachmentController.js';
import { env } from '../config/env.js';
import { getEffectiveFormConfig } from '../services/formConfigService.js';

const router = Router();

const draftWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.nodeEnv === 'test' ? 1000 : 60,
  standardHeaders: true,
  legacyHeaders: false
});

const attachmentUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.nodeEnv === 'test' ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false
});

// Landing-page bootstrap payload for rendering the intake experience.
router.get('/ae-case-form-config', async (_req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      data: await getEffectiveFormConfig({ includeDisabled: false }),
    });
  } catch (error) {
    next(error);
  }
});

// Create and save a new draft. The handler is responsible for generating
// a unique case number as part of draft creation.
router.post('/draft', draftWriteLimiter, createAndSaveDraftCase);

// Retrieve a guest draft with the case number and draft token.
router.post('/draft/retrieve', draftWriteLimiter, retrieveDraft);

router.get('/:caseNumber/attachments', listAttachments);
router.post('/:caseNumber/attachments', attachmentUploadLimiter, uploadAttachments);
router.delete('/:caseNumber/attachments/:attachmentId', draftWriteLimiter, deleteAttachment);

// Edit an existing draft or case for editing/review.
router.put('/:caseNumber', draftWriteLimiter, updateDraftCase);

// Submit an existing draft/case.
router.post('/:caseNumber/submit', draftWriteLimiter, submitCase);

export default router;
