import crypto from 'crypto';
import { getDb, newId, nowIso, parseJson } from '../config/db.js';
import { serializeOrder, computeStockFromVariants } from '../db/serializers.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateOrderTotals } from '../utils/calcTotals.js';
import { env } from '../config/env.js';

function generateOrderNumber() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AVR-${year}-${suffix}`;
}

export const createOrder = asyncHandler(async (req, res) => {
  const {
    customer,
    shippingAddress,
    items,
    deliveryOption = 'standard',
    paymentMethod = 'demo_card',
    notes = '',
    idempotencyKey,
  } = req.body;

  const db = getDb();

  // Prevent duplicate order creation using idempotency key
  if (idempotencyKey) {
    const existing = await db.execute({
      sql: 'SELECT * FROM orders WHERE idempotency_key = ? LIMIT 1',
      args: [idempotencyKey],
    });
    if (existing.rows[0]) {
      return res.status(200).json({
        success: true,
        duplicate: true,
        message: 'Order already received.',
        order: serializeOrder(existing.rows[0]),
      });
    }
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Your shopping bag is empty.');
  }

  const verifiedItems = [];
  const stockUpdates = [];

  for (const rawItem of items) {
    const quantity = Math.floor(Number(rawItem.quantity));
    if (!quantity || quantity < 1 || quantity > 20) {
      throw new ApiError(400, 'Invalid item quantity.');
    }
    if (!rawItem.size || !rawItem.color) {
      throw new ApiError(400, 'Size and colour must be selected for every item.');
    }

    const prodRes = await db.execute({
      sql: 'SELECT * FROM products WHERE id = ? AND is_active = 1 LIMIT 1',
      args: [rawItem.productId],
    });
    const product = prodRes.rows[0];
    if (!product) {
      throw new ApiError(400, 'One or more products in your bag are no longer available.');
    }

    const variants = parseJson(product.variants_json, []);
    const images = parseJson(product.images_json, []);
    let variantIndex = -1;

    if (variants.length > 0) {
      variantIndex = variants.findIndex(
        (v) => v.size === rawItem.size && String(v.color).toLowerCase() === String(rawItem.color).toLowerCase()
      );
      if (variantIndex === -1 || Number(variants[variantIndex].stock) < quantity) {
        throw new ApiError(
          400,
          `Insufficient stock for ${product.name} (${rawItem.size} / ${rawItem.color}).`
        );
      }
    } else if (Number(product.stock) < quantity) {
      throw new ApiError(400, `Insufficient stock for ${product.name}.`);
    }

    verifiedItems.push({
      product: product.id,
      name: product.name,
      sku: product.sku,
      image: images[0]?.url || '',
      size: rawItem.size,
      color: rawItem.color,
      // Authoritative price from database ONLY
      price: Number(product.price),
      quantity,
    });

    stockUpdates.push({ product, variants, variantIndex, quantity });
  }

  const settingsRes = await db.execute({
    sql: "SELECT data_json FROM store_settings WHERE key = 'default' LIMIT 1",
    args: [],
  });
  const settings = settingsRes.rows[0] ? parseJson(settingsRes.rows[0].data_json, null) : null;
  const pricing = calculateOrderTotals(verifiedItems, deliveryOption, settings);

  const now = nowIso();
  const isCod = paymentMethod === 'cod';
  const orderId = newId();
  const orderNumber = generateOrderNumber();
  const statusHistory = [
    {
      status: 'confirmed',
      note: isCod
        ? 'Order placed with Cash on Delivery.'
        : 'Order confirmed in Demo Checkout mode (no real card/UPI charge processed).',
      updatedAt: now,
    },
  ];

  // Atomic batch write: decrement stock + insert order + clear user cart
  const batchStatements = [];
  for (const { product, variants, variantIndex, quantity } of stockUpdates) {
    if (variantIndex >= 0) {
      const nextVariants = variants.map((v, i) =>
        i === variantIndex ? { ...v, stock: Math.max(0, Number(v.stock) - quantity) } : v
      );
      const nextStock = computeStockFromVariants(nextVariants);
      batchStatements.push({
        sql: 'UPDATE products SET variants_json = ?, stock = ?, updated_at = ? WHERE id = ?',
        args: [JSON.stringify(nextVariants), nextStock, now, product.id],
      });
    } else {
      batchStatements.push({
        sql: 'UPDATE products SET stock = MAX(0, stock - ?), updated_at = ? WHERE id = ?',
        args: [quantity, now, product.id],
      });
    }
  }

  batchStatements.push({
    sql: `INSERT INTO orders (
      id, order_number, idempotency_key, user_id, customer_json, shipping_address_json,
      items_json, delivery_option, payment_method, payment_mode, payment_status, status,
      notes, pricing_json, status_history_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      orderId,
      orderNumber,
      idempotencyKey || null,
      req.user ? req.user._id : null,
      JSON.stringify(customer),
      JSON.stringify(shippingAddress),
      JSON.stringify(verifiedItems),
      deliveryOption,
      paymentMethod,
      env.paymentMode === 'demo' ? 'demo' : 'sandbox',
      isCod ? 'pending' : 'demo_authorized',
      'confirmed',
      notes,
      JSON.stringify(pricing),
      JSON.stringify(statusHistory),
      now,
      now,
    ],
  });

  if (req.user) {
    batchStatements.push({
      sql: 'DELETE FROM cart_items WHERE user_id = ?',
      args: [req.user._id],
    });
  }

  await db.batch(batchStatements, 'write');

  const created = await db.execute({ sql: 'SELECT * FROM orders WHERE id = ?', args: [orderId] });
  res.status(201).json({
    success: true,
    message: 'Order placed successfully.',
    order: serializeOrder(created.rows[0]),
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const result = await getDb().execute({
    sql: 'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    args: [req.user._id],
  });
  res.json({ success: true, orders: result.rows.map(serializeOrder) });
});

export const getOrderByNumber = asyncHandler(async (req, res) => {
  const { orderNumber } = req.params;
  const result = await getDb().execute({
    sql: 'SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?) LIMIT 1',
    args: [orderNumber],
  });
  const row = result.rows[0];
  if (!row) throw new ApiError(404, 'Order not found.');

  const order = serializeOrder(row);
  const isOwner = req.user && order.user && String(order.user) === String(req.user._id);
  const isAdmin = req.user && req.user.role === 'admin';
  const emailMatch =
    req.query.email &&
    String(req.query.email).toLowerCase() === String(order.customer?.email || '').toLowerCase();

  if (!isOwner && !isAdmin && !emailMatch) {
    throw new ApiError(403, 'You do not have permission to view this order.');
  }

  res.json({ success: true, order });
});
