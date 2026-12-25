import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';
const cookieSecure = process.env.COOKIE_SECURE === 'true' || isProd;

const defaultLocalDbUrl = `file:${path.resolve(__dirname, '../../data/aavre.db').replace(/\\/g, '/')}`;

export const env = {
  nodeEnv,
  isProd,
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  databaseUrl: process.env.TURSO_DATABASE_URL || process.env.SQLITE_DATABASE_URL || defaultLocalDbUrl,
  databaseAuthToken: process.env.TURSO_AUTH_TOKEN || '',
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
  if (env.isProd) {
    if (!env.jwtSecret || env.jwtSecret.length < 32) {
      throw new Error('JWT_SECRET must be set to at least 32 characters in production.');
    }
    const dbUrl = process.env.TURSO_DATABASE_URL || '';
    if (!dbUrl || (!dbUrl.startsWith('libsql://') && !dbUrl.startsWith('https://'))) {
      throw new Error(
        'TURSO_DATABASE_URL must be configured as a hosted Turso URL (libsql:// or https://) in production. Local SQLite files are not permitted on ephemeral production hosts.'
      );
    }
    if (!process.env.TURSO_AUTH_TOKEN) {
      throw new Error('TURSO_AUTH_TOKEN must be configured in production.');
    }
  }
}
