import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Collection } from '../models/Collection.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProducts = asyncHandler(async (req, res) => {
  const {
    gender,
    category,
    collection,
    search,
    size,
    color,
    minPrice,
    maxPrice,
    inStock,
    featured,
    newArrival,
    bestseller,
    sort = 'newest',
    page = 1,
    limit = 16,
    includeInactive,
  } = req.query;

  const filter = {};
  const isAdmin = req.user && req.user.role === 'admin';
  if (!(isAdmin && includeInactive === 'true')) {
    filter.isActive = true;
  }

  if (gender && ['men', 'women', 'unisex'].includes(gender)) {
    filter.gender = gender === 'unisex' ? 'unisex' : { $in: [gender, 'unisex'] };
  }

  if (category) {
    const cat = await Category.findOne({ slug: category.toLowerCase() });
    if (cat) {
      filter.category = cat._id;
    } else if (/^[a-f\d]{24}$/i.test(category)) {
      filter.category = category;
    } else {
      return res.json({
        success: true,
        products: [],
        pagination: { page: 1, limit: Number(limit), total: 0, pages: 0 },
      });
    }
  }

  if (collection) {
    const col = await Collection.findOne({ slug: collection.toLowerCase() });
    if (col) {
      filter.collections = col._id;
    } else if (/^[a-f\d]{24}$/i.test(collection)) {
      filter.collections = collection;
    } else {
      return res.json({
        success: true,
        products: [],
        pagination: { page: 1, limit: Number(limit), total: 0, pages: 0 },
      });
    }
  }

  if (size) {
    const sizes = String(size)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (sizes.length) filter.sizes = { $in: sizes };
  }

  if (color) {
    const colors = String(color)
      .split(',')
      .map((c) => new RegExp(`^${c.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'))
      .filter(Boolean);
    if (colors.length) filter['colors.name'] = { $in: colors };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined && minPrice !== '') filter.price.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== '') filter.price.$lte = Number(maxPrice);
  }

  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
  }

  if (featured === 'true') filter.isFeatured = true;
  if (newArrival === 'true') filter.isNewArrival = true;
  if (bestseller === 'true') filter.isBestseller = true;

  if (search && String(search).trim()) {
    const safe = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(safe, 'i');
    filter.$or = [
      { name: regex },
      { subtitle: regex },
      { description: regex },
      { sku: regex },
      { tags: regex },
      { 'colors.name': regex },
    ];
  }

  let sortSpec = { createdAt: -1 };
  switch (sort) {
    case 'price_asc':
      sortSpec = { price: 1 };
      break;
    case 'price_desc':
      sortSpec = { price: -1 };
      break;
    case 'name_asc':
      sortSpec = { name: 1 };
      break;
    case 'featured':
      sortSpec = { isFeatured: -1, isBestseller: -1, createdAt: -1 };
      break;
    default:
      sortSpec = { createdAt: -1 };
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(60, Math.max(1, Number(limit) || 16));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug gender')
      .populate('collections', 'name slug')
      .sort(sortSpec)
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const getProductFilters = asyncHandler(async (req, res) => {
  const { gender } = req.query;
  const match = { isActive: true };
  if (gender && ['men', 'women'].includes(gender)) {
    match.gender = { $in: [gender, 'unisex'] };
  }

  const products = await Product.find(match).select('sizes colors price category').lean();
  const sizesSet = new Set();
  const colorsMap = new Map();
  let minPrice = Infinity;
  let maxPrice = 0;

  products.forEach((p) => {
    (p.sizes || []).forEach((s) => sizesSet.add(s));
    (p.colors || []).forEach((c) => {
      if (!colorsMap.has(c.name)) colorsMap.set(c.name, c.hex);
    });
    if (p.price < minPrice) minPrice = p.price;
    if (p.price > maxPrice) maxPrice = p.price;
  });

  const categories = await Category.find(
    gender && ['men', 'women'].includes(gender)
      ? { isActive: true, gender: { $in: [gender, 'unisex'] } }
      : { isActive: true }
  ).sort({ sortOrder: 1, name: 1 });

  res.json({
    success: true,
    filters: {
      sizes: Array.from(sizesSet),
      colors: Array.from(colorsMap.entries()).map(([name, hex]) => ({ name, hex })),
      priceRange: {
        min: minPrice === Infinity ? 0 : minPrice,
        max: maxPrice,
      },
      categories,
    },
  });
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const isObjectId = /^[a-f\d]{24}$/i.test(slug);
  const query = isObjectId ? { _id: slug } : { slug: slug.toLowerCase() };

  const product = await Product.findOne(query)
    .populate('category', 'name slug gender')
    .populate('collections', 'name slug tagline season');

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }
  if (!product.isActive && (!req.user || req.user.role !== 'admin')) {
    throw new ApiError(404, 'Product not found.');
  }

  const related = await Product.find({
    _id: { $ne: product._id },
    isActive: true,
    $or: [{ category: product.category?._id }, { gender: product.gender }],
  })
    .populate('category', 'name slug')
    .limit(4)
    .sort({ isFeatured: -1, createdAt: -1 });

  res.json({
    success: true,
    product,
    related,
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  if (!data.productId) {
    data.productId = `AVR-${Date.now().toString(36).toUpperCase()}`;
  }
  if (!data.slug && data.name) {
    data.slug = data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  const product = await Product.create(data);
  await product.populate('category', 'name slug gender');
  await product.populate('collections', 'name slug');

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    product,
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');

  const allowedFields = [
    'name',
    'slug',
    'subtitle',
    'description',
    'fabricDetails',
    'careInstructions',
    'fitNotes',
    'gender',
    'category',
    'collections',
    'price',
    'originalPrice',
    'images',
    'sizes',
    'colors',
    'variants',
    'sku',
    'stock',
    'isFeatured',
    'isNewArrival',
    'isBestseller',
    'isActive',
    'tags',
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      product[field] = req.body[field];
    }
  });

  await product.save();
  await product.populate('category', 'name slug gender');
  await product.populate('collections', 'name slug');

  res.json({
    success: true,
    message: 'Product updated successfully.',
    product,
  });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const { archive } = req.query;
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');

  if (archive === 'true') {
    product.isActive = false;
    await product.save();
    return res.json({
      success: true,
      message: 'Product archived successfully.',
      product,
    });
  }

  await product.deleteOne();
  res.json({
    success: true,
    message: 'Product permanently deleted.',
  });
});
