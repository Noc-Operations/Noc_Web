import express from 'express';
import {
  getFailures,
  getFailureById,
  createFailure,
  updateFailure,
  deleteFailure,
  getFailureStats,
  getFailureInsights,
  bulkDeleteFailures,
  deleteAllFailures,
} from '../controllers/failure.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

// Static paths must be registered before /:id
router.get('/', authenticate, getFailures);
router.get('/stats', authenticate, getFailureStats);
router.get('/insights', authenticate, getFailureInsights);
router.post('/bulk-delete', authenticate, authorize('admin', 'manager'), bulkDeleteFailures);
router.delete('/bulk-delete', authenticate, authorize('admin', 'manager'), bulkDeleteFailures);
router.delete('/delete-all', authenticate, authorize('admin', 'manager'), deleteAllFailures);
router.post('/', authenticate, authorize('admin', 'manager'), createFailure);
router.get('/:id', authenticate, getFailureById);
router.put('/:id', authenticate, authorize('admin', 'manager'), updateFailure);
router.delete('/:id', authenticate, authorize('admin', 'manager'), deleteFailure);

export default router;
