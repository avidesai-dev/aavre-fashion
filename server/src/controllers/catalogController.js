import { getDb, newId, nowIso, fromBool } from '../config/db.js';
import {
  serializeCategory,
  serializeCollection,
  hydrateProducts,
} from '../db/serializers.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getCategories = asyncHandler(async (req, res) => {
  const { gender } = req.query;
  const db = getDb();
  const result = await db.execute(
    gender && ['men', 'women'].includes(gender)
      ? {
          sql: "SELECT * FROM categories WHERE is_active = 1 AND gender IN (?, 'unisex') ORDER BY sort_order ASC, name ASC",
          args: [gender],
        }
      : 'SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, name ASC'
  );
  res.json({ success: true, categories: result.rows.map(serializeCategory) });
});

export const createCategory = asyncHandler(async (req, res) => {
  const db = getDb();
  const d = req.body;
  const id = newId();
  const now = nowIso();
  await db.execute({
    sql: `INSERT INTO categories (id, name, slug, gender, description, image, sort_order, is_active, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id,
      d.name.trim(),
      d.slug.toLowerCase().trim(),
      d.gender,
      d.description || '',
      d.image || '',
      Number(d.sortOrder) || 0,
      fromBool(d.isActive !== false),
      now,
      now,
    ],
  });
  const created = await db.execute({ sql: 'SELECT * FROM categories WHERE id = ?', args: [id] });
  res.status(201).json({ success: true, category: serializeCategory(created.rows[0]) });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const db = getDb();
  const existing = await db.execute({
    sql: 'SELECT * FROM categories WHERE id = ? LIMIT 1',
    args: [req.params.id],
  });
  const row = existing.rows[0];
  if (!row) throw new ApiError(404, 'Category not found.');
  const d = req.body;
  await db.execute({
    sql: `UPDATE categories SET name = ?, slug = ?, gender = ?, description = ?, image = ?,
          sort_order = ?, is_active = ?, updated_at = ? WHERE id = ?`,
    args: [
      d.name !== undefined ? d.name.trim() : row.name,
      d.slug !== undefined ? d.slug.toLowerCase().trim() : row.slug,
      d.gender !== undefined ? d.gender : row.gender,
      d.description !== undefined ? d.description : row.description,
      d.image !== undefined ? d.image : row.image,
      d.sortOrder !== undefined ? Number(d.sortOrder) : row.sort_order,
      d.isActive !== undefined ? fromBool(d.isActive) : row.is_active,
      nowIso(),
      req.params.id,
    ],
  });
  const updated = await db.execute({ sql: 'SELECT * FROM categories WHERE id = ?', args: [req.params.id] });
  res.json({ success: true, category: serializeCategory(updated.rows[0]) });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const db = getDb();
  const existing = await db.execute({
    sql: 'SELECT id FROM categories WHERE id = ? LIMIT 1',
    args: [req.params.id],
  });
  if (!existing.rows[0]) throw new ApiError(404, 'Category not found.');
  await db.execute({ sql: 'DELETE FROM categories WHERE id = ?', args: [req.params.id] });
  res.json({ success: true, message: 'Category deleted.' });
});

export const getCollections = asyncHandler(async (req, res) => {
  const { featured, includeInactive } = req.query;
  const db = getDb();
  const where = [];
  const isAdmin = req.user && req.user.role === 'admin';
  if (!(isAdmin && includeInactive === 'true')) where.push('c.is_active = 1');
  if (featured === 'true') where.push('c.is_featured = 1');

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const result = await db.execute(
    `SELECT c.*,
       (SELECT COUNT(*) FROM product_collections pc
        JOIN products p ON p.id = pc.product_id
        WHERE pc.collection_id = c.id AND p.is_active = 1) AS product_count
     FROM collections c ${whereSql}
     ORDER BY c.sort_order ASC, c.created_at DESC`
  );

  res.json({
    success: true,
    collections: result.rows.map((r) => serializeCollection(r, r.product_count)),
  });
});

export const getCollectionBySlug = asyncHandler(async (req, res) => {
  const db = getDb();
  const colRes = await db.execute({
    sql: 'SELECT * FROM collections WHERE LOWER(slug) = LOWER(?) LIMIT 1',
    args: [req.params.slug],
  });
  const col = colRes.rows[0];
  if (!col || (!col.is_active && req.user?.role !== 'admin')) {
    throw new ApiError(404, 'Collection not found.');
  }

  const prodRes = await db.execute({
    sql: `SELECT p.* FROM products p
          JOIN product_collections pc ON pc.product_id = p.id
          WHERE pc.collection_id = ? AND p.is_active = 1
          ORDER BY p.is_featured DESC, p.created_at DESC`,
    args: [col.id],
  });
  const products = await hydrateProducts(db, prodRes.rows);

  res.json({ success: true, collection: serializeCollection(col, products.length), products });
});

export const createCollection = asyncHandler(async (req, res) => {
  const db = getDb();
  const { productIds = [], ...d } = req.body;
  const id = newId();
  const now = nowIso();
  const slug =
    (d.slug || d.name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `collection-${id.slice(0, 6)}`;

  await db.execute({
    sql: `INSERT INTO collections (id, name, slug, tagline, description, season, banner_image, card_image, is_featured, is_active, sort_order, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id,
      d.name.trim(),
      slug,
      d.tagline || '',
      d.description || '',
      d.season || 'Autumn / Winter 2026',
      d.bannerImage || '',
      d.cardImage || d.bannerImage || '',
      fromBool(d.isFeatured),
      fromBool(d.isActive !== false),
      Number(d.sortOrder) || 0,
      now,
      now,
    ],
  });

  for (const pid of productIds) {
    await db.execute({
      sql: 'INSERT OR IGNORE INTO product_collections (product_id, collection_id) VALUES (?, ?)',
      args: [pid, id],
    });
  }

  const created = await db.execute({ sql: 'SELECT * FROM collections WHERE id = ?', args: [id] });
  res.status(201).json({
    success: true,
    message: 'Collection created.',
    collection: serializeCollection(created.rows[0], productIds.length),
  });
});

