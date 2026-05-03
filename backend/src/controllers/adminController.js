import * as adminService from '../services/adminService.js';
import * as userService from '../services/userService.js';

export async function getDashboard(req, res, next) {
  try {
    res.status(200).json({ data: await adminService.getDashboardStats() });
  } catch (error) {
    next(error);
  }
}

export async function listUsers(req, res, next) {
  try {
    res.status(200).json({ data: await userService.listUsers({ excludeUserId: req.user?.id }) });
  } catch (error) {
    next(error);
  }
}

export async function createUser(req, res, next) {
  try {
    const user = await userService.createUser(req.body, req.user);
    res.status(201).json({ data: user });
  } catch (error) {
    next(error);
  }
}

export async function updateUser(req, res, next) {
  try {
    const user = await userService.updateUser(req.params.userId, req.body, req.user);
    res.status(200).json({ data: user });
  } catch (error) {
    next(error);
  }
}

export async function listCases(req, res, next) {
  try {
    res.status(200).json({
      data: await adminService.listCases({
        assignment: req.query.assignment,
        status: req.query.status,
        reviewerId: req.query.reviewerId,
        search: req.query.search,
        page: req.query.page,
        limit: req.query.limit
      })
    });
  } catch (error) {
    next(error);
  }
}

export async function getCaseDetails(req, res, next) {
  try {
    res.status(200).json({ data: await adminService.getCaseDetails(req.params.caseNumber) });
  } catch (error) {
    next(error);
  }
}

export async function assignCase(req, res, next) {
  try {
    res.status(200).json({
      data: await adminService.assignCase(
        req.params.caseNumber,
        req.body?.reviewerId,
        req.user
      )
    });
  } catch (error) {
    next(error);
  }
}

export async function listReviewers(_req, res, next) {
  try {
    res.status(200).json({ data: await adminService.listReviewers() });
  } catch (error) {
    next(error);
  }
}

export async function getFormConfiguration(_req, res, next) {
  try {
    res.status(200).json({ data: await adminService.getFormConfigurationSummary() });
  } catch (error) {
    next(error);
  }
}

export async function updateFormFieldConfiguration(req, res, next) {
  try {
    res.status(200).json({
      data: await adminService.updateFormFieldConfiguration(req.body, req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function listAuditLogs(_req, res, next) {
  try {
    res.status(200).json({ data: await adminService.listAuditLogs() });
  } catch (error) {
    next(error);
  }
}

export async function getSettings(_req, res, next) {
  try {
    res.status(200).json({ data: await adminService.getAdminSettings() });
  } catch (error) {
    next(error);
  }
}

export async function updateSettings(req, res, next) {
  try {
    res.status(200).json({ data: await adminService.updateAdminSettings(req.body, req.user) });
  } catch (error) {
    next(error);
  }
}
