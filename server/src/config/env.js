import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';
const cookieSecure = process.env.COOKIE_SECURE === 'true' || isProd;

export const env = {
  nodeEnv,
  isProd,
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/aavre',
  useMemoryDb: !isProd && process.env.USE_MEMORY_DB === 'true',
  jwtSecret:
    process.env.JWT_SECRET ||
    (isProd ? '' : 'aavre_dev_secret_change_in_production_2026'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieSecure,
  cookieSameSite: process.env.COOKIE_SAME_SITE || (isProd && cookieSecure ? 'none' : 'lax'),
  paymentMode: process.env.PAYMENT_MODE || 'demo',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
};

export function validateEnv() {
  if (env.isProd && (!env.jwtSecret || env.jwtSecret.length < 32)) {
    throw new Error('JWT_SECRET must be set to at least 32 characters in production.');
  }
  if (env.isProd && !process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be configured in production.');
  }
}
