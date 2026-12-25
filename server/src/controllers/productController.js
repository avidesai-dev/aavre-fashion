import { getDb, newId, nowIso, fromBool, parseJson } from '../config/db.js';
import {
  hydrateProducts,
  serializeCategory,
  computeStockFromVariants,
} from '../db/serializers.js';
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

  const db = getDb();
  const where = [];
  const args = [];

  const isAdmin = req.user && req.user.role === 'admin';
  if (!(isAdmin && includeInactive === 'true')) {
    where.push('p.is_active = 1');
  }

  if (gender && ['men', 'women', 'unisex'].includes(gender)) {
    if (gender === 'unisex') {
      where.push("p.gender = 'unisex'");
    } else {
      where.push("p.gender IN (?, 'unisex')");
      args.push(gender);
    }
  }

  if (category) {
    const catRes = await db.execute({
      sql: 'SELECT id FROM categories WHERE slug = ? OR id = ? LIMIT 1',
      args: [String(category).toLowerCase(), String(category)],
    });
    if (!catRes.rows[0]) {
      return res.json({
        success: true,
        products: [],
        pagination: { page: 1, limit: Number(limit), total: 0, pages: 0 },
      });
    }
    where.push('p.category_id = ?');
    args.push(catRes.rows[0].id);
  }

  if (collection) {
    const colRes = await db.execute({
      sql: 'SELECT id FROM collections WHERE slug = ? OR id = ? LIMIT 1',
      args: [String(collection).toLowerCase(), String(collection)],
    });
    if (!colRes.rows[0]) {
      return res.json({
        success: true,
        products: [],
        pagination: { page: 1, limit: Number(limit), total: 0, pages: 0 },
      });
    }
    where.push(
      'EXISTS (SELECT 1 FROM product_collections pc WHERE pc.product_id = p.id AND pc.collection_id = ?)'
    );
    args.push(colRes.rows[0].id);
  }

  if (minPrice !== undefined && minPrice !== '') {
    where.push('p.price >= ?');
    args.push(Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    where.push('p.price <= ?');
    args.push(Number(maxPrice));
  }

  if (inStock === 'true') where.push('p.stock > 0');
  if (featured === 'true') where.push('p.is_featured = 1');
  if (newArrival === 'true') where.push('p.is_new_arrival = 1');
  if (bestseller === 'true') where.push('p.is_bestseller = 1');

  if (search && String(search).trim()) {
    const pattern = `%${String(search).trim().toLowerCase()}%`;
    where.push(
      '(LOWER(p.name) LIKE ? OR LOWER(p.subtitle) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(p.tags_json) LIKE ? OR LOWER(p.colors_json) LIKE ?)'
    );
    args.push(pattern, pattern, pattern, pattern, pattern, pattern);
  }

  let orderBy = 'p.created_at DESC';
  switch (sort) {
    case 'price_asc':
      orderBy = 'p.price ASC';
      break;
    case 'price_desc':
      orderBy = 'p.price DESC';
      break;
    case 'name_asc':
      orderBy = 'p.name ASC';
      break;
    case 'featured':
      orderBy = 'p.is_featured DESC, p.is_bestseller DESC, p.created_at DESC';
      break;
    default:
      orderBy = 'p.created_at DESC';
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rawRes = await db.execute({
    sql: `SELECT p.* FROM products p ${whereSql} ORDER BY ${orderBy}`,
    args,
  });

  // In-memory filter for JSON array attributes (size / color)
  let rows = rawRes.rows;
  if (size) {
    const wantedSizes = String(size)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (wantedSizes.length) {
      rows = rows.filter((r) => {
        const sArr = parseJson(r.sizes_json, []);
        return wantedSizes.some((w) => sArr.includes(w));
      });
    }
  }
  if (color) {
    const wantedColors = String(color)
      .split(',')
      .map((c) => c.trim().toLowerCase())
      .filter(Boolean);
    if (wantedColors.length) {
      rows = rows.filter((r) => {
        const cArr = parseJson(r.colors_json, []);
        return cArr.some((c) => wantedColors.includes(String(c.name || '').toLowerCase()));
      });
    }
  }

  const total = rows.length;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(60, Math.max(1, Number(limit) || 16));
  const skip = (pageNum - 1) * limitNum;
  const sliced = rows.slice(skip, skip + limitNum);

  const products = await hydrateProducts(db, sliced);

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
  const db = getDb();

  const where = ['is_active = 1'];
  const args = [];
  if (gender && ['men', 'women'].includes(gender)) {
    where.push("gender IN (?, 'unisex')");
    args.push(gender);
  }

  const prodRes = await db.execute({
    sql: `SELECT sizes_json, colors_json, price FROM products WHERE ${where.join(' AND ')}`,
    args,
  });

  const sizesSet = new Set();
  const colorsMap = new Map();
  let minPrice = Infinity;
  let maxPrice = 0;

  for (const row of prodRes.rows) {
    parseJson(row.sizes_json, []).forEach((s) => sizesSet.add(s));
    parseJson(row.colors_json, []).forEach((c) => {
      if (c?.name && !colorsMap.has(c.name)) colorsMap.set(c.name, c.hex);
    });
    const price = Number(row.price);
    if (price < minPrice) minPrice = price;
    if (price > maxPrice) maxPrice = price;
  }

  const catRes = await db.execute(
    gender && ['men', 'women'].includes(gender)
      ? {
          sql: "SELECT * FROM categories WHERE is_active = 1 AND gender IN (?, 'unisex') ORDER BY sort_order ASC, name ASC",
          args: [gender],
        }
      : 'SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, name ASC'
  );

  res.json({
    success: true,
    filters: {
      sizes: Array.from(sizesSet),
      colors: Array.from(colorsMap.entries()).map(([name, hex]) => ({ name, hex })),
      priceRange: {
        min: minPrice === Infinity ? 0 : minPrice,
        max: maxPrice,
      },
      categories: catRes.rows.map(serializeCategory),
    },
  });
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const db = getDb();

  const resProd = await db.execute({
    sql: 'SELECT * FROM products WHERE id = ? OR LOWER(slug) = LOWER(?) LIMIT 1',
    args: [slug, slug],
  });
  const row = resProd.rows[0];
  if (!row) throw new ApiError(404, 'Product not found.');
  if (!row.is_active && (!req.user || req.user.role !== 'admin')) {
    throw new ApiError(404, 'Product not found.');
  }

  const [product] = await hydrateProducts(db, [row]);

  const relRes = await db.execute({
    sql: `SELECT * FROM products
          WHERE id != ? AND is_active = 1 AND (category_id = ? OR gender = ?)
          ORDER BY is_featured DESC, created_at DESC
          LIMIT 4`,
    args: [row.id, row.category_id, row.gender],
  });
  const related = await hydrateProducts(db, relRes.rows);

  res.json({ success: true, product, related });
});

