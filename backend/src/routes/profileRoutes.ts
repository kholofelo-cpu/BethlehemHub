
import { Router } from 'express';

import {
  getProfile,
  updateProfile,
} from '../controllers/profileController';

import { asyncHandler } from '../middleware/asyncHandler';
import { auth } from '../middleware/auth';

const router = Router();

// All profile operations require authentication.
router.get('/', auth, asyncHandler(getProfile));
router.put('/', auth, asyncHandler(updateProfile));

export default router;
