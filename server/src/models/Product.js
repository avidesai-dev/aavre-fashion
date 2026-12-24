import mongoose from 'mongoose';

const variantStockSchema = new mongoose.Schema(
  {
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
    skuSuffix: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    alt: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const productColorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    hex: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true, index: 'text' },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    subtitle: { type: String, trim: true, default: '' },
    description: { type: String, required: true, trim: true },
    fabricDetails: { type: String, trim: true, default: '' },
    careInstructions: {
      type: [String],
      default: ['Dry clean recommended', 'Cool iron inside out', 'Store in breathable garment bag'],
    },
    fitNotes: { type: String, trim: true, default: 'Relaxed contemporary fit.' },
    gender: {
      type: String,
      enum: ['men', 'women', 'unisex'],
      required: true,
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    collections: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Collection',
      },
    ],
    price: { type: Number, required: true, min: 0, index: true },
    originalPrice: { type: Number, min: 0, default: null },
    images: {
      type: [productImageSchema],
      validate: [(v) => v.length > 0, 'At least one product image is required'],
    },
    sizes: {
      type: [String],
      default: ['S', 'M', 'L', 'XL'],
    },
    colors: {
      type: [productColorSchema],
      default: [],
    },
    variants: {
      type: [variantStockSchema],
      default: [],
    },
    sku: { type: String, required: true, unique: true, trim: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
    isFeatured: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false, index: true },
    isBestseller: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    tags: [{ type: String, trim: true, lowercase: true }],
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', subtitle: 'text', tags: 'text' });

productSchema.pre('save', function syncStock(next) {
  if (this.variants && this.variants.length > 0) {
    this.stock = this.variants.reduce((total, v) => total + Math.max(0, Number(v.stock) || 0), 0);
  }
  next();
});

export const Product = mongoose.model('Product', productSchema);
