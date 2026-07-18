import express from 'express';
import { register, login, getCurrentUser, getUsers, deleteUser } from '../controllers/auth.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

router.post('/register', authenticate, authorize('admin'), register);
router.post('/login', login);
router.get('/me', authenticate, getCurrentUser);
router.get('/users', authenticate, authorize('admin'), getUsers);
router.delete('/users/:id', authenticate, authorize('admin'), deleteUser);

export default router;
