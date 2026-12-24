import mongoose from 'mongoose';

const collectionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    tagline: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    season: { type: String, trim: true, default: 'Autumn / Winter 2026' },
    bannerImage: { type: String, trim: true, default: '' },
    cardImage: { type: String, trim: true, default: '' },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Collection = mongoose.model('Collection', collectionSchema);
