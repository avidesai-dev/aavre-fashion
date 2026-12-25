import bcrypt from 'bcryptjs';
import { getDb, newId, nowIso, fromBool, parseJson } from '../config/db.js';
import { computeStockFromVariants } from '../db/serializers.js';
import { CATEGORIES, COLLECTIONS, DEFAULT_SETTINGS, buildProducts } from './sampleData.js';

export function getSeedCredentials() {
  return {
    adminName: process.env.SEED_ADMIN_NAME || 'AAVRÉ Atelier Admin',
    adminEmail: (process.env.SEED_ADMIN_EMAIL || 'admin@aavre.in').toLowerCase().trim(),
    adminPassword: process.env.SEED_ADMIN_PASSWORD || 'AavreAdmin@2026',
    customerEmail: (process.env.SEED_CUSTOMER_EMAIL || 'ananya@example.com').toLowerCase().trim(),
    customerPassword: process.env.SEED_CUSTOMER_PASSWORD || 'AavreGuest@2026',
  };
}

/**
 * Repeatable, safe admin account ensure helper.
 * Never overwrites an existing admin password unless syncPassword=true is explicitly passed.
 */
export async function ensureAdminAccount({ syncPassword = false } = {}) {
  const db = getDb();
  const { adminName, adminEmail, adminPassword } = getSeedCredentials();
  const res = await db.execute({
    sql: 'SELECT * FROM users WHERE email = ? LIMIT 1',
    args: [adminEmail],
  });
  const row = res.rows[0];
  const now = nowIso();

  if (!row) {
    const id = newId();
    const hash = await bcrypt.hash(adminPassword, 12);
    await db.execute({
      sql: `INSERT INTO users (id, name, email, password, phone, role, addresses_json, is_active, created_at, updated_at)
            VALUES (?, ?, ?, ?, '+91 22 4890 1240', 'admin', '[]', 1, ?, ?)`,
      args: [id, adminName, adminEmail, hash, now, now],
    });
    return { admin: { _id: id, email: adminEmail, role: 'admin', isActive: true }, action: 'created' };
  }

  let changed = false;
  let nextRole = row.role;
  let nextActive = row.is_active;
  let nextPassword = row.password;

  if (nextRole !== 'admin') {
    nextRole = 'admin';
    changed = true;
  }
  if (!nextActive) {
    nextActive = 1;
    changed = true;
  }
  if (syncPassword) {
    const matches = await bcrypt.compare(adminPassword, row.password);
    if (!matches) {
      nextPassword = await bcrypt.hash(adminPassword, 12);
      changed = true;
    }
  }

  if (changed) {
    await db.execute({
      sql: 'UPDATE users SET role = ?, is_active = ?, password = ?, updated_at = ? WHERE id = ?',
      args: [nextRole, nextActive, nextPassword, now, row.id],
    });
    return { admin: { _id: row.id, email: row.email, role: 'admin', isActive: true }, action: 'updated' };
  }

  return { admin: { _id: row.id, email: row.email, role: row.role, isActive: true }, action: 'unchanged' };
}

