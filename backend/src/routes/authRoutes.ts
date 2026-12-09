
import { Router } from 'express';

import {
  register,
  login,
  logout,
  getCurrentUser,
} from '../controllers/authController';
import { asyncHandler } from '../middleware/asyncHandler';
import { auth } from '../middleware/auth';

const router = Router();

router.post('/register', asyncHandler(register));
router.post('/login', asyncHandler(login));
router.post('/logout', logout);
router.get('/me', auth, getCurrentUser);

export default router;
