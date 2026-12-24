import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Collection } from '../models/Collection.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { Newsletter } from '../models/Newsletter.js';
import { StoreSettings } from '../models/StoreSettings.js';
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
 * If an account with adminEmail already exists with a stale role or password (in dev/seed mode),
 * it promotes/syncs the role and password so local admin login always works reliably.
 */
export async function ensureAdminAccount({ syncPassword = false } = {}) {
  const { adminName, adminEmail, adminPassword } = getSeedCredentials();
  let admin = await User.findOne({ email: adminEmail }).select('+password');

  if (!admin) {
    admin = await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      phone: '+91 22 4890 1240',
      role: 'admin',
      isActive: true,
    });
    return { admin, action: 'created' };
  }

  let changed = false;
  if (admin.role !== 'admin') {
    admin.role = 'admin';
    changed = true;
  }
  if (!admin.isActive) {
    admin.isActive = true;
    changed = true;
  }
  if (syncPassword) {
    const matches = await admin.comparePassword(adminPassword);
    if (!matches) {
      admin.password = adminPassword;
      changed = true;
    }
  }
  if (changed) {
    await admin.save();
    return { admin, action: 'updated' };
  }
  return { admin, action: 'unchanged' };
}

export async function seedDatabase({ reset = false, syncAdminPassword = true } = {}) {
  if (reset) {
    await Promise.all([
      Category.deleteMany({}),
      Collection.deleteMany({}),
      Product.deleteMany({}),
      StoreSettings.deleteMany({}),
    ]);
  }

  // Upsert store settings
  await StoreSettings.findOneAndUpdate(
    { key: 'default' },
    reset ? { $set: DEFAULT_SETTINGS } : { $setOnInsert: DEFAULT_SETTINGS },
    { upsert: true, new: true }
  );

  // Upsert categories
  const categoryMap = {};
  for (const cat of CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $set: cat },
      { upsert: true, new: true }
    );
    categoryMap[cat.slug] = doc._id;
  }

  // Upsert collections
  const collectionMap = {};
  for (const col of COLLECTIONS) {
    const doc = await Collection.findOneAndUpdate(
      { slug: col.slug },
      { $set: col },
      { upsert: true, new: true }
    );
    collectionMap[col.slug] = doc._id;
  }

  // Upsert 24 products (refresh images & details on reset)
  const productsData = buildProducts(categoryMap, collectionMap);
  const seededProducts = [];
  for (const item of productsData) {
    const existing = await Product.findOne({ sku: item.sku });
    if (existing) {
      if (reset) {
        Object.assign(existing, item);
        await existing.save();
      }
      seededProducts.push(existing);
    } else {
      const created = await Product.create(item);
      seededProducts.push(created);
    }
  }

  // Ensure admin account exists and matches local env credentials when seeding
  const { adminEmail, customerEmail, customerPassword } = getSeedCredentials();
  const adminResult = await ensureAdminAccount({
    syncPassword: syncAdminPassword && process.env.NODE_ENV !== 'production',
  });

  // Ensure demo customers exist
  let customer = await User.findOne({ email: customerEmail });
  if (!customer) {
    customer = await User.create({
      name: 'Ananya Mehta',
      email: customerEmail,
      password: customerPassword,
      phone: '+91 98201 44510',
      role: 'customer',
      addresses: [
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
      ],
    });
  }

  let secondCustomer = await User.findOne({ email: 'rohan.kapoor@example.com' });
  if (!secondCustomer) {
    secondCustomer = await User.create({
      name: 'Rohan Kapoor',
      email: 'rohan.kapoor@example.com',
      password: customerPassword,
      phone: '+91 98110 77821',
      role: 'customer',
    });
  }

  // Seed sample orders if none exist
  const orderCount = await Order.countDocuments();
  if (orderCount === 0 && seededProducts.length >= 16) {
    const p1 = seededProducts[0]; // Kora Khadi Shirt
    const p2 = seededProducts[6]; // Vihaan Nehru Jacket
    const p3 = seededProducts[12]; // Madurai Silk Dress
    const p4 = seededProducts[14]; // Chanderi Organza Set

    await Order.create([
      {
        orderNumber: 'AVR-2026-A104F2',
        user: customer._id,
        customer: {
          fullName: customer.name,
          email: customer.email,
          phone: customer.phone,
        },
        shippingAddress: {
          line1: '402 Sea View Residency, Bandra West',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400050',
          country: 'India',
        },
        items: [
          {
            product: p3._id,
            name: p3.name,
            sku: p3.sku,
            image: p3.images[0]?.url || '',
            size: 'S',
            color: 'Deep Burgundy',
            price: p3.price,
            quantity: 1,
          },
        ],
        deliveryOption: 'express',
        paymentMethod: 'demo_card',
        paymentMode: 'demo',
        paymentStatus: 'demo_authorized',
        status: 'delivered',
        pricing: {
          subtotal: p3.price,
          shippingFee: 550,
          taxAmount: Math.round((p3.price * 12) / 112),
          taxRate: 12,
          taxInclusive: true,
          total: p3.price + 550,
        },
        statusHistory: [
          { status: 'confirmed', note: 'Order confirmed (Demo payment).' },
          { status: 'shipped', note: 'Dispatched from Mumbai atelier.' },
          { status: 'delivered', note: 'Delivered to recipient.' },
        ],
      },
      {
        orderNumber: 'AVR-2026-B209C8',
        user: secondCustomer._id,
        customer: {
          fullName: secondCustomer.name,
          email: secondCustomer.email,
          phone: secondCustomer.phone,
        },
        shippingAddress: {
          line1: '18 Golf Links, Lutyens Zone',
          city: 'New Delhi',
          state: 'Delhi',
          postalCode: '110003',
          country: 'India',
        },
        items: [
          {
            product: p2._id,
            name: p2.name,
            sku: p2.sku,
            image: p2.images[0]?.url || '',
            size: 'L',
            color: 'Obsidian',
            price: p2.price,
            quantity: 1,
          },
          {
            product: p1._id,
            name: p1.name,
            sku: p1.sku,
            image: p1.images[0]?.url || '',
            size: 'L',
            color: 'Warm Ivory',
            price: p1.price,
            quantity: 1,
          },
        ],
        deliveryOption: 'standard',
        paymentMethod: 'demo_upi',
        paymentMode: 'demo',
        paymentStatus: 'demo_authorized',
        status: 'processing',
        pricing: {
          subtotal: p2.price + p1.price,
          shippingFee: 0,
          taxAmount: Math.round(((p2.price + p1.price) * 12) / 112),
          taxRate: 12,
          taxInclusive: true,
          total: p2.price + p1.price,
        },
        statusHistory: [
          { status: 'confirmed', note: 'Order confirmed.' },
          { status: 'processing', note: 'Pressed and packed in garment archive box.' },
        ],
      },
      {
        orderNumber: 'AVR-2026-C312E9',
        user: customer._id,
        customer: {
          fullName: customer.name,
          email: customer.email,
          phone: customer.phone,
        },
        shippingAddress: {
          line1: '402 Sea View Residency, Bandra West',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400050',
          country: 'India',
        },
        items: [
          {
            product: p4._id,
            name: p4.name,
            sku: p4.sku,
            image: p4.images[0]?.url || '',
            size: 'S',
            color: 'Warm Ivory',
            price: p4.price,
            quantity: 1,
          },
        ],
        deliveryOption: 'standard',
        paymentMethod: 'cod',
        paymentMode: 'demo',
        paymentStatus: 'pending',
        status: 'pending',
        pricing: {
          subtotal: p4.price,
          shippingFee: 0,
          taxAmount: Math.round((p4.price * 12) / 112),
          taxRate: 12,
          taxInclusive: true,
          total: p4.price,
        },
        statusHistory: [{ status: 'pending', note: 'Awaiting dispatch confirmation.' }],
      },
    ]);
  }

  // Seed newsletter subscribers
  const subEmails = ['maya.sharma@example.com', 'kabir.nair@example.com', 'devika.rao@example.com'];
  for (const email of subEmails) {
    await Newsletter.findOneAndUpdate(
      { email },
      { $setOnInsert: { email, source: 'footer', isSubscribed: true } },
      { upsert: true }
    );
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
  const count = await Product.countDocuments();
  if (count === 0) {
    return seedDatabase({ reset: false, syncAdminPassword: true });
  }
  // Always ensure admin account exists in development even if products are already present
  if (process.env.NODE_ENV !== 'production') {
    await ensureAdminAccount({ syncPassword: false });
  }
  return null;
}
