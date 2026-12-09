
import { Router } from 'express';

import {
  getProperties,
  createProperty,
} from '../controllers/propertyController';

import { auth } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

router.get('/', asyncHandler(getProperties));
router.post('/', auth, asyncHandler(createProperty));

export default router;
