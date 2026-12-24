import { Router } from 'express';
import { body } from 'express-validator';
import { subscribeNewsletter, getPublicSettings } from '../controllers/publicController.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/settings', getPublicSettings);
router.post(
  '/newsletter',
  [body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address.')],
  validate,
  subscribeNewsletter
);

export default router;
