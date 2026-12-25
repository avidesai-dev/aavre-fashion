import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { connectDB, disconnectDB, getDb } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { seedDatabase, ensureAdminAccount } from '../src/seeds/seedHelper.js';

let tempDbPath;
let tempDbUrl;
let app;
let adminToken;
let customerToken;
let sampleProduct;
let createdProductId;
let createdOrderId;
let cartItemId;

describe('AAVRÉ SQLite / Turso Full-Stack Regression Tests', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    tempDbPath = path.join(os.tmpdir(), `aavre-test-${Date.now()}.db`);
    tempDbUrl = `file:${tempDbPath.replace(/\\/g, '/')}`;
    await connectDB({ url: tempDbUrl });
    await seedDatabase({ reset: true, syncAdminPassword: true });
    app = createApp();
  });

  after(async () => {
    await disconnectDB();
    for (const suffix of ['', '-wal', '-shm']) {
      const f = `${tempDbPath}${suffix}`;
      if (fs.existsSync(f)) {
        try {
          fs.unlinkSync(f);
        } catch {
          // ignore cleanup lock
        }
      }
    }
  });

  it('1. Database initializes expected SQLite tables and indexes', async () => {
    const res = await getDb().execute(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name"
    );
    const tables = res.rows.map((r) => r.name);
    for (const required of [
      'users',
      'categories',
      'collections',
      'products',
      'product_collections',
      'cart_items',
      'wishlist_items',
      'orders',
      'newsletters',
      'store_settings',
    ]) {
      assert.ok(tables.includes(required), `Missing table: ${required}`);
    }
  });

  it('2. Repeat seed is idempotent and does not duplicate records or overwrite admin password', async () => {
    const secondRun = await seedDatabase({ reset: false, syncAdminPassword: false });
    assert.equal(secondRun.adminAction, 'unchanged');

    const db = getDb();
    const counts = {};
    for (const tbl of ['products', 'categories', 'collections', 'users', 'orders', 'newsletters']) {
      const r = await db.execute(`SELECT COUNT(*) AS count FROM ${tbl}`);
      counts[tbl] = Number(r.rows[0].count);
    }
    assert.equal(counts.products, 24);
    assert.equal(counts.categories, 12);
    assert.equal(counts.collections, 4);
    assert.equal(counts.users, 3);
    assert.equal(counts.orders, 3);
    assert.equal(counts.newsletters, 3);
  });

  it('3. Customer registration and login work independently', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'SQLite QA Customer',
      email: 'sqlite.qa@example.com',
      password: 'Password123!',
      phone: '+91 90000 11111',
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.user.role, 'customer');

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'ananya@example.com',
      password: process.env.SEED_CUSTOMER_PASSWORD || 'AavreGuest@2026',
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.user.role, 'customer');
    customerToken = loginRes.body.token;
  });

  it('4. Admin login succeeds and rejects invalid credentials', async () => {
    const badRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@aavre.in', password: 'WrongPassword' });
    assert.equal(badRes.status, 401);

    const adminRes = await request(app).post('/api/auth/login').send({
      email: 'admin@aavre.in',
      password: process.env.SEED_ADMIN_PASSWORD || 'AavreAdmin@2026',
    });
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.body.user.role, 'admin');
    assert.ok(adminRes.headers['set-cookie']);
    adminToken = adminRes.body.token;
  });

  it('5. Unauthorized and customer requests to admin routes are rejected', async () => {
    const unauth = await request(app).get('/api/admin/overview');
    assert.equal(unauth.status, 401);

    const forbidden = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(forbidden.status, 403);

    const ok = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.overview.totalProducts, 24);
  });

  it('6. Product listing and details return complete hydrated records', async () => {
    const listRes = await request(app).get('/api/products?limit=40');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.products.length, 24);
    sampleProduct = listRes.body.products[0];

    const detailRes = await request(app).get(`/api/products/${sampleProduct.slug}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.product.sku, sampleProduct.sku);
    assert.ok(detailRes.body.product.category.name);
    assert.ok(Array.isArray(detailRes.body.related));
  });

  it('7. Search, sorting and filtering work accurately', async () => {
    const menRes = await request(app).get('/api/products?gender=men');
    assert.equal(menRes.status, 200);
    assert.equal(menRes.body.products.length, 12);

    const searchRes = await request(app).get('/api/products?search=Nehru&sort=price_asc');
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.body.products.length >= 1);

    const filtersRes = await request(app).get('/api/products/filters?gender=women');
    assert.equal(filtersRes.status, 200);
    assert.ok(filtersRes.body.filters.categories.length >= 6);
  });

  it('8. Cart add, update, list and remove work with variant stock validation', async () => {
    const v = sampleProduct.variants[0];
    const addRes = await request(app)
      .post('/api/cart')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: sampleProduct._id, size: v.size, color: v.color, quantity: 1 });
    assert.equal(addRes.status, 200);
    assert.equal(addRes.body.items.length, 1);
    cartItemId = addRes.body.items[0]._id;

    const updRes = await request(app)
      .put(`/api/cart/${cartItemId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quantity: 2 });
    assert.equal(updRes.status, 200);
    assert.equal(updRes.body.items[0].quantity, 2);

    const delRes = await request(app)
      .delete(`/api/cart/${cartItemId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.items.length, 0);
  });

  it('9. Wishlist toggle persists in SQLite', async () => {
    const addRes = await request(app)
      .post(`/api/wishlist/${sampleProduct._id}`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(addRes.status, 200);
    assert.equal(addRes.body.added, true);
    assert.equal(addRes.body.products.length, 1);

    const remRes = await request(app)
      .post(`/api/wishlist/${sampleProduct._id}`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(remRes.status, 200);
    assert.equal(remRes.body.added, false);
    assert.equal(remRes.body.products.length, 0);
  });

  it('10 & 11. Checkout recalculates totals server-side, decrements stock, and enforces idempotency', async () => {
    const v = sampleProduct.variants[0];
    const beforeStock = Number(v.stock);

    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customer: { fullName: 'Test Buyer', email: 'buyer@example.com', phone: '+91 98000 12345' },
        shippingAddress: { line1: '10 Test Road', city: 'Mumbai', state: 'Maharashtra', postalCode: '400001' },
        items: [{ productId: sampleProduct._id, size: v.size, color: v.color, quantity: 1, price: 1 }],
        deliveryOption: 'standard',
        paymentMethod: 'demo_card',
        idempotencyKey: 'sqlite-idem-key-001',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.order.pricing.subtotal, sampleProduct.price);
    assert.notEqual(res.body.order.pricing.subtotal, 1);
    createdOrderId = res.body.order._id;

    // Duplicate idempotency key returns existing order without creating another
    const dupRes = await request(app)
      .post('/api/orders')
      .send({
        customer: { fullName: 'Test Buyer', email: 'buyer@example.com', phone: '+91 98000 12345' },
        shippingAddress: { line1: '10 Test Road', city: 'Mumbai', state: 'Maharashtra', postalCode: '400001' },
        items: [{ productId: sampleProduct._id, size: v.size, color: v.color, quantity: 1 }],
        idempotencyKey: 'sqlite-idem-key-001',
      });
    assert.equal(dupRes.status, 200);
    assert.equal(dupRes.body.duplicate, true);
    assert.equal(dupRes.body.order._id, createdOrderId);

    // Verify variant stock decremented atomically
    const afterProd = await request(app).get(`/api/products/${sampleProduct.slug}`);
    const afterVariant = afterProd.body.product.variants.find(
      (x) => x.size === v.size && x.color === v.color
    );
    assert.equal(Number(afterVariant.stock), beforeStock - 1);
  });

  it('12. Admin order status management works', async () => {
    const res = await request(app)
      .patch(`/api/admin/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'shipped', note: 'Dispatched via courier.' });
    assert.equal(res.status, 200);
    assert.equal(res.body.order.status, 'shipped');
    assert.ok(res.body.order.statusHistory.length >= 2);
  });

  it('13. Newsletter subscription persists and handles duplicates gracefully', async () => {
    const first = await request(app)
      .post('/api/newsletter')
      .send({ email: 'sqlite.reader@example.com' });
    assert.equal(first.status, 201);

    const dup = await request(app)
      .post('/api/newsletter')
      .send({ email: 'sqlite.reader@example.com' });
    assert.equal(dup.status, 200);
  });

  it('14. Admin product CRUD works end-to-end', async () => {
    const createRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'SQLite QA Linen Jacket',
        description: 'Temporary product for CRUD regression testing.',
        gender: 'men',
        category: sampleProduct.category._id,
        price: 8900,
        sku: 'AVR-SQL-999',
        stock: 6,
        images: [{ url: '/images/men/men-nehru-jacket.jpg', alt: 'QA Jacket' }],
      });
    assert.equal(createRes.status, 201);
    createdProductId = createRes.body.product._id;

    const updateRes = await request(app)
      .put(`/api/products/${createdProductId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: 9400 });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.product.price, 9400);

    const deleteRes = await request(app)
      .delete(`/api/products/${createdProductId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(deleteRes.status, 200);
  });

  it('15. Logout clears session cookie', async () => {
    const res = await request(app).post('/api/auth/logout');
    assert.equal(res.status, 200);
    assert.ok(res.headers['set-cookie']);
  });

  it('16. Data persists across SQLite disconnect and reconnect', async () => {
    await disconnectDB();
    await connectDB({ url: tempDbUrl });
    const countRes = await getDb().execute('SELECT COUNT(*) AS count FROM products');
    assert.equal(Number(countRes.rows[0].count), 24);
    const orderRes = await getDb().execute({
      sql: 'SELECT status FROM orders WHERE id = ?',
      args: [createdOrderId],
    });
    assert.equal(orderRes.rows[0].status, 'shipped');
    const adminRepair = await ensureAdminAccount({ syncPassword: false });
    assert.equal(adminRepair.action, 'unchanged');
  });

  it('17. Production CORS allows exact Vercel origin with credentials, handles OPTIONS preflight, and rejects unapproved origins', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevClientUrl = process.env.CLIENT_URL;
    process.env.NODE_ENV = 'production';
    process.env.CLIENT_URL = '';

    try {
      const prodApp = createApp();

      // Allowed exact production origin on GET
      const okRes = await request(prodApp)
        .get('/api/products?limit=2')
        .set('Origin', 'https://aavre-fashion.vercel.app');
      assert.equal(okRes.status, 200);
      assert.equal(okRes.headers['access-control-allow-origin'], 'https://aavre-fashion.vercel.app');
      assert.equal(okRes.headers['access-control-allow-credentials'], 'true');

      // OPTIONS preflight succeeds
      const preflightRes = await request(prodApp)
        .options('/api/products')
        .set('Origin', 'https://aavre-fashion.vercel.app')
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'Content-Type, Authorization');
      assert.equal(preflightRes.status, 204);
      assert.equal(
        preflightRes.headers['access-control-allow-origin'],
        'https://aavre-fashion.vercel.app'
      );
      assert.equal(preflightRes.headers['access-control-allow-credentials'], 'true');

      // Unapproved origin rejected with 403 and no ACAO header
      const badRes = await request(prodApp)
        .get('/api/products')
        .set('Origin', 'https://evil-example.com');
      assert.equal(badRes.status, 403);
      assert.equal(badRes.headers['access-control-allow-origin'], undefined);
      assert.equal(badRes.body.message, 'Origin not allowed by CORS policy');
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      process.env.CLIENT_URL = prevClientUrl;
    }
  });
});