export const createProduct = asyncHandler(async (req, res) => {
  const db = getDb();
  const data = req.body;
  const id = newId();
  const now = nowIso();
  const productId = data.productId || `AVR-${Date.now().toString(36).toUpperCase()}`;
  const slug =
    (data.slug || data.name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `product-${id.slice(0, 6)}`;

  const variants = Array.isArray(data.variants) ? data.variants : [];
  const stock = computeStockFromVariants(variants, data.stock);

  await db.execute({
    sql: `INSERT INTO products (
      id, product_id, name, slug, subtitle, description, fabric_details, care_instructions_json,
      fit_notes, gender, category_id, price, original_price, images_json, sizes_json, colors_json,
      variants_json, sku, stock, is_featured, is_new_arrival, is_bestseller, is_active, tags_json,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id,
      productId,
      data.name.trim(),
      slug,
      data.subtitle || '',
      data.description.trim(),
      data.fabricDetails || '',
      JSON.stringify(
        Array.isArray(data.careInstructions)
          ? data.careInstructions
          : ['Dry clean recommended', 'Cool iron inside out', 'Store in breathable garment bag']
      ),
      data.fitNotes || 'Relaxed contemporary fit.',
      data.gender,
      data.category,
      Number(data.price),
      data.originalPrice !== undefined && data.originalPrice !== null && data.originalPrice !== ''
        ? Number(data.originalPrice)
        : null,
      JSON.stringify(data.images || []),
      JSON.stringify(data.sizes || ['S', 'M', 'L', 'XL']),
      JSON.stringify(data.colors || []),
      JSON.stringify(variants),
      data.sku.trim(),
      stock,
      fromBool(data.isFeatured),
      fromBool(data.isNewArrival),
      fromBool(data.isBestseller),
      fromBool(data.isActive !== false),
      JSON.stringify(Array.isArray(data.tags) ? data.tags : []),
      now,
      now,
    ],
  });

  if (Array.isArray(data.collections)) {
    for (const colId of data.collections) {
      await db.execute({
        sql: 'INSERT OR IGNORE INTO product_collections (product_id, collection_id) VALUES (?, ?)',
        args: [id, colId],
      });
    }
  }

  const created = await db.execute({ sql: 'SELECT * FROM products WHERE id = ?', args: [id] });
  const [product] = await hydrateProducts(db, created.rows);
  res.status(201).json({ success: true, message: 'Product created successfully.', product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const db = getDb();
  const existingRes = await db.execute({
    sql: 'SELECT * FROM products WHERE id = ? LIMIT 1',
    args: [req.params.id],
  });
  const row = existingRes.rows[0];
  if (!row) throw new ApiError(404, 'Product not found.');

  const d = req.body;
  const nextVariants = d.variants !== undefined ? d.variants : parseJson(row.variants_json, []);
  const nextStock =
    d.variants !== undefined || d.stock !== undefined
      ? computeStockFromVariants(nextVariants, d.stock !== undefined ? d.stock : row.stock)
      : row.stock;

  await db.execute({
    sql: `UPDATE products SET
      name = ?, slug = ?, subtitle = ?, description = ?, fabric_details = ?,
      care_instructions_json = ?, fit_notes = ?, gender = ?, category_id = ?,
      price = ?, original_price = ?, images_json = ?, sizes_json = ?, colors_json = ?,
      variants_json = ?, sku = ?, stock = ?, is_featured = ?, is_new_arrival = ?,
      is_bestseller = ?, is_active = ?, tags_json = ?, updated_at = ?
      WHERE id = ?`,
    args: [
      d.name !== undefined ? d.name.trim() : row.name,
      d.slug !== undefined ? d.slug.trim().toLowerCase() : row.slug,
      d.subtitle !== undefined ? d.subtitle : row.subtitle,
      d.description !== undefined ? d.description : row.description,
      d.fabricDetails !== undefined ? d.fabricDetails : row.fabric_details,
      d.careInstructions !== undefined ? JSON.stringify(d.careInstructions) : row.care_instructions_json,
      d.fitNotes !== undefined ? d.fitNotes : row.fit_notes,
      d.gender !== undefined ? d.gender : row.gender,
      d.category !== undefined ? d.category : row.category_id,
      d.price !== undefined ? Number(d.price) : row.price,
      d.originalPrice !== undefined
        ? d.originalPrice === null || d.originalPrice === ''
          ? null
          : Number(d.originalPrice)
        : row.original_price,
      d.images !== undefined ? JSON.stringify(d.images) : row.images_json,
      d.sizes !== undefined ? JSON.stringify(d.sizes) : row.sizes_json,
      d.colors !== undefined ? JSON.stringify(d.colors) : row.colors_json,
      JSON.stringify(nextVariants),
      d.sku !== undefined ? d.sku.trim() : row.sku,
      nextStock,
      d.isFeatured !== undefined ? fromBool(d.isFeatured) : row.is_featured,
      d.isNewArrival !== undefined ? fromBool(d.isNewArrival) : row.is_new_arrival,
      d.isBestseller !== undefined ? fromBool(d.isBestseller) : row.is_bestseller,
      d.isActive !== undefined ? fromBool(d.isActive) : row.is_active,
      d.tags !== undefined ? JSON.stringify(d.tags) : row.tags_json,
      nowIso(),
      req.params.id,
    ],
  });

  if (Array.isArray(d.collections)) {
    await db.execute({
      sql: 'DELETE FROM product_collections WHERE product_id = ?',
      args: [req.params.id],
    });
    for (const colId of d.collections) {
      await db.execute({
        sql: 'INSERT OR IGNORE INTO product_collections (product_id, collection_id) VALUES (?, ?)',
        args: [req.params.id, colId],
      });
    }
  }

  const updatedRes = await db.execute({
    sql: 'SELECT * FROM products WHERE id = ?',
    args: [req.params.id],
  });
  const [product] = await hydrateProducts(db, updatedRes.rows);
  res.json({ success: true, message: 'Product updated successfully.', product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const { archive } = req.query;
  const db = getDb();
  const existing = await db.execute({
    sql: 'SELECT id FROM products WHERE id = ? LIMIT 1',
    args: [req.params.id],
  });
  if (!existing.rows[0]) throw new ApiError(404, 'Product not found.');

  if (archive === 'true') {
    await db.execute({
      sql: 'UPDATE products SET is_active = 0, updated_at = ? WHERE id = ?',
      args: [nowIso(), req.params.id],
    });
    const updated = await db.execute({ sql: 'SELECT * FROM products WHERE id = ?', args: [req.params.id] });
    const [product] = await hydrateProducts(db, updated.rows);
    return res.json({ success: true, message: 'Product archived successfully.', product });
  }

  await db.execute({ sql: 'DELETE FROM products WHERE id = ?', args: [req.params.id] });
  res.json({ success: true, message: 'Product permanently deleted.' });
});
