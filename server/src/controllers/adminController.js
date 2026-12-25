import { getDb, nowIso, parseJson } from '../config/db.js';
import {
  serializeOrder,
  serializeNewsletter,
  serializeUser,
  hydrateProducts,
  computeStockFromVariants,
} from '../db/serializers.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';

export const getDashboardOverview = asyncHandler(async (_req, res) => {
  const db = getDb();
  const [
    totalOrdersRes,
    totalProductsRes,
    pendingOrdersRes,
    totalCustomersRes,
    lowStockRes,
    recentOrdersRes,
    allActiveOrdersRes,
    statusCountsRes,
  ] = await Promise.all([
    db.execute('SELECT COUNT(*) AS count FROM orders'),
    db.execute('SELECT COUNT(*) AS count FROM products WHERE is_active = 1'),
    db.execute("SELECT COUNT(*) AS count FROM orders WHERE status IN ('pending','confirmed','processing')"),
    db.execute("SELECT COUNT(*) AS count FROM users WHERE role = 'customer'"),
    db.execute(
      'SELECT id, name, sku, stock, images_json, price FROM products WHERE is_active = 1 AND stock <= 8 ORDER BY stock ASC LIMIT 8'
    ),
    db.execute('SELECT * FROM orders ORDER BY created_at DESC LIMIT 8'),
    db.execute("SELECT pricing_json FROM orders WHERE status != 'cancelled'"),
    db.execute('SELECT status, COUNT(*) AS count FROM orders GROUP BY status'),
  ]);

  const revenue = allActiveOrdersRes.rows.reduce(
    (sum, r) => sum + (Number(parseJson(r.pricing_json, {}).total) || 0),
    0
  );

  const statusBreakdown = statusCountsRes.rows.reduce((acc, r) => {
    acc[r.status] = Number(r.count);
    return acc;
  }, {});

  const lowStockProducts = lowStockRes.rows.map((r) => ({
    _id: r.id,
    name: r.name,
    sku: r.sku,
    stock: Number(r.stock),
    price: Number(r.price),
    images: parseJson(r.images_json, []),
  }));

  res.json({
    success: true,
    overview: {
      totalOrders: Number(totalOrdersRes.rows[0].count),
      totalProducts: Number(totalProductsRes.rows[0].count),
      pendingOrders: Number(pendingOrdersRes.rows[0].count),
      totalCustomers: Number(totalCustomersRes.rows[0].count),
      revenue,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
      recentOrders: recentOrdersRes.rows.map(serializeOrder),
      statusBreakdown,
    },
  });
});

export const getAllOrders = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 25 } = req.query;
  const db = getDb();
  const where = [];
  const args = [];

  if (status && status !== 'all') {
    where.push('status = ?');
    args.push(status);
  }
  if (search && String(search).trim()) {
    const pattern = `%${String(search).trim().toLowerCase()}%`;
    where.push('(LOWER(order_number) LIKE ? OR LOWER(customer_json) LIKE ?)');
    args.push(pattern, pattern);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const allRes = await db.execute({
    sql: `SELECT * FROM orders ${whereSql} ORDER BY created_at DESC`,
    args,
  });

  const total = allRes.rows.length;
  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));
  const sliced = allRes.rows.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  res.json({
    success: true,
    orders: sliced.map(serializeOrder),
    pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
  });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, paymentStatus, note } = req.body;
  const db = getDb();
  const resOrder = await db.execute({
    sql: 'SELECT * FROM orders WHERE id = ? LIMIT 1',
    args: [req.params.id],
  });
  const row = resOrder.rows[0];
  if (!row) throw new ApiError(404, 'Order not found.');

  const history = parseJson(row.status_history_json, []);
  const nextStatus = status || row.status;
  const nextPayment = paymentStatus || row.payment_status;
  if (status) {
    history.push({
      status,
      note: note || `Order status updated to ${status} by admin.`,
      updatedAt: nowIso(),
    });
  }

  await db.execute({
    sql: 'UPDATE orders SET status = ?, payment_status = ?, status_history_json = ?, updated_at = ? WHERE id = ?',
    args: [nextStatus, nextPayment, JSON.stringify(history), nowIso(), req.params.id],
  });

  const updated = await db.execute({ sql: 'SELECT * FROM orders WHERE id = ?', args: [req.params.id] });
  res.json({
    success: true,
    message: 'Order updated successfully.',
    order: serializeOrder(updated.rows[0]),
  });
});

export const getInventory = asyncHandler(async (req, res) => {
  const { filter: invFilter } = req.query;
  const db = getDb();
  let where = '';
  if (invFilter === 'low') where = 'WHERE stock > 0 AND stock <= 8';
  if (invFilter === 'out') where = 'WHERE stock = 0';

  const resProd = await db.execute(`SELECT * FROM products ${where} ORDER BY stock ASC, name ASC`);
  const products = await hydrateProducts(db, resProd.rows);
  res.json({ success: true, products });
});

