import mongoose from 'mongoose';

const storeSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'default' },
    storeName: { type: String, default: 'AAVRÉ' },
    tagline: { type: String, default: 'CONTEMPORARY INDIAN WARDROBE' },
    announcementBar: {
      enabled: { type: Boolean, default: true },
      text: {
        type: String,
        default: 'Complimentary Express Shipping on orders above ₹5,000 across India — Autumn / Winter Edit now live',
      },
    },
    contact: {
      email: { type: String, default: 'concierge@aavre.in' },
      phone: { type: String, default: '+91 22 4890 1240' },
      address: { type: String, default: '14 Kala Ghoda Lane, Fort, Mumbai 400001, India' },
      hours: { type: String, default: 'Monday – Saturday, 10:30 AM – 7:30 PM IST' },
    },
    shipping: {
      freeThreshold: { type: Number, default: 5000 },
      standardFee: { type: Number, default: 250 },
      expressFee: { type: Number, default: 550 },
      standardEta: { type: String, default: '4–6 business days' },
      expressEta: { type: String, default: '1–2 business days' },
    },
    tax: {
      ratePercent: { type: Number, default: 12 },
      inclusive: { type: Boolean, default: true },
      gstin: { type: String, default: '27AABCA1234F1Z5 (Demo)' },
    },
    homepage: {
      heroEyebrow: { type: String, default: 'AUTUMN / WINTER 2026' },
      heroTitle: { type: String, default: 'Quiet Form, Modern Heritage.' },
      heroSubtitle: {
        type: String,
        default:
          'Architectural silhouettes crafted in handloom khadi, raw mulberry silk, and fine linen. Designed in Mumbai for a global contemporary wardrobe.',
      },
      heroImage: {
        type: String,
        default: '',
      },
      promoEyebrow: { type: String, default: 'SEASONAL CAMPAIGN' },
      promoTitle: { type: String, default: 'The Deccan Evening Edit' },
      promoSubtitle: {
        type: String,
        default: 'Structured achkans, fluid draped gowns, and tonal textiles woven for unhurried nights.',
      },
      promoImage: {
        type: String,
        default: '',
      },
      promoCtaText: { type: String, default: 'Explore the Edit' },
      promoCtaLink: { type: String, default: '/collections/deccan-evening' },
    },
    aboutBlurb: {
      type: String,
      default:
        'Founded as an independent contemporary Indian wardrobe house, AAVRÉ bridges heirloom weaving clusters with disciplined architectural tailoring.',
    },
  },
  { timestamps: true }
);

export const StoreSettings = mongoose.model('StoreSettings', storeSettingsSchema);
