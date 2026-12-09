import { Router } from 'express';

import {
  getBusinesses,
  createBusiness,
} from '../controllers/businessController';

import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

// Public business browsing
router.get('/', asyncHandler(getBusinesses));

// Only Admin can create businesses
router.post(
  '/',
  auth,
  authorizeRoles('Admin'),
  asyncHandler(createBusiness)
);

export default router;