import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { currentUser, forgotPassword, login, register, resetPassword, verifyOtp } from '../controllers/auth.controller.js';
import { requireAuthentication, requireResetAuthorization } from '../middleware/auth.middleware.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many attempts. Please wait a few minutes and try again.' } });
const recoveryLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many recovery attempts. Please try again later.' } });

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/me', requireAuthentication, currentUser);
router.post('/forgot-password', recoveryLimiter, forgotPassword);
router.post('/verify-otp', recoveryLimiter, verifyOtp);
router.post('/reset-password', recoveryLimiter, requireResetAuthorization, resetPassword);

export default router;

