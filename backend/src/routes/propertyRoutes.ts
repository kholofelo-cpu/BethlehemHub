import { Router } from 'express';

import {
  getProperties,
  createProperty,
} from '../controllers/propertyController';

import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

// Public property browsing
router.get('/', asyncHandler(getProperties));

// Only Admin can create properties
router.post(
  '/',
  auth,
  authorizeRoles('Admin'),
  asyncHandler(createProperty)
);

export default router;