import { Router } from 'express';
import { PERMISSIONS } from '../constants/auth.js';
import { authenticateUser, authorizePermissions, requirePasswordChangeComplete } from '../middleware/authMiddleware.js';
import {
  assignToMe,
  createFollowUpRequest,
  downloadAttachment,
  exportStructuredCase,
  getCaseDetails,
  getDashboard,
  getReports,
  listFollowUps,
  listReadyForMapping,
  listCases,
  unassign,
  updateReview
} from '../controllers/reviewerController.js';

const router = Router();

router.use(
  authenticateUser,
  requirePasswordChangeComplete,
  authorizePermissions([PERMISSIONS.CASE_REVIEW])
);

router.get('/summary', (_req, res) => {
  res.status(200).json({
    message: 'Reviewer API access granted'
  });
});
router.get('/dashboard', getDashboard);
router.get('/follow-ups', listFollowUps);
router.get('/ready-for-mapping', listReadyForMapping);
router.get('/reports', getReports);
router.get('/cases', listCases);
router.get('/cases/:id/export', exportStructuredCase);
router.get('/cases/:id/attachments/:attachmentId/download', downloadAttachment);
router.get('/cases/:id', getCaseDetails);
router.post('/cases/:id/follow-up', createFollowUpRequest);
router.patch('/cases/:id/review', updateReview);
router.patch('/cases/:id/assign', assignToMe);
router.patch('/cases/:id/unassign', unassign);

export default router;
