
import { Router } from 'express';

import {
  getFoodOwnerOrders,
  getFoodOwnerOrderDetails,
  updateFoodOwnerOrderStatus,
} from '../controllers/foodOwnerOrderController';

import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

router.use(auth);
router.use(authorizeRoles('Food Owner'));

router.get('/', asyncHandler(getFoodOwnerOrders));

router.patch(
  '/:order_id/status',
  asyncHandler(updateFoodOwnerOrderStatus)
);

router.get('/:order_id', asyncHandler(getFoodOwnerOrderDetails));

export default router;
