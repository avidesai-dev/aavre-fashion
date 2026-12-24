import { Router } from 'express';
import multer from 'multer';
import { body } from 'express-validator';
import {
  getDashboardOverview,
  getAllOrders,
  updateOrderStatus,
  getInventory,
  updateInventory,
  getCustomers,
  getCustomerDetail,
  getNewsletterSubscribers,
  updateSettings,
  uploadImage,
} from '../controllers/adminController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|avif)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPEG, PNG, WebP, or AVIF images are allowed.'));
  },
});

router.use(authenticate, requireAdmin);

router.get('/overview', getDashboardOverview);
router.get('/orders', getAllOrders);
router.patch(
  '/orders/:id/status',
  [
    body('status')
      .optional()
      .isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
    body('paymentStatus')
      .optional()
      .isIn(['pending', 'demo_authorized', 'paid', 'failed', 'refunded']),
  ],
  validate,
  updateOrderStatus
);

router.get('/inventory', getInventory);
router.patch('/inventory/:id', updateInventory);

router.get('/customers', getCustomers);
router.get('/customers/:id', getCustomerDetail);

router.get('/newsletter', getNewsletterSubscribers);
router.put('/settings', updateSettings);
router.post('/upload', upload.single('image'), uploadImage);

export default router;
