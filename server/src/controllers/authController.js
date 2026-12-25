import bcrypt from 'bcryptjs';
import { getDb, newId, nowIso, toBool } from '../config/db.js';
import { serializeUser } from '../db/serializers.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/jwt.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  const normalized = email.toLowerCase().trim();
  const db = getDb();

  const existing = await db.execute({
    sql: 'SELECT id FROM users WHERE email = ? LIMIT 1',
    args: [normalized],
  });
  if (existing.rows.length > 0) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const hash = await bcrypt.hash(password, 12);
  const id = newId();
  const now = nowIso();

  // Always force role to 'customer' on public registration
  await db.execute({
    sql: `INSERT INTO users (id, name, email, password, phone, role, addresses_json, is_active, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, 'customer', '[]', 1, ?, ?)`,
    args: [id, name.trim(), normalized, hash, phone || '', now, now],
  });

  const created = await db.execute({ sql: 'SELECT * FROM users WHERE id = ?', args: [id] });
  const user = serializeUser(created.rows[0]);
  const token = signToken(user);
  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalized = email.toLowerCase().trim();
  const db = getDb();

  const result = await db.execute({
    sql: 'SELECT * FROM users WHERE email = ? LIMIT 1',
    args: [normalized],
  });
  const row = result.rows[0];
  if (!row || !toBool(row.is_active)) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await bcrypt.compare(password, row.password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const user = serializeUser(row);
  const token = signToken(user);
  setAuthCookie(res, token);

  res.json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user,
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Signed out successfully.' });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, addresses } = req.body;
  const db = getDb();
  const existing = await db.execute({
    sql: 'SELECT * FROM users WHERE id = ? LIMIT 1',
    args: [req.user._id],
  });
  const row = existing.rows[0];
  if (!row) throw new ApiError(404, 'User not found.');

  const nextName = name !== undefined ? name.trim() : row.name;
  const nextPhone = phone !== undefined ? phone : row.phone;
  const nextAddresses = Array.isArray(addresses) ? JSON.stringify(addresses) : row.addresses_json;

  await db.execute({
    sql: 'UPDATE users SET name = ?, phone = ?, addresses_json = ?, updated_at = ? WHERE id = ?',
    args: [nextName, nextPhone, nextAddresses, nowIso(), req.user._id],
  });

  const updated = await db.execute({ sql: 'SELECT * FROM users WHERE id = ?', args: [req.user._id] });
  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: serializeUser(updated.rows[0]),
  });
});

export const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const db = getDb();
  const existing = await db.execute({
    sql: 'SELECT * FROM users WHERE id = ? LIMIT 1',
    args: [req.user._id],
  });
  const row = existing.rows[0];
  if (!row) throw new ApiError(404, 'User not found.');

  const isMatch = await bcrypt.compare(currentPassword, row.password);
  if (!isMatch) throw new ApiError(400, 'Current password is incorrect.');

  const hash = await bcrypt.hash(newPassword, 12);
  await db.execute({
    sql: 'UPDATE users SET password = ?, updated_at = ? WHERE id = ?',
    args: [hash, nowIso(), req.user._id],
  });

  const token = signToken(serializeUser(row));
  setAuthCookie(res, token);

  res.json({ success: true, message: 'Password updated successfully.' });
});
