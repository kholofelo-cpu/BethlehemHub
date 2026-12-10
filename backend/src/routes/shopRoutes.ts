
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
} from '../controllers/shopController';

import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

// Public browsing: active shops only.
router.get('/public', asyncHandler(getPublicShops));

// Public details: active shop information and available menu items or services.
router.get('/:shop_id', asyncHandler(getShopDetails));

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

// Food Owners can view all menu items, including unavailable items.
router.get(
  '/:shop_id/menu-items',
  auth,
  authorizeRoles('Food Owner'),
  asyncHandler(getManagedMenuItems)
);

// Food Owners can add menu items to their own food shops.
router.post(
  '/:shop_id/menu-items',
  auth,
  authorizeRoles('Food Owner'),
  asyncHandler(createMenuItem)
);

// Food Owners can update menu item details.
router.put(
  '/:shop_id/menu-items/:item_id',
  auth,
  authorizeRoles('Food Owner'),
  asyncHandler(updateMenuItem)
);

// Food Owners can change menu item availability.
router.patch(
  '/:shop_id/menu-items/:item_id/availability',
  auth,
  authorizeRoles('Food Owner'),
  asyncHandler(updateMenuItemAvailability)
);

export default router;
