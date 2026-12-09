import { Router } from 'express';

import {
  getEvents,
  createEvent,
} from '../controllers/eventController';

import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

// Public event browsing
router.get('/', asyncHandler(getEvents));

// Only Admin can create events
router.post(
  '/',
  auth,
  authorizeRoles('Admin'),
  asyncHandler(createEvent)
);

export default router;