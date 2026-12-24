import { Category } from '../models/Category.js';
import { Collection } from '../models/Collection.js';
import { Product } from '../models/Product.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getCategories = asyncHandler(async (req, res) => {
  const { gender } = req.query;
  const filter = { isActive: true };
  if (gender && ['men', 'women'].includes(gender)) {
    filter.gender = { $in: [gender, 'unisex'] };
  }
  const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 });
  res.json({ success: true, categories });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create(req.body);
  res.status(201).json({ success: true, category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!category) throw new ApiError(404, 'Category not found.');
  res.json({ success: true, category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found.');
  res.json({ success: true, message: 'Category deleted.' });
});

export const getCollections = asyncHandler(async (req, res) => {
  const { featured, includeInactive } = req.query;
  const filter = {};
  const isAdmin = req.user && req.user.role === 'admin';
  if (!(isAdmin && includeInactive === 'true')) filter.isActive = true;
  if (featured === 'true') filter.isFeatured = true;

  const collections = await Collection.find(filter).sort({ sortOrder: 1, createdAt: -1 }).lean();

  const withCounts = await Promise.all(
    collections.map(async (col) => ({
      ...col,
      productCount: await Product.countDocuments({ collections: col._id, isActive: true }),
    }))
  );

  res.json({ success: true, collections: withCounts });
});

export const getCollectionBySlug = asyncHandler(async (req, res) => {
  const collection = await Collection.findOne({ slug: req.params.slug.toLowerCase() });
  if (!collection || (!collection.isActive && req.user?.role !== 'admin')) {
    throw new ApiError(404, 'Collection not found.');
  }

  const products = await Product.find({ collections: collection._id, isActive: true })
    .populate('category', 'name slug')
    .sort({ isFeatured: -1, createdAt: -1 });

  res.json({ success: true, collection, products });
});

export const createCollection = asyncHandler(async (req, res) => {
  const { productIds = [], ...data } = req.body;
  if (!data.slug && data.name) {
    data.slug = data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  const collection = await Collection.create(data);
  if (productIds.length > 0) {
    await Product.updateMany(
      { _id: { $in: productIds } },
      { $addToSet: { collections: collection._id } }
    );
  }
  res.status(201).json({ success: true, message: 'Collection created.', collection });
});

export const updateCollection = asyncHandler(async (req, res) => {
  const { productIds, ...data } = req.body;
  const collection = await Collection.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true,
  });
  if (!collection) throw new ApiError(404, 'Collection not found.');

  if (Array.isArray(productIds)) {
    await Product.updateMany(
      { collections: collection._id },
      { $pull: { collections: collection._id } }
    );
    if (productIds.length > 0) {
      await Product.updateMany(
        { _id: { $in: productIds } },
        { $addToSet: { collections: collection._id } }
      );
    }
  }

  res.json({ success: true, message: 'Collection updated.', collection });
});

export const deleteCollection = asyncHandler(async (req, res) => {
  const collection = await Collection.findByIdAndDelete(req.params.id);
  if (!collection) throw new ApiError(404, 'Collection not found.');
  await Product.updateMany(
    { collections: collection._id },
    { $pull: { collections: collection._id } }
  );
  res.json({ success: true, message: 'Collection deleted.' });
});
