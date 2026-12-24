/**
 * Server-side order totals calculation.
 * Never trust prices, discounts, shipping, or totals sent from the client.
 */
export function calculateOrderTotals(items, deliveryOption = 'standard', settings = null) {
  const freeShippingThreshold = settings?.shipping?.freeThreshold ?? 5000;
  const standardFee = settings?.shipping?.standardFee ?? 250;
  const expressFee = settings?.shipping?.expressFee ?? 550;
  const taxRate = settings?.tax?.ratePercent ?? 12; // GST 12% typical apparel
  const taxInclusive = settings?.tax?.inclusive ?? true;

  const subtotal = items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);

  let shippingFee = 0;
  if (deliveryOption === 'express') {
    shippingFee = expressFee;
  } else {
    shippingFee = subtotal >= freeShippingThreshold ? 0 : standardFee;
  }

  let taxAmount = 0;
  let total = 0;

  if (taxInclusive) {
    // GST already included in product retail prices
    taxAmount = Math.round((subtotal * taxRate) / (100 + taxRate));
    total = subtotal + shippingFee;
  } else {
    taxAmount = Math.round((subtotal * taxRate) / 100);
    total = subtotal + taxAmount + shippingFee;
  }

  return {
    subtotal,
    shippingFee,
    taxAmount,
    taxRate,
    taxInclusive,
    total,
  };
}
