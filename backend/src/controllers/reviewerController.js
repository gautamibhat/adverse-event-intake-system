import * as reviewerService from '../services/reviewerService.js';

export async function getDashboard(req, res, next) {
  try {
    res.status(200).json({
      data: await reviewerService.getReviewerDashboard(req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function listCases(req, res, next) {
  try {
    res.status(200).json({
      data: await reviewerService.listReviewerCases({
        status: req.query.status,
        search: req.query.search,
        page: req.query.page,
        limit: req.query.limit,
        quickFilter: req.query.quickFilter,
        assignedReviewerId: req.query.assignedReviewerId,
        assignedToMe: req.query.assignedToMe === 'true',
        seriousness: req.query.seriousness,
        followUpPending: req.query.followUpPending === 'true',
        actor: req.user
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

export async function listFollowUps(req, res, next) {
  try {
    res.status(200).json({
      data: await reviewerService.listFollowUpRequests({
        status: req.query.status
      })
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

export async function assignToMe(req, res, next) {
  try {
    res.status(200).json({
      data: await reviewerService.assignCaseToReviewer(req.params.id, req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function unassign(req, res, next) {
  try {
    res.status(200).json({
      data: await reviewerService.unassignReviewerCase(req.params.id, req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function listReadyForMapping(req, res, next) {
  try {
    res.status(200).json({
      data: await reviewerService.getReadyForMappingCases({
        search: req.query.search,
        page: req.query.page,
        limit: req.query.limit,
        actor: req.user
      })
    });
  } catch (error) {
    next(error);
  }
}

export async function exportStructuredCase(req, res, next) {
  try {
    res.status(200).json({
      data: await reviewerService.getStructuredCaseExport(req.params.id)
    });
  } catch (error) {
    next(error);
  }
}

export async function downloadAttachment(req, res, next) {
  try {
    const attachment = await reviewerService.getReviewerAttachmentDownload(
      req.params.id,
      req.params.attachmentId
    );

    res.setHeader('Content-Type', attachment.mimeType);
    res.download(attachment.filePath, attachment.fileName, (error) => {
      if (error && !res.headersSent) {
        next(error);
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function getReports(req, res, next) {
  try {
    res.status(200).json({
      data: await reviewerService.getReviewReports()
    });
  } catch (error) {
    next(error);
  }
}
