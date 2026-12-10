import express from 'express';
import { createOrder, getOrderByNumber, getUserOrders } from '../controllers/orderController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

const router = express.Router();

router.use(requireAuth);
router.post('/', createOrder);
router.get('/', getUserOrders);
router.get('/:orderNumber', getOrderByNumber);

export default router;
