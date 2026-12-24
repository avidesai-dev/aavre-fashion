import { Cart } from '../models/Cart.js';
import { Wishlist } from '../models/Wishlist.js';
import { Product } from '../models/Product.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function getVariantStock(product, size, color) {
  if (product.variants && product.variants.length > 0) {
    const match = product.variants.find(
      (v) => v.size === size && v.color.toLowerCase() === String(color).toLowerCase()
    );
    return match ? match.stock : 0;
  }
  return product.stock;
}

export const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate({
    path: 'items.product',
    select: 'name slug price originalPrice images sku sizes colors variants stock isActive',
  });

  res.json({
    success: true,
    items: cart ? cart.items.filter((item) => item.product && item.product.isActive) : [],
  });
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, size, color, quantity = 1 } = req.body;
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new ApiError(404, 'Product is unavailable.');
  }

  const available = getVariantStock(product, size, color);
  if (available < 1) {
    throw new ApiError(400, 'Selected variant is currently out of stock.');
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  const existing = cart.items.find(
    (item) =>
      String(item.product) === String(productId) &&
      item.size === size &&
      item.color.toLowerCase() === String(color).toLowerCase()
  );

  const nextQty = existing ? existing.quantity + Number(quantity) : Number(quantity);
  if (nextQty > available) {
    throw new ApiError(400, `Only ${available} piece(s) available for the selected variant.`);
  }

  if (existing) {
    existing.quantity = Math.min(20, nextQty);
  } else {
    cart.items.push({ product: productId, size, color, quantity: Math.min(20, Number(quantity)) });
  }

  await cart.save();
  await cart.populate({
    path: 'items.product',
    select: 'name slug price originalPrice images sku sizes colors variants stock isActive',
  });

  res.json({
    success: true,
    message: 'Added to bag.',
    items: cart.items,
  });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const { quantity } = req.body;

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found.');

  const item = cart.items.id(itemId);
  if (!item) throw new ApiError(404, 'Cart item not found.');

  const product = await Product.findById(item.product);
  if (!product || !product.isActive) {
    throw new ApiError(400, 'Product is no longer available.');
  }

  const available = getVariantStock(product, item.size, item.color);
  if (quantity > available) {
    throw new ApiError(400, `Only ${available} piece(s) available in stock.`);
  }

  item.quantity = Number(quantity);
  await cart.save();
  await cart.populate({
    path: 'items.product',
    select: 'name slug price originalPrice images sku sizes colors variants stock isActive',
  });

  res.json({ success: true, items: cart.items });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) return res.json({ success: true, items: [] });

  cart.items = cart.items.filter((i) => String(i._id) !== req.params.itemId);
  await cart.save();
  await cart.populate({
    path: 'items.product',
    select: 'name slug price originalPrice images sku sizes colors variants stock isActive',
  });

  res.json({ success: true, items: cart.items });
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
  res.json({ success: true, items: [] });
});

export const syncCart = asyncHandler(async (req, res) => {
  const { items = [] } = req.body;
  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = new Cart({ user: req.user._id, items: [] });

  for (const incoming of items) {
    const product = await Product.findById(incoming.productId);
    if (!product || !product.isActive) continue;
    const available = getVariantStock(product, incoming.size, incoming.color);
    if (available < 1) continue;

    const existing = cart.items.find(
      (i) =>
        String(i.product) === String(product._id) &&
        i.size === incoming.size &&
        i.color.toLowerCase() === String(incoming.color).toLowerCase()
    );
    const qty = Math.min(available, 20, Math.max(1, Number(incoming.quantity) || 1));
    if (existing) {
      existing.quantity = Math.min(available, Math.max(existing.quantity, qty));
    } else {
      cart.items.push({ product: product._id, size: incoming.size, color: incoming.color, quantity: qty });
    }
  }

  await cart.save();
  await cart.populate({
    path: 'items.product',
    select: 'name slug price originalPrice images sku sizes colors variants stock isActive',
  });

  res.json({ success: true, items: cart.items });
});

export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
    path: 'products',
    select: 'name slug price originalPrice images category sizes colors stock isActive isNewArrival',
    populate: { path: 'category', select: 'name slug' },
  });
  res.json({
    success: true,
    products: wishlist ? wishlist.products.filter((p) => p && p.isActive) : [],
  });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found.');

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    wishlist = new Wishlist({ user: req.user._id, products: [] });
  }

  const index = wishlist.products.findIndex((id) => String(id) === String(productId));
  let added = false;
  if (index >= 0) {
    wishlist.products.splice(index, 1);
  } else {
    wishlist.products.push(productId);
    added = true;
  }

  await wishlist.save();
  await wishlist.populate({
    path: 'products',
    select: 'name slug price originalPrice images category sizes colors stock isActive isNewArrival',
    populate: { path: 'category', select: 'name slug' },
  });

  res.json({
    success: true,
    added,
    message: added ? 'Saved to wishlist.' : 'Removed from wishlist.',
    products: wishlist.products.filter((p) => p && p.isActive),
  });
});
