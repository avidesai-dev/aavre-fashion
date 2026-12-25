import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabase } from './seedHelper.js';

async function run() {
  const shouldReset = process.argv.includes('--reset');
  await connectDB();
  // Never overwrite existing admin passwords during ordinary seeding (use seed:admin explicitly)
  const result = await seedDatabase({ reset: shouldReset, syncAdminPassword: false });
  console.log('AAVRÉ SQLite database seeded successfully:', result);
  await disconnectDB();
}

run().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
