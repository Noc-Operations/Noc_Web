import express from 'express';
import {
  getSites,
  getSiteById,
  createSite,
  updateSite,
  deleteSite,
  getSiteStats,
  bulkDeleteSites,
  deleteAllSites,
} from '../controllers/site.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

router.get('/', authenticate, getSites);
router.get('/stats', authenticate, getSiteStats);
router.get('/:id', authenticate, getSiteById);
router.post('/', authenticate, authorize('admin', 'manager'), createSite);
router.put('/:id', authenticate, authorize('admin', 'manager'), updateSite);
router.delete('/bulk-delete', authenticate, authorize('admin'), bulkDeleteSites);
router.delete('/delete-all', authenticate, authorize('admin'), deleteAllSites);
router.delete('/:id', authenticate, authorize('admin'), deleteSite);

export default router;
