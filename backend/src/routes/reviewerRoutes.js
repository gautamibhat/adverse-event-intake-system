import { Router } from 'express';
import { PERMISSIONS } from '../constants/auth.js';
import { authenticateUser, authorizePermissions, requirePasswordChangeComplete } from '../middleware/authMiddleware.js';
import {
  createFollowUpRequest,
  getCaseDetails,
  listCases,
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
router.get('/cases', listCases);
router.get('/cases/:id', getCaseDetails);
router.post('/cases/:id/follow-up', createFollowUpRequest);
router.patch('/cases/:id/review', updateReview);

export default router;
