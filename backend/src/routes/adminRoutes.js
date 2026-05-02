import { Router } from 'express';
import { PERMISSIONS } from '../constants/auth.js';
import {
  assignCase,
  createUser,
  getCaseDetails,
  getDashboard,
  getFormConfiguration,
  getSettings,
  listAuditLogs,
  listCases,
  listReviewers,
  listUsers,
  updateFormFieldConfiguration,
  updateSettings,
  updateUser
} from '../controllers/adminController.js';
import { authenticateUser, authorizePermissions, requirePasswordChangeComplete } from '../middleware/authMiddleware.js';

const router = Router();

router.use(
  authenticateUser,
  requirePasswordChangeComplete,
  authorizePermissions([PERMISSIONS.ADMIN_ACCESS])
);

router.get('/dashboard', getDashboard);
router.get('/users', listUsers);
router.post('/users', authorizePermissions([PERMISSIONS.USER_MANAGE]), createUser);
router.put('/users/:userId', authorizePermissions([PERMISSIONS.USER_MANAGE]), updateUser);
router.get('/reviewers', listReviewers);
router.get('/cases', listCases);
router.get('/cases/:caseNumber', getCaseDetails);
router.put('/cases/:caseNumber/assignment', assignCase);
router.get('/form-config', getFormConfiguration);
router.patch('/form-config/field', updateFormFieldConfiguration);
router.get('/audit-logs', listAuditLogs);
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

export default router;
