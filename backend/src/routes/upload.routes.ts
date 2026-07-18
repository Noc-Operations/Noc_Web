import express from 'express';
import { uploadFailures, uploadSites, validateHeaders } from '../controllers/upload.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

router.post('/validate-headers', authenticate, authorize('admin', 'manager'), validateHeaders);
router.post('/failures', authenticate, authorize('admin', 'manager'), uploadFailures);
router.post('/sites', authenticate, authorize('admin', 'manager'), uploadSites);

export default router;


