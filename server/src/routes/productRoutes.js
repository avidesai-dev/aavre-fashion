import { Router } from 'express';
import { body } from 'express-validator';
import {
  getProducts,
  getProductFilters,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js';
import { authenticate, optionalAuth, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', optionalAuth, getProducts);
router.get('/filters', getProductFilters);
router.get('/:slug', optionalAuth, getProductBySlug);

router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('name').trim().notEmpty().withMessage('Product name is required.'),
    body('description').trim().notEmpty().withMessage('Description is required.'),
    body('gender').isIn(['men', 'women', 'unisex']).withMessage('Invalid gender.'),
    body('category').notEmpty().withMessage('Category is required.'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a valid positive number.'),
    body('sku').trim().notEmpty().withMessage('SKU is required.'),
    body('images').isArray({ min: 1 }).withMessage('At least one product image is required.'),
  ],
  validate,
  createProduct
);

router.put('/:id', authenticate, requireAdmin, updateProduct);
router.delete('/:id', authenticate, requireAdmin, deleteProduct);

export default router;
