import { env, validateEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { seedDatabaseIfEmpty, ensureAdminAccount } from './seeds/seedHelper.js';

async function bootstrap() {
  validateEnv();
  const { usingMemoryDb } = await connectDB({
    allowMemoryFallback: env.useMemoryDb || !env.isProd,
  });

  if (usingMemoryDb) {
    console.log('Seeding fresh in-memory database with AAVRÉ demonstration catalogue...');
    await seedDatabaseIfEmpty();
  } else if (!env.isProd) {
    // Ensure a valid local development admin account exists even if DB was partially seeded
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
  console.error('Failed to start AAVRÉ server:', err);
  process.exit(1);
});
