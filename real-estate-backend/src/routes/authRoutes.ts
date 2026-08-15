import express from 'express';
import { register, login, getCurrentUser, googleAuth, forgotPassword, resetPassword } from '../controllers/authController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/google', googleAuth);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Get current logged in user profile
router.get('/me', protect, getCurrentUser);

export default router;