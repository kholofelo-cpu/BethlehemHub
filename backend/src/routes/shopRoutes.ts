
import { Router } from 'express';

import {
  getPublicShops,
  getShopDetails,
  getManagedShops,
  createShop,
  updateShop,
  updateShopStatus,
  getManagedMenuItems,
  createMenuItem,
  updateMenuItem,
  updateMenuItemAvailability,
  getManagedServices,
  createService,
  updateService,
  updateServiceAvailability,
} from '../controllers/shopController';

import {
  getSalonWorkingHours,
  updateSalonWorkingHours,
  getSalonAvailability,
} from '../controllers/salonAvailabilityController';

import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

// Public browsing: active shops only.
router.get('/public', asyncHandler(getPublicShops));

// Admins and shop owners can view managed shops.
router.get(
  '/',
  auth,
  authorizeRoles('Admin', 'Food Owner', 'Salon Owner'),
  asyncHandler(getManagedShops)
);

// Only Food Owners and Salon Owners can register shops.
router.post(
  '/',
  auth,
  authorizeRoles('Food Owner', 'Salon Owner'),
  asyncHandler(createShop)
);

// Public details: active shops and available menu items or services.
router.get('/:shop_id', asyncHandler(getShopDetails));

// Owners can update their own shops.
router.put(
  '/:shop_id',
  auth,
  authorizeRoles('Food Owner', 'Salon Owner'),
  asyncHandler(updateShop)
);

// Only Admins can activate or deactivate shops.
router.patch(
  '/:shop_id/status',
  auth,
  authorizeRoles('Admin'),
  asyncHandler(updateShopStatus)
);

// Food Owner menu management.
router.get(
  '/:shop_id/menu-items',
  auth,
  authorizeRoles('Food Owner'),
  asyncHandler(getManagedMenuItems)
);

router.post(
  '/:shop_id/menu-items',
  auth,
  authorizeRoles('Food Owner'),
  asyncHandler(createMenuItem)
);

router.put(
  '/:shop_id/menu-items/:item_id',
  auth,
  authorizeRoles('Food Owner'),
  asyncHandler(updateMenuItem)
);

router.patch(
  '/:shop_id/menu-items/:item_id/availability',
  auth,
  authorizeRoles('Food Owner'),
  asyncHandler(updateMenuItemAvailability)
);

// Salon Owner service management.
router.get(
  '/:shop_id/services',
  auth,
  authorizeRoles('Salon Owner'),
  asyncHandler(getManagedServices)
);

router.post(
  '/:shop_id/services',
  auth,
  authorizeRoles('Salon Owner'),
  asyncHandler(createService)
);

router.put(
  '/:shop_id/services/:service_id',
  auth,
  authorizeRoles('Salon Owner'),
  asyncHandler(updateService)
);

router.patch(
  '/:shop_id/services/:service_id/availability',
  auth,
  authorizeRoles('Salon Owner'),
  asyncHandler(updateServiceAvailability)
);

// Salon Owner working-hours management.
router.get(
  '/:shop_id/working-hours',
  auth,
  authorizeRoles('Salon Owner'),
  asyncHandler(getSalonWorkingHours)
);

router.put(
  '/:shop_id/working-hours',
  auth,
  authorizeRoles('Salon Owner'),
  asyncHandler(updateSalonWorkingHours)
);

// Public customer availability lookup.
router.get(
  '/:shop_id/availability',
  asyncHandler(getSalonAvailability)
);

export default router;
