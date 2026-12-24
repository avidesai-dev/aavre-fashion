import { Newsletter } from '../models/Newsletter.js';
import { StoreSettings } from '../models/StoreSettings.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email, source = 'footer' } = req.body;
  const normalized = email.toLowerCase().trim();

  const existing = await Newsletter.findOne({ email: normalized });
  if (existing) {
    if (!existing.isSubscribed) {
      existing.isSubscribed = true;
      await existing.save();
    }
    return res.json({
      success: true,
      message: 'You are already subscribed to the AAVRÉ journal.',
    });
  }

  await Newsletter.create({ email: normalized, source });
  res.status(201).json({
    success: true,
    message: 'Welcome to AAVRÉ. You have been added to our private list.',
  });
});

export const getPublicSettings = asyncHandler(async (_req, res) => {
  let settings = await StoreSettings.findOne({ key: 'default' }).lean();
  if (!settings) {
    settings = await StoreSettings.create({ key: 'default' });
  }
  res.json({ success: true, settings });
});