export const updateCollection = asyncHandler(async (req, res) => {
  const db = getDb();
  const { productIds, ...d } = req.body;
  const existing = await db.execute({
    sql: 'SELECT * FROM collections WHERE id = ? LIMIT 1',
    args: [req.params.id],
  });
  const row = existing.rows[0];
  if (!row) throw new ApiError(404, 'Collection not found.');

  await db.execute({
    sql: `UPDATE collections SET name = ?, slug = ?, tagline = ?, description = ?, season = ?,
          banner_image = ?, card_image = ?, is_featured = ?, is_active = ?, sort_order = ?, updated_at = ?
          WHERE id = ?`,
    args: [
      d.name !== undefined ? d.name.trim() : row.name,
      d.slug !== undefined ? d.slug.toLowerCase().trim() : row.slug,
      d.tagline !== undefined ? d.tagline : row.tagline,
      d.description !== undefined ? d.description : row.description,
      d.season !== undefined ? d.season : row.season,
      d.bannerImage !== undefined ? d.bannerImage : row.banner_image,
      d.cardImage !== undefined ? d.cardImage : row.card_image,
      d.isFeatured !== undefined ? fromBool(d.isFeatured) : row.is_featured,
      d.isActive !== undefined ? fromBool(d.isActive) : row.is_active,
      d.sortOrder !== undefined ? Number(d.sortOrder) : row.sort_order,
      nowIso(),
      req.params.id,
    ],
  });

  if (Array.isArray(productIds)) {
    await db.execute({
      sql: 'DELETE FROM product_collections WHERE collection_id = ?',
      args: [req.params.id],
    });
    for (const pid of productIds) {
      await db.execute({
        sql: 'INSERT OR IGNORE INTO product_collections (product_id, collection_id) VALUES (?, ?)',
        args: [pid, req.params.id],
      });
    }
  }

  const updated = await db.execute({
    sql: 'SELECT * FROM collections WHERE id = ?',
    args: [req.params.id],
  });
  res.json({
    success: true,
    message: 'Collection updated.',
    collection: serializeCollection(updated.rows[0]),
  });
});

export const deleteCollection = asyncHandler(async (req, res) => {
  const db = getDb();
  const existing = await db.execute({
    sql: 'SELECT id FROM collections WHERE id = ? LIMIT 1',
    args: [req.params.id],
  });
  if (!existing.rows[0]) throw new ApiError(404, 'Collection not found.');
  await db.execute({ sql: 'DELETE FROM collections WHERE id = ?', args: [req.params.id] });
  res.json({ success: true, message: 'Collection deleted.' });
});
