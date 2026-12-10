import express from 'express';
import { getProductById, listProducts } from '../controllers/productController.ts';

const router = express.Router();

router.get('/', listProducts);
router.get('/:id', getProductById);

export default router;
