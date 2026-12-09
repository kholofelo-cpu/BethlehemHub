import { Router } from 'express';

import {
  getJobs,
  createJob,
} from '../controllers/jobController';

import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

// Public job browsing
router.get('/', asyncHandler(getJobs));

// Only Admin can create jobs
router.post(
  '/',
  auth,
  authorizeRoles('Admin'),
  asyncHandler(createJob)
);

export default router;