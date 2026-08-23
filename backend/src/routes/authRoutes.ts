import express from 'express';
import rateLimit from 'express-rate-limit';
import { loginUser, changePassword } from '../controllers/authController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

// Rate limiter: 10 requests per 30 minutes
const loginLimiter = rateLimit({
  windowMs: 30 * 60 * 1000, // 30 minutes
  max: 10, // Limit each IP to 10 requests per windowMs
  message: { message: 'Too many login attempts from this IP, please try again after 30 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/login', loginLimiter, loginUser);
router.post('/change-password', protect, changePassword);

export default router;
