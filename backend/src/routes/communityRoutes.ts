
import { Router } from 'express';

import {
  getChurches,
  getSchools,
  getAds,
} from '../controllers/communityController';

import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

router.get('/churches', asyncHandler(getChurches));
router.get('/schools', asyncHandler(getSchools));
router.get('/ads', asyncHandler(getAds));

export default router;
