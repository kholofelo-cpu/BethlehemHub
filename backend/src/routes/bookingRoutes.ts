
import { Router } from 'express';

import { createSalonBooking } from '../controllers/salonAvailabilityController';
import {
  getCustomerBookings,
  getSalonOwnerBookings,
  getSalonOwnerBookingDetails,
  updateSalonOwnerBookingStatus,
} from '../controllers/salonBookingController';

import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

// All booking routes require authentication.
router.use(auth);

// Customer booking creation.
router.post(
  '/',
  authorizeRoles('Customer'),
  asyncHandler(createSalonBooking)
);

// Customer salon booking history.
router.get(
  '/',
  authorizeRoles('Customer'),
  asyncHandler(getCustomerBookings)
);

// Salon Owner booking management.
router.get(
  '/owner',
  authorizeRoles('Salon Owner'),
  asyncHandler(getSalonOwnerBookings)
);

router.get(
  '/owner/:booking_id',
  authorizeRoles('Salon Owner'),
  asyncHandler(getSalonOwnerBookingDetails)
);

router.patch(
  '/:booking_id/status',
  authorizeRoles('Salon Owner'),
  asyncHandler(updateSalonOwnerBookingStatus)
);

export default router;
