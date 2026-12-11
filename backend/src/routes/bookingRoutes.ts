
import { Router } from 'express';

import { createSalonBooking } from '../controllers/salonAvailabilityController';
import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

router.post(
  '/',
  auth,
  authorizeRoles('Customer'),
  asyncHandler(createSalonBooking)
);

export default router;
