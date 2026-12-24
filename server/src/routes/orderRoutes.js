import { Router } from 'express';
import { body } from 'express-validator';
import { createOrder, getMyOrders, getOrderByNumber } from '../controllers/orderController.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { orderLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post(
  '/',
  orderLimiter,
  optionalAuth,
  [
    body('customer.fullName').trim().isLength({ min: 2 }).withMessage('Full name is required.'),
    body('customer.email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('customer.phone').trim().isLength({ min: 7, max: 20 }).withMessage('Valid phone number is required.'),
    body('shippingAddress.line1').trim().notEmpty().withMessage('Street address is required.'),
    body('shippingAddress.city').trim().notEmpty().withMessage('City is required.'),
    body('shippingAddress.state').trim().notEmpty().withMessage('State is required.'),
    body('shippingAddress.postalCode').trim().isLength({ min: 4, max: 12 }).withMessage('Valid postal code is required.'),
    body('items').isArray({ min: 1 }).withMessage('Order must include at least one item.'),
    body('deliveryOption').optional().isIn(['standard', 'express']),
    body('paymentMethod').optional().isIn(['demo_card', 'demo_upi', 'cod']),
  ],
  validate,
  createOrder
);

router.get('/mine', authenticate, getMyOrders);
router.get('/:orderNumber', optionalAuth, getOrderByNumber);

export default router;
