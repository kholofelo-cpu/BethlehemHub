import { Router } from 'express';

import {
  getNews,
  createNews,
} from '../controllers/newsController';

import { auth } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

// Public news browsing
router.get('/', asyncHandler(getNews));

// Only Admin can create news
router.post(
  '/',
  auth,
  authorizeRoles('Admin'),
  asyncHandler(createNews)
);

export default router;