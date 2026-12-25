import { ApiError } from '../utils/apiError.js';
import { env } from '../config/env.js';

export function notFound(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  const details = err.details || null;

  const msg = String(err?.message || '');
  if (msg.includes('UNIQUE constraint failed') || err?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    statusCode = 409;
    message = 'A record with that unique value already exists.';
  } else if (
    msg.includes('FOREIGN KEY constraint failed') ||
    msg.includes('CHECK constraint failed') ||
    err?.code === 'SQLITE_CONSTRAINT'
  ) {
    statusCode = 400;
    message = 'Invalid reference or constraint violation.';
  }

  if (statusCode >= 500 && env.isProd) {
    message = 'Something went wrong on our end. Please try again later.';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
    ...(!env.isProd && statusCode >= 500 ? { stack: err.stack } : {}),
  });
}