export async function seedDatabase({ reset = false, syncAdminPassword = false } = {}) {
  const db = getDb();
  const now = nowIso();

  if (reset) {
    await db.batch(
      [
        'DELETE FROM product_collections',
        'DELETE FROM cart_items',
        'DELETE FROM wishlist_items',
        'DELETE FROM products',
        'DELETE FROM collections',
        'DELETE FROM categories',
        'DELETE FROM store_settings',
      ],
      'write'
    );
  }

  // Upsert store settings (preserve existing settings unless resetting)
  if (reset) {
    await db.execute({
      sql: `INSERT INTO store_settings (key, data_json, updated_at) VALUES ('default', ?, ?)
            ON CONFLICT(key) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at`,
      args: [JSON.stringify(DEFAULT_SETTINGS), now],
    });
  } else {
    await db.execute({
      sql: `INSERT OR IGNORE INTO store_settings (key, data_json, updated_at) VALUES ('default', ?, ?)`,
      args: [JSON.stringify(DEFAULT_SETTINGS), now],
    });
  }

  // Upsert 12 categories by slug
  const categoryMap = {};
  for (const cat of CATEGORIES) {
    const existing = await db.execute({
      sql: 'SELECT id FROM categories WHERE slug = ? LIMIT 1',
      args: [cat.slug],
    });
    if (existing.rows[0]) {
      await db.execute({
        sql: `UPDATE categories SET name = ?, gender = ?, description = ?, image = ?, sort_order = ?, updated_at = ?
              WHERE id = ?`,
        args: [cat.name, cat.gender, cat.description || '', cat.image || '', cat.sortOrder || 0, now, existing.rows[0].id],
      });
      categoryMap[cat.slug] = existing.rows[0].id;
    } else {
      const id = newId();
      await db.execute({
        sql: `INSERT INTO categories (id, name, slug, gender, description, image, sort_order, is_active, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        args: [id, cat.name, cat.slug, cat.gender, cat.description || '', cat.image || '', cat.sortOrder || 0, now, now],
      });
      categoryMap[cat.slug] = id;
    }
  }

  // Upsert 4 collections by slug
  const collectionMap = {};
  for (const col of COLLECTIONS) {
    const existing = await db.execute({
      sql: 'SELECT id FROM collections WHERE slug = ? LIMIT 1',
      args: [col.slug],
    });
    if (existing.rows[0]) {
      await db.execute({
        sql: `UPDATE collections SET name = ?, tagline = ?, description = ?, season = ?,
              banner_image = ?, card_image = ?, is_featured = ?, sort_order = ?, updated_at = ?
              WHERE id = ?`,
        args: [
          col.name,
          col.tagline || '',
          col.description || '',
          col.season || 'Autumn / Winter 2026',
          col.bannerImage || '',
          col.cardImage || '',
          fromBool(col.isFeatured),
          col.sortOrder || 0,
          now,
          existing.rows[0].id,
        ],
      });
      collectionMap[col.slug] = existing.rows[0].id;
    } else {
      const id = newId();
      await db.execute({
        sql: `INSERT INTO collections (id, name, slug, tagline, description, season, banner_image, card_image, is_featured, is_active, sort_order, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
        args: [
          id,
          col.name,
          col.slug,
          col.tagline || '',
          col.description || '',
          col.season || 'Autumn / Winter 2026',
          col.bannerImage || '',
          col.cardImage || '',
          fromBool(col.isFeatured),
          col.sortOrder || 0,
          now,
          now,
        ],
      });
      collectionMap[col.slug] = id;
    }
  }

  // Upsert 24 products by SKU
  const productsData = buildProducts(categoryMap, collectionMap);
  const seededProducts = [];
  for (const item of productsData) {
    const existing = await db.execute({
      sql: 'SELECT * FROM products WHERE sku = ? LIMIT 1',
      args: [item.sku],
    });
    if (existing.rows[0]) {
      seededProducts.push({
        id: existing.rows[0].id,
        name: existing.rows[0].name,
        sku: existing.rows[0].sku,
        price: Number(existing.rows[0].price),
        images: parseJson(existing.rows[0].images_json, []),
      });
      continue;
    }

    const id = newId();
    const stock = computeStockFromVariants(item.variants, item.stock);
    await db.execute({
      sql: `INSERT INTO products (
        id, product_id, name, slug, subtitle, description, fabric_details, care_instructions_json,
        fit_notes, gender, category_id, price, original_price, images_json, sizes_json, colors_json,
        variants_json, sku, stock, is_featured, is_new_arrival, is_bestseller, is_active, tags_json,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
      args: [
        id,
        item.productId,
        item.name,
        item.slug,
        item.subtitle || '',
        item.description,
        item.fabricDetails || '',
        JSON.stringify(
          item.careInstructions || ['Dry clean recommended', 'Cool iron inside out', 'Store in breathable garment bag']
        ),
        item.fitNotes || 'Relaxed contemporary fit.',
        item.gender,
        item.category,
        Number(item.price),
        item.originalPrice !== undefined && item.originalPrice !== null ? Number(item.originalPrice) : null,
        JSON.stringify(item.images || []),
        JSON.stringify(item.sizes || ['S', 'M', 'L', 'XL']),
        JSON.stringify(item.colors || []),
        JSON.stringify(item.variants || []),
        item.sku,
        stock,
        fromBool(item.isFeatured),
        fromBool(item.isNewArrival),
        fromBool(item.isBestseller),
        JSON.stringify(item.tags || []),
        now,
        now,
      ],
    });

    for (const colId of item.collections || []) {
      await db.execute({
        sql: 'INSERT OR IGNORE INTO product_collections (product_id, collection_id) VALUES (?, ?)',
        args: [id, colId],
      });
    }

    seededProducts.push({
      id,
      name: item.name,
      sku: item.sku,
      price: Number(item.price),
      images: item.images || [],
    });
  }

  // Ensure admin account (never overwrites existing password unless syncAdminPassword=true)
  const { adminEmail, customerEmail, customerPassword } = getSeedCredentials();
  const adminResult = await ensureAdminAccount({
    syncPassword: syncAdminPassword && process.env.NODE_ENV !== 'production',
  });

  // Ensure demo customers
  const custPasswordHash = await bcrypt.hash(customerPassword, 12);

  let custId;
  const custRes = await db.execute({ sql: 'SELECT id FROM users WHERE email = ? LIMIT 1', args: [customerEmail] });
  if (custRes.rows[0]) {
    custId = custRes.rows[0].id;
  } else {
    custId = newId();
    await db.execute({
      sql: `INSERT INTO users (id, name, email, password, phone, role, addresses_json, is_active, created_at, updated_at)
            VALUES (?, 'Ananya Mehta', ?, ?, '+91 98201 44510', 'customer', ?, 1, ?, ?)`,
      args: [
        custId,
        customerEmail,
        custPasswordHash,
        JSON.stringify([
          {
            label: 'Home',
            fullName: 'Ananya Mehta',
            phone: '+91 98201 44510',
            line1: '402 Sea View Residency, Bandra West',
            line2: 'Near Carter Road Promenade',
            city: 'Mumbai',
            state: 'Maharashtra',
            postalCode: '400050',
            country: 'India',
            isDefault: true,
          },
        ]),
        now,
        now,
      ],
    });
  }

  let secondCustId;
  const secondRes = await db.execute({
    sql: "SELECT id FROM users WHERE email = 'rohan.kapoor@example.com' LIMIT 1",
    args: [],
  });
  if (secondRes.rows[0]) {
    secondCustId = secondRes.rows[0].id;
  } else {
    secondCustId = newId();
    await db.execute({
      sql: `INSERT INTO users (id, name, email, password, phone, role, addresses_json, is_active, created_at, updated_at)
            VALUES (?, 'Rohan Kapoor', 'rohan.kapoor@example.com', ?, '+91 98110 77821', 'customer', '[]', 1, ?, ?)`,
      args: [secondCustId, custPasswordHash, now, now],
    });
  }

  // Seed 3 demo orders only if no orders exist
  const orderCountRes = await db.execute('SELECT COUNT(*) AS count FROM orders');
  if (Number(orderCountRes.rows[0].count) === 0 && seededProducts.length >= 16) {
    const p1 = seededProducts[0];
    const p2 = seededProducts[6];
    const p3 = seededProducts[12];
    const p4 = seededProducts[14];

    const demoOrders = [
      {
        orderNumber: 'AVR-2026-A104F2',
        userId: custId,
        customer: { fullName: 'Ananya Mehta', email: customerEmail, phone: '+91 98201 44510' },
        shippingAddress: {
          line1: '402 Sea View Residency, Bandra West',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400050',
          country: 'India',
        },
        items: [
          { product: p3.id, name: p3.name, sku: p3.sku, image: p3.images[0]?.url || '', size: 'S', color: 'Deep Burgundy', price: p3.price, quantity: 1 },
        ],
        deliveryOption: 'express',
        paymentMethod: 'demo_card',
        paymentStatus: 'demo_authorized',
        status: 'delivered',
        pricing: { subtotal: p3.price, shippingFee: 550, taxAmount: Math.round((p3.price * 12) / 112), taxRate: 12, taxInclusive: true, total: p3.price + 550 },
        statusHistory: [
          { status: 'confirmed', note: 'Order confirmed (Demo payment).', updatedAt: now },
          { status: 'shipped', note: 'Dispatched from Mumbai atelier.', updatedAt: now },
          { status: 'delivered', note: 'Delivered to recipient.', updatedAt: now },
        ],
      },
      {
        orderNumber: 'AVR-2026-B209C8',
        userId: secondCustId,
        customer: { fullName: 'Rohan Kapoor', email: 'rohan.kapoor@example.com', phone: '+91 98110 77821' },
        shippingAddress: {
          line1: '18 Golf Links, Lutyens Zone',
          city: 'New Delhi',
          state: 'Delhi',
          postalCode: '110003',
          country: 'India',
        },
        items: [
          { product: p2.id, name: p2.name, sku: p2.sku, image: p2.images[0]?.url || '', size: 'L', color: 'Obsidian', price: p2.price, quantity: 1 },
          { product: p1.id, name: p1.name, sku: p1.sku, image: p1.images[0]?.url || '', size: 'L', color: 'Warm Ivory', price: p1.price, quantity: 1 },
        ],
        deliveryOption: 'standard',
        paymentMethod: 'demo_upi',
        paymentStatus: 'demo_authorized',
        status: 'processing',
        pricing: { subtotal: p2.price + p1.price, shippingFee: 0, taxAmount: Math.round(((p2.price + p1.price) * 12) / 112), taxRate: 12, taxInclusive: true, total: p2.price + p1.price },
        statusHistory: [
          { status: 'confirmed', note: 'Order confirmed.', updatedAt: now },
          { status: 'processing', note: 'Pressed and packed in garment archive box.', updatedAt: now },
        ],
      },
      {
        orderNumber: 'AVR-2026-C312E9',
        userId: custId,
        customer: { fullName: 'Ananya Mehta', email: customerEmail, phone: '+91 98201 44510' },
        shippingAddress: {
          line1: '402 Sea View Residency, Bandra West',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400050',
          country: 'India',
        },
        items: [
          { product: p4.id, name: p4.name, sku: p4.sku, image: p4.images[0]?.url || '', size: 'S', color: 'Warm Ivory', price: p4.price, quantity: 1 },
        ],
        deliveryOption: 'standard',
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        status: 'pending',
        pricing: { subtotal: p4.price, shippingFee: 0, taxAmount: Math.round((p4.price * 12) / 112), taxRate: 12, taxInclusive: true, total: p4.price },
        statusHistory: [{ status: 'pending', note: 'Awaiting dispatch confirmation.', updatedAt: now }],
      },
    ];

    for (const o of demoOrders) {
      await db.execute({
        sql: `INSERT OR IGNORE INTO orders (
          id, order_number, idempotency_key, user_id, customer_json, shipping_address_json,
          items_json, delivery_option, payment_method, payment_mode, payment_status, status,
          notes, pricing_json, status_history_json, created_at, updated_at
        ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, 'demo', ?, ?, '', ?, ?, ?, ?)`,
        args: [
          newId(),
          o.orderNumber,
          o.userId,
          JSON.stringify(o.customer),
          JSON.stringify(o.shippingAddress),
          JSON.stringify(o.items),
          o.deliveryOption,
          o.paymentMethod,
          o.paymentStatus,
          o.status,
          JSON.stringify(o.pricing),
          JSON.stringify(o.statusHistory),
          now,
          now,
        ],
      });
    }
  }

  // Seed 3 newsletter subscribers idempotently
  for (const email of ['maya.sharma@example.com', 'kabir.nair@example.com', 'devika.rao@example.com']) {
    await db.execute({
      sql: `INSERT OR IGNORE INTO newsletters (id, email, source, is_subscribed, created_at, updated_at)
            VALUES (?, ?, 'footer', 1, ?, ?)`,
      args: [newId(), email, now, now],
    });
  }

  return {
    categories: Object.keys(categoryMap).length,
    collections: Object.keys(collectionMap).length,
    products: seededProducts.length,
    adminEmail,
    adminAction: adminResult.action,
    customerEmail,
  };
}

export async function seedDatabaseIfEmpty() {
  const res = await getDb().execute('SELECT COUNT(*) AS count FROM products');
  if (Number(res.rows[0].count) === 0) {
    return seedDatabase({ reset: false, syncAdminPassword: false });
  }
  if (process.env.NODE_ENV !== 'production') {
    await ensureAdminAccount({ syncPassword: false });
  }
  return null;
}
