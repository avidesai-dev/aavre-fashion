import { getDb, newId, nowIso, parseJson } from '../config/db.js';
import { serializeProduct, hydrateProducts } from '../db/serializers.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function getVariantStock(productRow, size, color) {
  const variants = parseJson(productRow.variants_json, []);
  if (variants.length > 0) {
    const match = variants.find(
      (v) => v.size === size && String(v.color).toLowerCase() === String(color).toLowerCase()
    );
    return match ? Number(match.stock) : 0;
  }
  return Number(productRow.stock) || 0;
}

async function fetchFormattedCart(db, userId) {
  const res = await db.execute({
    sql: `SELECT ci.id AS ci_id, ci.size, ci.color, ci.quantity, p.*
          FROM cart_items ci
          JOIN products p ON p.id = ci.product_id
          WHERE ci.user_id = ? AND p.is_active = 1
          ORDER BY ci.created_at ASC`,
    args: [userId],
  });

  return res.rows.map((r) => ({
    _id: r.ci_id,
    size: r.size,
    color: r.color,
    quantity: Number(r.quantity),
    product: serializeProduct(r),
  }));
}

export const getCart = asyncHandler(async (req, res) => {
  const items = await fetchFormattedCart(getDb(), req.user._id);
  res.json({ success: true, items });
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, size, color, quantity = 1 } = req.body;
  const db = getDb();

  const prodRes = await db.execute({
    sql: 'SELECT * FROM products WHERE id = ? AND is_active = 1 LIMIT 1',
    args: [productId],
  });
  const productRow = prodRes.rows[0];
  if (!productRow) throw new ApiError(404, 'Product is unavailable.');

  const available = getVariantStock(productRow, size, color);
  if (available < 1) throw new ApiError(400, 'Selected variant is currently out of stock.');

  const existingRes = await db.execute({
    sql: `SELECT id, quantity FROM cart_items
          WHERE user_id = ? AND product_id = ? AND size = ? AND LOWER(color) = LOWER(?) LIMIT 1`,
    args: [req.user._id, productId, size, color],
  });

  const existing = existingRes.rows[0];
  const nextQty = existing ? Number(existing.quantity) + Number(quantity) : Number(quantity);
  if (nextQty > available) {
    throw new ApiError(400, `Only ${available} piece(s) available for the selected variant.`);
  }

  const now = nowIso();
  if (existing) {
    await db.execute({
      sql: 'UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?',
      args: [Math.min(20, nextQty), now, existing.id],
    });
  } else {
    await db.execute({
      sql: `INSERT INTO cart_items (id, user_id, product_id, size, color, quantity, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [newId(), req.user._id, productId, size, color, Math.min(20, Number(quantity)), now, now],
    });
  }

  const items = await fetchFormattedCart(db, req.user._id);
  res.json({ success: true, message: 'Added to bag.', items });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const { quantity } = req.body;
  const db = getDb();

  const itemRes = await db.execute({
    sql: 'SELECT * FROM cart_items WHERE id = ? AND user_id = ? LIMIT 1',
    args: [itemId, req.user._id],
  });
  const item = itemRes.rows[0];
  if (!item) throw new ApiError(404, 'Cart item not found.');

  const prodRes = await db.execute({
    sql: 'SELECT * FROM products WHERE id = ? AND is_active = 1 LIMIT 1',
    args: [item.product_id],
  });
  const productRow = prodRes.rows[0];
  if (!productRow) throw new ApiError(400, 'Product is no longer available.');

  const available = getVariantStock(productRow, item.size, item.color);
  if (quantity > available) {
    throw new ApiError(400, `Only ${available} piece(s) available in stock.`);
  }

  await db.execute({
    sql: 'UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?',
    args: [Number(quantity), nowIso(), itemId],
  });

  const items = await fetchFormattedCart(db, req.user._id);
  res.json({ success: true, items });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const db = getDb();
  await db.execute({
    sql: 'DELETE FROM cart_items WHERE id = ? AND user_id = ?',
    args: [req.params.itemId, req.user._id],
  });
  const items = await fetchFormattedCart(db, req.user._id);
  res.json({ success: true, items });
});

export const clearCart = asyncHandler(async (req, res) => {
  await getDb().execute({
    sql: 'DELETE FROM cart_items WHERE user_id = ?',
    args: [req.user._id],
  });
  res.json({ success: true, items: [] });
});

export const syncCart = asyncHandler(async (req, res) => {
  const { items = [] } = req.body;
  const db = getDb();
  const now = nowIso();

  for (const incoming of items) {
    const prodRes = await db.execute({
      sql: 'SELECT * FROM products WHERE id = ? AND is_active = 1 LIMIT 1',
      args: [incoming.productId],
    });
    const productRow = prodRes.rows[0];
    if (!productRow) continue;

    const available = getVariantStock(productRow, incoming.size, incoming.color);
    if (available < 1) continue;

    const existingRes = await db.execute({
      sql: `SELECT id, quantity FROM cart_items
            WHERE user_id = ? AND product_id = ? AND size = ? AND LOWER(color) = LOWER(?) LIMIT 1`,
      args: [req.user._id, productRow.id, incoming.size, incoming.color],
    });
    const qty = Math.min(available, 20, Math.max(1, Number(incoming.quantity) || 1));

    if (existingRes.rows[0]) {
      const mergedQty = Math.min(available, Math.max(Number(existingRes.rows[0].quantity), qty));
      await db.execute({
        sql: 'UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?',
        args: [mergedQty, now, existingRes.rows[0].id],
      });
    } else {
      await db.execute({
        sql: `INSERT INTO cart_items (id, user_id, product_id, size, color, quantity, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [newId(), req.user._id, productRow.id, incoming.size, incoming.color, qty, now, now],
      });
    }
  }

  const synced = await fetchFormattedCart(db, req.user._id);
  res.json({ success: true, items: synced });
});

async function fetchFormattedWishlist(db, userId) {
  const res = await db.execute({
    sql: `SELECT p.* FROM wishlist_items wi
          JOIN products p ON p.id = wi.product_id
          WHERE wi.user_id = ? AND p.is_active = 1
          ORDER BY wi.created_at DESC`,
    args: [userId],
  });
  return hydrateProducts(db, res.rows);
}

export const getWishlist = asyncHandler(async (req, res) => {
  const products = await fetchFormattedWishlist(getDb(), req.user._id);
  res.json({ success: true, products });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const db = getDb();

  const prodRes = await db.execute({
    sql: 'SELECT id FROM products WHERE id = ? LIMIT 1',
    args: [productId],
  });
  if (!prodRes.rows[0]) throw new ApiError(404, 'Product not found.');

  const existing = await db.execute({
    sql: 'SELECT 1 FROM wishlist_items WHERE user_id = ? AND product_id = ? LIMIT 1',
    args: [req.user._id, productId],
  });

  let added = false;
  if (existing.rows.length > 0) {
    await db.execute({
      sql: 'DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?',
      args: [req.user._id, productId],
    });
  } else {
    await db.execute({
      sql: 'INSERT INTO wishlist_items (user_id, product_id, created_at) VALUES (?, ?, ?)',
      args: [req.user._id, productId, nowIso()],
    });
    added = true;
  }

  const products = await fetchFormattedWishlist(db, req.user._id);
  res.json({
    success: true,
    added,
    message: added ? 'Saved to wishlist.' : 'Removed from wishlist.',
    products,
  });
});
