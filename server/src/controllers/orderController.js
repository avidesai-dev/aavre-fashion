import crypto from 'crypto';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Cart } from '../models/Cart.js';
import { StoreSettings } from '../models/StoreSettings.js';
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

  // Prevent duplicate order creation using idempotency key
  if (idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey });
    if (existing) {
      return res.status(200).json({
        success: true,
        duplicate: true,
        message: 'Order already received.',
        order: existing,
      });
    }
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Your shopping bag is empty.');
  }

  // Re-fetch authoritative product data & validate stock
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

    const product = await Product.findById(rawItem.productId);
    if (!product || !product.isActive) {
      throw new ApiError(400, 'One or more products in your bag are no longer available.');
    }

    let variantIndex = -1;
    if (product.variants && product.variants.length > 0) {
      variantIndex = product.variants.findIndex(
        (v) => v.size === rawItem.size && v.color.toLowerCase() === String(rawItem.color).toLowerCase()
      );
      if (variantIndex === -1 || product.variants[variantIndex].stock < quantity) {
        throw new ApiError(
          400,
          `Insufficient stock for ${product.name} (${rawItem.size} / ${rawItem.color}).`
        );
      }
    } else if (product.stock < quantity) {
      throw new ApiError(400, `Insufficient stock for ${product.name}.`);
    }

    verifiedItems.push({
      product: product._id,
      name: product.name,
      sku: product.sku,
      image: product.images?.[0]?.url || '',
      size: rawItem.size,
      color: rawItem.color,
      // Authoritative price from database ONLY
      price: product.price,
      quantity,
    });

    stockUpdates.push({ product, variantIndex, quantity });
  }

  const settings = await StoreSettings.findOne({ key: 'default' }).lean();
  const pricing = calculateOrderTotals(verifiedItems, deliveryOption, settings);

  // Atomically decrement stock
  for (const { product, variantIndex, quantity } of stockUpdates) {
    if (variantIndex >= 0) {
      product.variants[variantIndex].stock -= quantity;
      product.markModified('variants');
    } else {
      product.stock = Math.max(0, product.stock - quantity);
    }
    await product.save();
  }

  const isCod = paymentMethod === 'cod';
  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    idempotencyKey: idempotencyKey || undefined,
    user: req.user ? req.user._id : null,
    customer,
    shippingAddress,
    items: verifiedItems,
    deliveryOption,
    paymentMethod,
    paymentMode: env.paymentMode === 'demo' ? 'demo' : 'sandbox',
    paymentStatus: isCod ? 'pending' : 'demo_authorized',
    status: 'confirmed',
    notes,
    pricing,
    statusHistory: [
      {
        status: 'confirmed',
        note: isCod
          ? 'Order placed with Cash on Delivery.'
          : 'Order confirmed in Demo Checkout mode (no real card/UPI charge processed).',
      },
    ],
  });

  if (req.user) {
    await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
  }

  res.status(201).json({
    success: true,
    message: 'Order placed successfully.',
    order,
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, orders });
});

export const getOrderByNumber = asyncHandler(async (req, res) => {
  const { orderNumber } = req.params;
  const order = await Order.findOne({ orderNumber: orderNumber.toUpperCase() });
  if (!order) throw new ApiError(404, 'Order not found.');

  // Protect private order details
  const isOwner = req.user && order.user && String(order.user) === String(req.user._id);
  const isAdmin = req.user && req.user.role === 'admin';
  const emailMatch =
    req.query.email &&
    String(req.query.email).toLowerCase() === order.customer.email.toLowerCase();

  if (!isOwner && !isAdmin && !emailMatch) {
    throw new ApiError(403, 'You do not have permission to view this order.');
  }

  res.json({ success: true, order });
});
