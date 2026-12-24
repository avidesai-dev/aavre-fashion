import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

function sanitizeMongoError(err) {
  const raw = String(err?.message || 'Unknown connection error');
  return raw
    .replace(/mongodb(\+srv)?:\/\/[^\s'"`]+/gi, '[REDACTED_MONGODB_URI]')
    .replace(/(password|pwd|pass)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]');
}

export async function connectDB({ allowMemoryFallback = env.useMemoryDb } = {}) {
  mongoose.set('strictQuery', true);

  const isAtlasUri = env.mongodbUri.startsWith('mongodb+srv://');
  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: isAtlasUri || !allowMemoryFallback ? 10000 : 3000,
    });
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
    return { usingMemoryDb: false };
  } catch (err) {
    const details = [err?.name, err?.code].filter(Boolean).join(' / ');
    const safeMessage = sanitizeMongoError(err);
    const reason = details ? `${details}: ${safeMessage}` : safeMessage;

    if (!allowMemoryFallback || env.isProd) {
      console.error(`MongoDB connection failed (${reason})`);
      throw err;
    }

    console.warn(`MongoDB connection failed (${reason})`);
    console.warn('Starting in-memory MongoDB for local development...');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const uri = memoryServer.getUri();
    await mongoose.connect(uri);
    console.log('In-memory MongoDB connected (data resets on server restart).');
    return { usingMemoryDb: true };
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
