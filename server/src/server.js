import { env, validateEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { seedDatabaseIfEmpty, ensureAdminAccount } from './seeds/seedHelper.js';

async function bootstrap() {
  validateEnv();
  const { isRemote } = await connectDB();

  if (!env.isProd && !isRemote) {
    // Convenient first-boot seeding for local SQLite development
    const seeded = await seedDatabaseIfEmpty();
    if (seeded) {
      console.log('Initialized local SQLite catalogue:', seeded);
    }
  } else if (!env.isProd) {
    const result = await ensureAdminAccount({ syncPassword: false });
    if (result.action !== 'unchanged') {
      console.log(`Development admin account ${result.action}: ${result.admin.email}`);
    }
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`AAVRÉ API running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start AAVRÉ server:', err.message);
  process.exit(1);
});
