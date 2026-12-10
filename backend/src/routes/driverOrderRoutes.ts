import { Router } from 'express';

import {
  getDriverDeliveries,
  getDriverDeliveryDetails,
} from '../controllers/driverOrderController';

import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

router.use(auth);
router.use(authorizeRoles('Driver'));

router.get('/', asyncHandler(getDriverDeliveries));
router.get('/:order_id', asyncHandler(getDriverDeliveryDetails));

export default router;