import { createContext, useContext, useEffect, useState } from 'react';
import { publicApi } from '../services/api';

const fallbackSettings = {
  storeName: 'AAVRÉ',
  tagline: 'CONTEMPORARY INDIAN WARDROBE',
  announcementBar: {
    enabled: true,
    text: 'Complimentary Express Shipping on orders above ₹5,000 across India — Autumn / Winter Edit now live',
  },
  contact: {
    email: 'concierge@aavre.in',
    phone: '+91 22 4890 1240',
    address: '14 Kala Ghoda Lane, Fort, Mumbai 400001, India',
    hours: 'Monday – Saturday, 10:30 AM – 7:30 PM IST',
  },
  shipping: {
    freeThreshold: 5000,
    standardFee: 250,
    expressFee: 550,
    standardEta: '4–6 business days',
    expressEta: '1–2 business days',
  },
  tax: {
    ratePercent: 12,
    inclusive: true,
  },
  homepage: {
    heroEyebrow: 'AUTUMN / WINTER 2026',
    heroTitle: 'Quiet Form, Modern Heritage.',
    heroSubtitle:
      'Architectural silhouettes crafted in handloom khadi, raw mulberry silk, and fine linen. Designed in Mumbai for a global contemporary wardrobe.',
    heroImage: '/images/campaigns/hero-campaign.jpg',
    promoEyebrow: 'SEASONAL CAMPAIGN',
    promoTitle: 'The Deccan Evening Edit',
    promoSubtitle:
      'Structured achkans, fluid draped saree-gowns, and tonal textiles woven for unhurried nights.',
    promoImage: '/images/campaigns/seasonal-campaign.jpg',
    promoCtaText: 'Explore the Edit',
    promoCtaLink: '/collections/deccan-evening',
  },
};

const SettingsContext = createContext({ settings: fallbackSettings, refreshSettings: () => {} });

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(fallbackSettings);

  const refreshSettings = async () => {
    try {
      const data = await publicApi.settings();
      if (data.settings) setSettings({ ...fallbackSettings, ...data.settings });
    } catch {
      // Keep fallback settings if backend hasn't booted yet
    }
  };

  useEffect(() => {
    refreshSettings();
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
