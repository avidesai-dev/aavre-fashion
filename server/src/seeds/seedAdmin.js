import { connectDB, disconnectDB } from '../config/db.js';
import { ensureAdminAccount, getSeedCredentials } from './seedHelper.js';

async function run() {
  await connectDB({ allowMemoryFallback: false });
  const result = await ensureAdminAccount({ syncPassword: true });
  const { adminEmail } = getSeedCredentials();
  console.log(`Admin account check complete (${result.action}): ${adminEmail}`);
  await disconnectDB();
}

run().catch(async (err) => {
  console.error('Admin seed failed:', err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
