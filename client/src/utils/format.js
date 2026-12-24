export function formatINR(amount) {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(dateString));
}

export function getDiscountPercent(price, originalPrice) {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export function getRecentlyViewed() {
  try {
    const raw = localStorage.getItem('aavre_recent');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function pushRecentlyViewed(product) {
  if (!product?._id) return;
  try {
    const current = getRecentlyViewed().filter((p) => p._id !== product._id);
    const snapshot = {
      _id: product._id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      originalPrice: product.originalPrice,
      images: product.images?.slice(0, 1) || [],
      category: product.category ? { name: product.category.name, slug: product.category.slug } : null,
      colors: product.colors || [],
      sizes: product.sizes || [],
    };
    const next = [snapshot, ...current].slice(0, 6);
    localStorage.setItem('aavre_recent', JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
}

export const ORDER_STATUS_STYLES = {
  pending: 'bg-sand/15 text-obsidian border-sand/40',
  confirmed: 'bg-obsidian/10 text-obsidian border-obsidian/25',
  processing: 'bg-sand/25 text-obsidian border-sand/50',
  shipped: 'bg-burgundy/10 text-burgundy border-burgundy/30',
  delivered: 'bg-emerald-900/10 text-emerald-900 border-emerald-900/25',
  cancelled: 'bg-red-900/10 text-red-900 border-red-900/25',
};