export const updateInventory = asyncHandler(async (req, res) => {
  const { variants, stock } = req.body;
  const db = getDb();
  const resProd = await db.execute({
    sql: 'SELECT * FROM products WHERE id = ? LIMIT 1',
    args: [req.params.id],
  });
  const row = resProd.rows[0];
  if (!row) throw new ApiError(404, 'Product not found.');

  const nextVariants = Array.isArray(variants) ? variants : parseJson(row.variants_json, []);
  const nextStock = Array.isArray(variants)
    ? computeStockFromVariants(nextVariants)
    : stock !== undefined
    ? Math.max(0, Number(stock))
    : row.stock;

  await db.execute({
    sql: 'UPDATE products SET variants_json = ?, stock = ?, updated_at = ? WHERE id = ?',
    args: [JSON.stringify(nextVariants), nextStock, nowIso(), req.params.id],
  });

  const updated = await db.execute({ sql: 'SELECT * FROM products WHERE id = ?', args: [req.params.id] });
  const [product] = await hydrateProducts(db, updated.rows);
  res.json({ success: true, message: 'Inventory updated.', product });
});

export const getCustomers = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const db = getDb();
  const where = ["role = 'customer'"];
  const args = [];
  if (search && String(search).trim()) {
    const pattern = `%${String(search).trim().toLowerCase()}%`;
    where.push('(LOWER(name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(phone) LIKE ?)');
    args.push(pattern, pattern, pattern);
  }

  const usersRes = await db.execute({
    sql: `SELECT * FROM users WHERE ${where.join(' AND ')} ORDER BY created_at DESC`,
    args,
  });

  const ordersRes = await db.execute(
    "SELECT user_id, pricing_json, status FROM orders WHERE user_id IS NOT NULL"
  );
  const ordersByUser = new Map();
  for (const o of ordersRes.rows) {
    if (!ordersByUser.has(o.user_id)) ordersByUser.set(o.user_id, []);
    ordersByUser.get(o.user_id).push(o);
  }

  const customers = usersRes.rows.map((u) => {
    const userOrders = ordersByUser.get(u.id) || [];
    const totalSpent = userOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + (Number(parseJson(o.pricing_json, {}).total) || 0), 0);
    const safe = serializeUser(u);
    return {
      _id: safe._id,
      name: safe.name,
      email: safe.email,
      phone: safe.phone,
      isActive: safe.isActive,
      createdAt: safe.createdAt,
      orderCount: userOrders.length,
      totalSpent,
    };
  });

  res.json({ success: true, customers });
});

export const getCustomerDetail = asyncHandler(async (req, res) => {
  const db = getDb();
  const userRes = await db.execute({
    sql: 'SELECT * FROM users WHERE id = ? LIMIT 1',
    args: [req.params.id],
  });
  const row = userRes.rows[0];
  if (!row) throw new ApiError(404, 'Customer not found.');

  const ordersRes = await db.execute({
    sql: 'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    args: [row.id],
  });
  const safe = serializeUser(row);
  res.json({
    success: true,
    customer: {
      _id: safe._id,
      name: safe.name,
      email: safe.email,
      phone: safe.phone,
      addresses: safe.addresses,
      createdAt: safe.createdAt,
    },
    orders: ordersRes.rows.map(serializeOrder),
  });
});

export const getNewsletterSubscribers = asyncHandler(async (_req, res) => {
  const result = await getDb().execute('SELECT * FROM newsletters ORDER BY created_at DESC');
  res.json({ success: true, subscribers: result.rows.map(serializeNewsletter) });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const db = getDb();
  const existingRes = await db.execute({
    sql: "SELECT data_json FROM store_settings WHERE key = 'default' LIMIT 1",
    args: [],
  });
  const current = existingRes.rows[0] ? parseJson(existingRes.rows[0].data_json, {}) : {};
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

  const next = { ...current };
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      if (typeof req.body[key] === 'object' && !Array.isArray(req.body[key])) {
        next[key] = { ...(current[key] || {}), ...req.body[key] };
      } else {
        next[key] = req.body[key];
      }
    }
  }

  await db.execute({
    sql: `INSERT INTO store_settings (key, data_json, updated_at) VALUES ('default', ?, ?)
          ON CONFLICT(key) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at`,
    args: [JSON.stringify(next), nowIso()],
  });

  res.json({ success: true, message: 'Settings saved successfully.', settings: next });
});

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please provide an image file.');
  }
  if (!isCloudinaryConfigured) {
    throw new ApiError(
      503,
      'Cloudinary credentials are not configured in server/.env. Uploaded images are never stored inside SQLite. Paste an image URL directly or configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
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
