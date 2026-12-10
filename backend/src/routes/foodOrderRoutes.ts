
import { Router } from 'express';

import {
  createFoodOrder,
  getCustomerFoodOrders,
} from '../controllers/foodOrderController';

import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

router.use(auth);
router.use(authorizeRoles('Customer'));

router.get('/', asyncHandler(getCustomerFoodOrders));

router.post('/:shop_id', asyncHandler(createFoodOrder));

export default router;
