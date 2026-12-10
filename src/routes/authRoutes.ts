import express from 'express';
import { getCurrentUser, login, logout, register } from '../controllers/authController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', requireAuth, getCurrentUser);

export default router;
