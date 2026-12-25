import { AUTH_COOKIE_NAME, verifyToken } from '../utils/jwt.js';
import { ApiError } from '../utils/apiError.js';
import { getDb, toBool } from '../config/db.js';
import { serializeUser } from '../db/serializers.js';

function extractToken(req) {
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function authenticate(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please sign in.'));
    }
    const decoded = verifyToken(token);
    const db = getDb();
    const result = await db.execute({
      sql: 'SELECT * FROM users WHERE id = ? LIMIT 1',
      args: [decoded.sub],
    });
    const row = result.rows[0];
    if (!row || !toBool(row.is_active)) {
      return next(new ApiError(401, 'Invalid or inactive account session.'));
    }
    req.user = serializeUser(row);
    next();
  } catch {
    next(new ApiError(401, 'Your session has expired. Please sign in again.'));
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) return next();
    const decoded = verifyToken(token);
    const db = getDb();
    const result = await db.execute({
      sql: 'SELECT * FROM users WHERE id = ? LIMIT 1',
      args: [decoded.sub],
    });
    const row = result.rows[0];
    if (row && toBool(row.is_active)) {
      req.user = serializeUser(row);
    }
  } catch {
    // Ignore invalid token for optional auth
  }
  next();
}

export function requireAdmin(req, _res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }
  if (req.user.role !== 'admin') {
    return next(new ApiError(403, 'Administrator access required.'));
  }
  next();
}
