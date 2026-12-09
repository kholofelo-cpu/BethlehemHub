
import { Router } from 'express';

import {
  getJobs,
  createJob,
} from '../controllers/jobController';

import { auth } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

router.get('/', asyncHandler(getJobs));
router.post('/', auth, asyncHandler(createJob));

export default router;
