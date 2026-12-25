import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabase } from './seedHelper.js';

async function run() {
  const shouldReset = process.argv.includes('--reset');
  await connectDB({ allowMemoryFallback: false });
  // Never overwrite existing admin passwords during a regular seed (use seed:admin explicitly if needed)
  const result = await seedDatabase({ reset: shouldReset, syncAdminPassword: false });
  console.log('AAVRÉ database seeded successfully:', result);
  await disconnectDB();
}

run().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
