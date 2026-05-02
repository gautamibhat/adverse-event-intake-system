import { Router } from 'express';
import { PERMISSIONS } from '../constants/auth.js';
import { authenticateUser, authorizePermissions } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateUser, authorizePermissions([PERMISSIONS.CASE_REVIEW]));

router.get('/summary', (_req, res) => {
  res.status(200).json({
    message: 'Reviewer API access granted'
  });
});

export default router;
