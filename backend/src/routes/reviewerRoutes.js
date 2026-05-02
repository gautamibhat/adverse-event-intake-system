import { Router } from 'express';
import { PERMISSIONS } from '../constants/auth.js';
import { authenticateUser, authorizePermissions, requirePasswordChangeComplete } from '../middleware/authMiddleware.js';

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

export default router;
