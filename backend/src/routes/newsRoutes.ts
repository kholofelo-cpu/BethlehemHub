
import { Router } from 'express';

import {
  getNews,
  createNews,
} from '../controllers/newsController';

import { auth } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

router.get('/', asyncHandler(getNews));
router.post('/', auth, asyncHandler(createNews));

export default router;
