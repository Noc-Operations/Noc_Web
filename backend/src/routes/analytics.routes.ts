import express from 'express';
import { getAnalytics, getAnalyticsReport } from '../controllers/analytics.controller';
import { authenticate } from '../middleware/auth';

const router = express.Router();

router.get('/', authenticate, getAnalytics);
router.get('/report', authenticate, getAnalyticsReport);

export default router;
