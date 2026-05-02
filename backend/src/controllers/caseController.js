import * as caseService from '../services/caseService.js';
import { validateCase } from '../services/caseValidationService.js';

export async function validateCaseForReview (req, res, next) {
  try {
    const caseDoc = await caseService.getCaseById(req.params.caseNumber);
    const validationResult = await validateCase(caseDoc);

    return res.json(validationResult);
  } catch (error) {
    return next(error);
  }
};

export async function createAndSaveDraftCase(req, res, next) {
  try {
    const draft = await caseService.saveDraftIntake(req.body);
    res.json(draft);
  } catch (error) {
    next(error);
  }
}

export async function updateDraftCase(req, res, next) {
  try {
    const caseDoc = await caseService.updateSavedDraft(
      req.params.caseNumber,
      req.body?.data ?? req.body,
      req.body?.draftToken
    );
    res.json(caseDoc);
  } catch (error) {
    next(error);
  }
}

export async function submitCase(req, res, next) {
  try {
    const caseDoc = await caseService.submitCase(
      req.params.caseNumber,
      req.body?.data ?? {},
      req.body?.draftToken
    );
    res.json(caseDoc);
  } catch (error) {
    next(error);
  }
}

export async function getCase(req, res, next) {
  try {
    const caseDoc = await caseService.getCaseById(req.params.caseNumber);
    res.json(caseDoc);
  } catch (error) {
    next(error);
  }
}

export async function retrieveDraft(req, res, next) {
  try {
    const caseDoc = await caseService.retrieveDraft(
      req.body?.caseId,
      req.body?.draftToken
    );
    res.json(caseDoc);
  } catch (error) {
    next(error);
  }
}
