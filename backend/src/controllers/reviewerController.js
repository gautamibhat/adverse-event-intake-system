import * as reviewerService from '../services/reviewerService.js';

export async function listCases(req, res, next) {
  try {
    res.status(200).json({
      data: await reviewerService.listReviewerCases({
        status: req.query.status,
        search: req.query.search,
        page: req.query.page,
        limit: req.query.limit,
        quickFilter: req.query.quickFilter
      })
    });
  } catch (error) {
    next(error);
  }
}

export async function getCaseDetails(req, res, next) {
  try {
    res.status(200).json({
      data: await reviewerService.getReviewerCaseDetails(req.params.id)
    });
  } catch (error) {
    next(error);
  }
}

export async function createFollowUpRequest(req, res, next) {
  try {
    res.status(201).json({
      data: await reviewerService.createFollowUpRequest(req.params.id, req.body, req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function updateReview(req, res, next) {
  try {
    res.status(200).json({
      data: await reviewerService.updateReviewerReview(req.params.id, req.body, req.user)
    });
  } catch (error) {
    next(error);
  }
}
