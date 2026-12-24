import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabase } from './seedHelper.js';

async function run() {
  const shouldReset = process.argv.includes('--reset');
  await connectDB({ allowMemoryFallback: false });
  const result = await seedDatabase({ reset: shouldReset });
  console.log('AAVRÉ database seeded successfully:', result);
  await disconnectDB();
}

run().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
