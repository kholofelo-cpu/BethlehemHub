
import { Router } from 'express';

import {
  register,
  login,
  logout,
  getCurrentUser,
} from '../controllers/authController';

import {
  forgotPassword,
  resetPassword,
} from '../controllers/passwordResetController';

import { asyncHandler } from '../middleware/asyncHandler';
import { auth } from '../middleware/auth';

const router = Router();

// Registration and authentication
router.post('/register', asyncHandler(register));
router.post('/login', asyncHandler(login));
router.post('/logout', logout);
router.get('/me', auth, getCurrentUser);

// Password recovery
router.post('/forgot-password', asyncHandler(forgotPassword));
router.post('/reset-password', asyncHandler(resetPassword));

export default router;
