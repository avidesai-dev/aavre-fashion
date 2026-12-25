import { parseJson, toBool } from '../config/db.js';

export function serializeUser(row, { includePassword = false } = {}) {
  if (!row) return null;
  const user = {
    _id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role: row.role,
    addresses: parseJson(row.addresses_json, []),
    isActive: toBool(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (includePassword) user.password = row.password;
  return user;
}

export function serializeCategory(row) {
  if (!row) return null;
  return {
    _id: row.id,
    name: row.name,
    slug: row.slug,
    gender: row.gender,
    description: row.description || '',
    image: row.image || '',
    sortOrder: Number(row.sort_order) || 0,
    isActive: toBool(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function serializeCollection(row, productCount = undefined) {
  if (!row) return null;
  const col = {
    _id: row.id,
    name: row.name,
    slug: row.slug,
    tagline: row.tagline || '',
    description: row.description || '',
    season: row.season || 'Autumn / Winter 2026',
    bannerImage: row.banner_image || '',
    cardImage: row.card_image || '',
    isFeatured: toBool(row.is_featured),
    isActive: toBool(row.is_active),
    sortOrder: Number(row.sort_order) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (productCount !== undefined) col.productCount = Number(productCount) || 0;
  return col;
}

export function serializeProduct(row, { category = null, collections = [] } = {}) {
  if (!row) return null;
  return {
    _id: row.id,
    productId: row.product_id,
    name: row.name,
    slug: row.slug,
    subtitle: row.subtitle || '',
    description: row.description,
    fabricDetails: row.fabric_details || '',
    careInstructions: parseJson(row.care_instructions_json, []),
    fitNotes: row.fit_notes || '',
    gender: row.gender,
    category: category || row.category_id,
    collections,
    price: Number(row.price),
    originalPrice: row.original_price !== null && row.original_price !== undefined ? Number(row.original_price) : null,
    images: parseJson(row.images_json, []),
    sizes: parseJson(row.sizes_json, []),
    colors: parseJson(row.colors_json, []),
    variants: parseJson(row.variants_json, []),
    sku: row.sku,
    stock: Number(row.stock) || 0,
    isFeatured: toBool(row.is_featured),
    isNewArrival: toBool(row.is_new_arrival),
    isBestseller: toBool(row.is_bestseller),
    isActive: toBool(row.is_active),
    tags: parseJson(row.tags_json, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function serializeOrder(row) {
  if (!row) return null;
  return {
    _id: row.id,
    orderNumber: row.order_number,
    idempotencyKey: row.idempotency_key || undefined,
    user: row.user_id || null,
    customer: parseJson(row.customer_json, {}),
    shippingAddress: parseJson(row.shipping_address_json, {}),
    items: parseJson(row.items_json, []),
    deliveryOption: row.delivery_option,
    paymentMethod: row.payment_method,
    paymentMode: row.payment_mode,
    paymentStatus: row.payment_status,
    status: row.status,
    notes: row.notes || '',
    pricing: parseJson(row.pricing_json, {}),
    statusHistory: parseJson(row.status_history_json, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function serializeNewsletter(row) {
  if (!row) return null;
  return {
    _id: row.id,
    email: row.email,
    source: row.source || 'footer',
    isSubscribed: toBool(row.is_subscribed),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function hydrateProducts(db, rows) {
  if (!rows || rows.length === 0) return [];
  const catRes = await db.execute('SELECT * FROM categories');
  const catMap = new Map(catRes.rows.map((r) => [r.id, serializeCategory(r)]));

  const pcRes = await db.execute(
    `SELECT pc.product_id, c.id, c.name, c.slug, c.tagline, c.season
     FROM product_collections pc
     JOIN collections c ON c.id = pc.collection_id`
  );
  const colByProduct = new Map();
  for (const r of pcRes.rows) {
    if (!colByProduct.has(r.product_id)) colByProduct.set(r.product_id, []);
    colByProduct.get(r.product_id).push({
      _id: r.id,
      name: r.name,
      slug: r.slug,
      tagline: r.tagline || '',
      season: r.season || '',
    });
  }

  return rows.map((row) => {
    const cat = catMap.get(row.category_id);
    return serializeProduct(row, {
      category: cat ? { _id: cat._id, name: cat.name, slug: cat.slug, gender: cat.gender } : null,
      collections: colByProduct.get(row.id) || [],
    });
  });
}

export function computeStockFromVariants(variants, fallbackStock = 0) {
  if (Array.isArray(variants) && variants.length > 0) {
    return variants.reduce((sum, v) => sum + Math.max(0, Number(v.stock) || 0), 0);
  }
  return Math.max(0, Number(fallbackStock) || 0);
}
