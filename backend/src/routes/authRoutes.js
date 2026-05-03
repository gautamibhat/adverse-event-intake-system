import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { changePassword, getCurrentUser, login, logout } from '../controllers/authController.js';
import { authenticateUser } from '../middleware/authMiddleware.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.nodeEnv === 'test' ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false
});

router.get('/me', getCurrentUser);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.post('/change-password', authenticateUser, changePassword);

export default router;
