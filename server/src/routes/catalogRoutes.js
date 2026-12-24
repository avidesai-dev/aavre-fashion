import { Router } from 'express';
import { body } from 'express-validator';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getCollections,
  getCollectionBySlug,
  createCollection,
  updateCollection,
  deleteCollection,
} from '../controllers/catalogController.js';
import { authenticate, optionalAuth, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/categories', getCategories);
router.post(
  '/categories',
  authenticate,
  requireAdmin,
  [body('name').trim().notEmpty(), body('slug').trim().notEmpty(), body('gender').isIn(['men', 'women', 'unisex'])],
  validate,
  createCategory
);
router.put('/categories/:id', authenticate, requireAdmin, updateCategory);
router.delete('/categories/:id', authenticate, requireAdmin, deleteCategory);

router.get('/collections', optionalAuth, getCollections);
router.get('/collections/:slug', optionalAuth, getCollectionBySlug);
router.post(
  '/collections',
  authenticate,
  requireAdmin,
  [body('name').trim().notEmpty().withMessage('Collection name is required.')],
  validate,
  createCollection
);
router.put('/collections/:id', authenticate, requireAdmin, updateCollection);
router.delete('/collections/:id', authenticate, requireAdmin, deleteCollection);

export default router;
