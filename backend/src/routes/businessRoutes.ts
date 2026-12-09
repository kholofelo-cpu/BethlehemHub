
import { Router } from 'express';

import {
  getBusinesses,
  createBusiness,
} from '../controllers/businessController';

import { auth } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

router.get('/', asyncHandler(getBusinesses));
router.post('/', auth, asyncHandler(createBusiness));

export default router;
