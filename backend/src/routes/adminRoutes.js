import { Router } from 'express';
import { PERMISSIONS } from '../constants/auth.js';
import { createUser, listUsers, updateUser } from '../controllers/adminUserController.js';
import { authenticateUser, authorizePermissions } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateUser, authorizePermissions([PERMISSIONS.ADMIN_ACCESS]));

router.get('/summary', (_req, res) => {
  res.status(200).json({
    message: 'Admin API access granted'
  });
});

router.get('/users', listUsers);
router.post('/users', authorizePermissions([PERMISSIONS.USER_MANAGE]), createUser);
router.put('/users/:userId', authorizePermissions([PERMISSIONS.USER_MANAGE]), updateUser);

export default router;
