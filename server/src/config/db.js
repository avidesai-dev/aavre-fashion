import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

export async function connectDB({ allowMemoryFallback = env.useMemoryDb } = {}) {
  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: allowMemoryFallback ? 3000 : 10000,
    });
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
    return { usingMemoryDb: false };
  } catch (err) {
    if (!allowMemoryFallback || env.isProd) {
      throw err;
    }
    console.warn('Local MongoDB unavailable; starting in-memory MongoDB for local development...');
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
