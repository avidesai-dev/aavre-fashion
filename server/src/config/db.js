import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createClient } from '@libsql/client';
import { env } from './env.js';
import { SCHEMA_STATEMENTS } from './schema.js';

let client = null;
let currentUrl = null;

export function newId() {
  return crypto.randomBytes(12).toString('hex');
}

export function nowIso() {
  return new Date().toISOString();
}

export function parseJson(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function toBool(value) {
  return value === 1 || value === true || value === '1';
}

export function fromBool(value) {
  return value ? 1 : 0;
}

function ensureLocalDir(url) {
  if (!url.startsWith('file:') || url === 'file::memory:') return;
  const rawPath = url.slice(5);
  const dir = path.dirname(rawPath);
  if (dir && !fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function sanitizeDbError(err) {
  const raw = String(err?.message || 'Unknown database error');
  return raw
    .replace(/libsql:\/\/[^\s'"`]+/gi, '[REDACTED_DB_URL]')
    .replace(/(authToken|token|password|pwd)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]');
}

export async function connectDB({ url = env.databaseUrl, authToken = env.databaseAuthToken } = {}) {
  try {
    ensureLocalDir(url);
    client = createClient({
      url,
      ...(authToken ? { authToken } : {}),
    });
    currentUrl = url;

    // Enable foreign key constraints
    await client.execute('PRAGMA foreign_keys = ON');

    // Run idempotent schema migrations
    for (const stmt of SCHEMA_STATEMENTS) {
      await client.execute(stmt);
    }

    const isRemote = url.startsWith('libsql://') || url.startsWith('https://');
    console.log(`Database connected (${isRemote ? 'Turso remote' : 'local SQLite'})`);
    return { isRemote, url: isRemote ? 'turso' : url };
  } catch (err) {
    console.error(`Database connection failed: ${sanitizeDbError(err)}`);
    throw err;
  }
}

export function getDb() {
  if (!client) {
    throw new Error('Database is not initialized. Call connectDB() first.');
  }
  return client;
}

export function getCurrentDbUrl() {
  return currentUrl;
}

export async function disconnectDB() {
  if (client) {
    client.close();
    client = null;
    currentUrl = null;
  }
}
