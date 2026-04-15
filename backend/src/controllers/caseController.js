import * as caseService from '../services/caseService.js';

export async function createDraftCase(req, res, next) {
  try {
    const caseDoc = await caseService.createDraftCase();
    res.status(201).json(caseDoc);
  } catch (error) {
    next(error);
  }
}

export async function saveDraftCase(req, res, next) {
  try {
    const caseDoc = await caseService.saveDraftIntake(req.params.caseId, req.body);
    res.json(caseDoc);
  } catch (error) {
    next(error);
  }
}

export async function submitCase(req, res, next) {
  try {
    const caseDoc = await caseService.submitCase(req.params.caseId);
    res.json(caseDoc);
  } catch (error) {
    next(error);
  }
}

export async function getCase(req, res, next) {
  try {
    const caseDoc = await caseService.getCaseById(req.params.caseId);
    res.json(caseDoc);
  } catch (error) {
    next(error);
  }
}
