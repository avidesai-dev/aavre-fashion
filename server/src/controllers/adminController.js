import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { Newsletter } from '../models/Newsletter.js';
import { StoreSettings } from '../models/StoreSettings.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';

export const getDashboardOverview = asyncHandler(async (_req, res) => {
  const [totalOrders, totalProducts, pendingOrders, totalCustomers, lowStockProducts, recentOrders, revenueAgg] =
    await Promise.all([
      Order.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Order.countDocuments({ status: { $in: ['pending', 'confirmed', 'processing'] } }),
      User.countDocuments({ role: 'customer' }),
      Product.find({ isActive: true, stock: { $lte: 8 } })
        .select('name sku stock images price')
        .sort({ stock: 1 })
        .limit(8),
      Order.find()
        .select('orderNumber customer pricing status paymentStatus createdAt items')
        .sort({ createdAt: -1 })
        .limit(8),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, totalRevenue: { $sum: '$pricing.total' }, count: { $sum: 1 } } },
      ]),
    ]);

  const revenue = revenueAgg[0]?.totalRevenue || 0;

  // Orders by status breakdown
  const statusCountsRaw = await Order.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const statusBreakdown = statusCountsRaw.reduce((acc, row) => {
    acc[row._id] = row.count;
    return acc;
  }, {});

  res.json({
    success: true,
    overview: {
      totalOrders,
      totalProducts,
      pendingOrders,
      totalCustomers,
      revenue,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
      recentOrders,
      statusBreakdown,
    },
  });
});

export const getAllOrders = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 25 } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { orderNumber: regex },
      { 'customer.fullName': regex },
      { 'customer.email': regex },
      { 'customer.phone': regex },
    ];
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    orders,
    pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
  });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, paymentStatus, note } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  if (status) {
    order.status = status;
    order.statusHistory.push({
      status,
      note: note || `Order status updated to ${status} by admin.`,
    });
  }
  if (paymentStatus) {
    order.paymentStatus = paymentStatus;
  }

  await order.save();
  res.json({ success: true, message: 'Order updated successfully.', order });
});

export const getInventory = asyncHandler(async (req, res) => {
  const { filter: invFilter } = req.query;
  const query = {};
  if (invFilter === 'low') query.stock = { $gt: 0, $lte: 8 };
  if (invFilter === 'out') query.stock = 0;

  const products = await Product.find(query)
    .populate('category', 'name slug')
    .select('name sku stock variants price isActive images gender category')
    .sort({ stock: 1, name: 1 });

  res.json({ success: true, products });
});

export const updateInventory = asyncHandler(async (req, res) => {
  const { variants, stock } = req.body;
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');

  if (Array.isArray(variants)) {
    product.variants = variants;
    product.markModified('variants');
  } else if (stock !== undefined) {
    product.stock = Math.max(0, Number(stock));
  }

  await product.save();
  res.json({ success: true, message: 'Inventory updated.', product });
});

export const getCustomers = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = { role: 'customer' };
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).lean();
  const customers = await Promise.all(
    users.map(async (u) => {
      const orders = await Order.find({ user: u._id }).select('pricing status createdAt').lean();
      const totalSpent = orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + (o.pricing?.total || 0), 0);
      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        isActive: u.isActive,
        createdAt: u.createdAt,
        orderCount: orders.length,
        totalSpent,
      };
    })
  );

  res.json({ success: true, customers });
});

export const getCustomerDetail = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).lean();
  if (!user) throw new ApiError(404, 'Customer not found.');
  const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 });
  res.json({
    success: true,
    customer: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      addresses: user.addresses,
      createdAt: user.createdAt,
    },
    orders,
  });
});

export const getNewsletterSubscribers = asyncHandler(async (_req, res) => {
  const subscribers = await Newsletter.find().sort({ createdAt: -1 });
  res.json({ success: true, subscribers });
});

export const updateSettings = asyncHandler(async (req, res) => {
  let settings = await StoreSettings.findOne({ key: 'default' });
  if (!settings) {
    settings = new StoreSettings({ key: 'default' });
  }

  const allowed = [
    'storeName',
    'tagline',
    'announcementBar',
    'contact',
    'shipping',
    'tax',
    'homepage',
    'aboutBlurb',
  ];

  allowed.forEach((key) => {
    if (req.body[key] !== undefined) {
      if (typeof req.body[key] === 'object' && !Array.isArray(req.body[key])) {
        settings[key] = { ...settings[key]?.toObject?.(), ...settings[key], ...req.body[key] };
      } else {
        settings[key] = req.body[key];
      }
    }
  });

  await settings.save();
  res.json({ success: true, message: 'Settings saved successfully.', settings });
});

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please provide an image file.');
  }
  if (!isCloudinaryConfigured) {
    throw new ApiError(
      503,
      'Cloudinary credentials are not configured in server/.env. You can paste an image URL directly or add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
  }

  const base64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
  const result = await cloudinary.uploader.upload(base64, {
    folder: 'aavre-products',
    resource_type: 'image',
  });

  res.status(201).json({
    success: true,
    url: result.secure_url,
    publicId: result.public_id,
  });
});
