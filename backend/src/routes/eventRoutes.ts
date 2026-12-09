
import { Router } from 'express';

import {
  getEvents,
  createEvent,
} from '../controllers/eventController';

import { auth } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

router.get('/', asyncHandler(getEvents));
router.post('/', auth, asyncHandler(createEvent));

export default router;
