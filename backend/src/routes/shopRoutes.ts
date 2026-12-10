
import { Router } from 'express';

import {
  getPublicShops,
  getShopDetails,
  getManagedShops,
  createShop,
  updateShop,
  updateShopStatus,
} from '../controllers/shopController';

import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

// Public browsing: active shops only.
router.get('/public', asyncHandler(getPublicShops));

// Public details: active shop information, menu items or services.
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

export default router;
