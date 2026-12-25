import { getDb, newId, nowIso, parseJson, toBool } from '../config/db.js';
import { DEFAULT_SETTINGS } from '../seeds/sampleData.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email, source = 'footer' } = req.body;
  const normalized = email.toLowerCase().trim();
  const db = getDb();

  const existing = await db.execute({
    sql: 'SELECT id, is_subscribed FROM newsletters WHERE email = ? LIMIT 1',
    args: [normalized],
  });
  if (existing.rows[0]) {
    if (!toBool(existing.rows[0].is_subscribed)) {
      await db.execute({
        sql: 'UPDATE newsletters SET is_subscribed = 1, updated_at = ? WHERE id = ?',
        args: [nowIso(), existing.rows[0].id],
      });
    }
    return res.json({
      success: true,
      message: 'You are already subscribed to the AAVRÉ journal.',
    });
  }

  const now = nowIso();
  await db.execute({
    sql: `INSERT INTO newsletters (id, email, source, is_subscribed, created_at, updated_at)
          VALUES (?, ?, ?, 1, ?, ?)`,
    args: [newId(), normalized, source, now, now],
  });

  res.status(201).json({
    success: true,
    message: 'Welcome to AAVRÉ. You have been added to our private list.',
  });
});

export const getPublicSettings = asyncHandler(async (_req, res) => {
  const db = getDb();
  const result = await db.execute({
    sql: "SELECT data_json FROM store_settings WHERE key = 'default' LIMIT 1",
    args: [],
  });
  if (!result.rows[0]) {
    await db.execute({
      sql: `INSERT OR IGNORE INTO store_settings (key, data_json, updated_at) VALUES ('default', ?, ?)`,
      args: [JSON.stringify(DEFAULT_SETTINGS), nowIso()],
    });
    return res.json({ success: true, settings: DEFAULT_SETTINGS });
  }
  res.json({ success: true, settings: parseJson(result.rows[0].data_json, DEFAULT_SETTINGS) });
});
