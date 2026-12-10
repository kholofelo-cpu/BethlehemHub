
import { Router } from 'express';

import {
  getShoppingCart,
  addCartItem,
  updateCartItemQuantity,
  removeCartItem,
  clearShoppingCart,
} from '../controllers/shoppingCartController';

import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

// All shopping cart operations require an authenticated customer.
router.use(auth);
router.use(authorizeRoles('Customer'));

// Retrieve a customer's cart for a specific shop.
router.get(
  '/:shop_id',
  asyncHandler(getShoppingCart)
);

// Add a menu item to the cart.
router.post(
  '/:shop_id/items',
  asyncHandler(addCartItem)
);

// Update an item's quantity.
router.patch(
  '/:shop_id/items/:item_id',
  asyncHandler(updateCartItemQuantity)
);

// Remove an item.
router.delete(
  '/:shop_id/items/:item_id',
  asyncHandler(removeCartItem)
);

// Clear all items in a shop's cart.
router.delete(
  '/:shop_id/items',
  asyncHandler(clearShoppingCart)
);

export default router;
