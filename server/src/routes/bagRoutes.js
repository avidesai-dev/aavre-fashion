import { Router } from 'express';
import { body } from 'express-validator';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  syncCart,
  getWishlist,
  toggleWishlist,
} from '../controllers/bagController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/cart', authenticate, getCart);
router.post(
  '/cart',
  authenticate,
  [
    body('productId').trim().notEmpty().withMessage('Valid product ID is required.'),
    body('size').trim().notEmpty().withMessage('Size is required.'),
    body('color').trim().notEmpty().withMessage('Colour is required.'),
    body('quantity').optional().isInt({ min: 1, max: 20 }),
  ],
  validate,
  addToCart
);
router.post('/cart/sync', authenticate, syncCart);
router.put(
  '/cart/:itemId',
  authenticate,
  [body('quantity').isInt({ min: 1, max: 20 }).withMessage('Quantity must be between 1 and 20.')],
  validate,
  updateCartItem
);
router.delete('/cart/:itemId', authenticate, removeCartItem);
router.delete('/cart', authenticate, clearCart);

router.get('/wishlist', authenticate, getWishlist);
router.post('/wishlist/:productId', authenticate, toggleWishlist);

export default router;
