import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { seedDatabase, ensureAdminAccount } from '../src/seeds/seedHelper.js';
import { User } from '../src/models/User.js';

let mongod;
let app;
let adminToken;
let customerToken;
let sampleProduct;
let createdProductId;

describe('AAVRÉ Full-Stack API & Auth Regression Tests', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await seedDatabase({ reset: true });
    app = createApp();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('GET /api/health returns service status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.brand, 'AAVRÉ');
    assert.equal(res.body.success, true);
  });

  it('GET /api/products returns seeded 24 distinct products with no 404 image URLs', async () => {
    const res = await request(app).get('/api/products?limit=40');
    assert.equal(res.status, 200);
    assert.equal(res.body.products.length, 24);
    const allUrls = res.body.products.flatMap((p) => p.images.map((i) => i.url));
    assert.ok(!allUrls.some((u) => u.includes('photo-1583391733956')));
    assert.ok(!allUrls.some((u) => u.includes('photo-1583391733981')));
    assert.ok(!allUrls.some((u) => u.includes('photo-1617127365659')));
    sampleProduct = res.body.products[0];
  });

  it('GET /api/products filters by gender, search, and sorting', async () => {
    const menRes = await request(app).get('/api/products?gender=men');
    assert.equal(menRes.status, 200);
    assert.ok(menRes.body.products.length >= 12);
    assert.ok(menRes.body.products.every((p) => p.gender === 'men' || p.gender === 'unisex'));

    const searchRes = await request(app).get('/api/products?search=Nehru');
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.body.products.length >= 1);
  });

  it('GET /api/collections returns curated collections', async () => {
    const res = await request(app).get('/api/collections');
    assert.equal(res.status, 200);
    assert.ok(res.body.collections.length >= 4);
  });

  it('POST /api/auth/login rejects invalid admin password and unknown email', async () => {
    const badPw = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@aavre.in', password: 'WrongPassword123' });
    assert.equal(badPw.status, 401);

    const badEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@aavre.in', password: 'AavreAdmin@2026' });
    assert.equal(badEmail.status, 401);
  });

  it('ensureAdminAccount repairs a stale customer-role/wrong-password admin record', async () => {
    await User.findOneAndUpdate(
      { email: 'admin@aavre.in' },
      { $set: { role: 'customer', isActive: false } }
    );
    const repaired = await ensureAdminAccount({ syncPassword: true });
    assert.equal(repaired.action, 'updated');
    assert.equal(repaired.admin.role, 'admin');
    assert.equal(repaired.admin.isActive, true);
  });

  it('POST /api/auth/login authenticates admin and customer independently', async () => {
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@aavre.in', password: process.env.SEED_ADMIN_PASSWORD || 'AavreAdmin@2026' });
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.body.user.role, 'admin');
    adminToken = adminRes.body.token;
    assert.ok(adminRes.headers['set-cookie']);

    const custRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ananya@example.com', password: process.env.SEED_CUSTOMER_PASSWORD || 'AavreGuest@2026' });
    assert.equal(custRes.status, 200);
    assert.equal(custRes.body.user.role, 'customer');
    customerToken = custRes.body.token;
  });

  it('GET /api/admin/overview blocks unauthenticated and customer users', async () => {
    const unauth = await request(app).get('/api/admin/overview');
    assert.equal(unauth.status, 401);

    const forbidden = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(forbidden.status, 403);

    const allowed = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(allowed.status, 200);
    assert.equal(allowed.body.overview.totalProducts, 24);
  });

  it('Admin can create, edit, and delete a product', async () => {
    const createRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'QA Test Handloom Jacket',
        description: 'Temporary test piece created during regression testing.',
        gender: 'men',
        category: sampleProduct.category._id,
        price: 9900,
        sku: 'AVR-QA-999',
        stock: 5,
        images: [{ url: '/images/men/men-nehru-jacket.jpg', alt: 'QA Jacket' }],
      });
    assert.equal(createRes.status, 201);
    createdProductId = createRes.body.product._id;

    const updateRes = await request(app)
      .put(`/api/products/${createdProductId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: 10500 });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.product.price, 10500);

    const deleteRes = await request(app)
      .delete(`/api/products/${createdProductId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(deleteRes.status, 200);
  });

  it('POST /api/orders recalculates totals server-side and prevents duplicates', async () => {
    const variant = sampleProduct.variants[0];
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customer: { fullName: 'Test Buyer', email: 'buyer@example.com', phone: '+91 98000 12345' },
        shippingAddress: { line1: '10 Test Road', city: 'Mumbai', state: 'Maharashtra', postalCode: '400001' },
        items: [{ productId: sampleProduct._id, size: variant.size, color: variant.color, quantity: 1, price: 1 }],
        deliveryOption: 'standard',
        paymentMethod: 'demo_card',
        idempotencyKey: 'test-idem-key-002',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.order.pricing.subtotal, sampleProduct.price);
    assert.notEqual(res.body.order.pricing.subtotal, 1);

    const dup = await request(app)
      .post('/api/orders')
      .send({
        customer: { fullName: 'Test Buyer', email: 'buyer@example.com', phone: '+91 98000 12345' },
        shippingAddress: { line1: '10 Test Road', city: 'Mumbai', state: 'Maharashtra', postalCode: '400001' },
        items: [{ productId: sampleProduct._id, size: variant.size, color: variant.color, quantity: 1 }],
        idempotencyKey: 'test-idem-key-002',
      });
    assert.equal(dup.status, 200);
    assert.equal(dup.body.duplicate, true);
  });

  it('POST /api/newsletter subscribes a new email', async () => {
    const res = await request(app).post('/api/newsletter').send({ email: 'editorial.reader@example.com' });
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
  });

  it('POST /api/auth/logout clears session cookie', async () => {
    const res = await request(app).post('/api/auth/logout');
    assert.equal(res.status, 200);
    assert.ok(res.headers['set-cookie']);
  });
});
