import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useDocumentMeta } from '../utils/seo';
import { formatINR } from '../utils/format';
import { SafeImage } from '../components/ui/SafeImage';

export function CartPage() {
  useDocumentMeta({ title: 'Shopping Bag' });
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const { settings } = useSettings();

  const freeThreshold = settings.shipping?.freeThreshold ?? 5000;
  const standardFee = settings.shipping?.standardFee ?? 250;
  const shippingFee = subtotal >= freeThreshold ? 0 : standardFee;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);
  const total = subtotal + shippingFee;

  if (items.length === 0) {
    return (
      <div className="py-20 lg:py-28 min-h-[65vh]">
        <div className="container-editorial max-w-xl text-center">
          <ShoppingBag className="w-9 h-9 text-stone/60 mx-auto mb-5" strokeWidth={1.2} />
          <h1 className="font-serif text-4xl sm:text-5xl text-obsidian mb-4">Your bag is empty.</h1>
          <p className="text-sm text-stone mb-8 leading-relaxed">
            Discover contemporary Indian tailoring, handloom khadi shirts, and evening silhouettes
            from the current season.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/women" className="btn-primary">Shop Women</Link>
            <Link to="/men" className="btn-outline">Shop Men</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-12 lg:py-20">
      <div className="container-editorial">
        <div className="border-b border-border pb-6 mb-10">
          <p className="label-micro text-burgundy mb-2">Atelier Order</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-obsidian">Shopping Bag</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Items List */}
          <div className="lg:col-span-8 divide-y divide-border border-b border-border">
            {items.map((item) => {
              const p = item.product;
              if (!p) return null;
              return (
                <div key={item._id} className="py-6 flex gap-5 sm:gap-7">
                  <Link to={`/product/${p.slug}`} className="w-24 sm:w-28 shrink-0">
                    <SafeImage src={p.images?.[0]?.url} alt={p.name} aspectClass="aspect-[3/4]" />
                  </Link>
                  <div className="flex-1 flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <Link
                          to={`/product/${p.slug}`}
                          className="font-serif text-xl sm:text-2xl text-obsidian hover:text-burgundy transition-colors"
                        >
                          {p.name}
                        </Link>
                        <p className="mt-1 text-xs text-stone">
                          Size: <span className="text-obsidian">{item.size}</span> · Colour:{' '}
                          <span className="text-obsidian">{item.color}</span>
                        </p>
                        {p.sku && <p className="mt-0.5 text-[10px] tracking-wider text-stone/80 uppercase">SKU: {p.sku}</p>}
                      </div>
                      <p className="text-sm sm:text-base text-obsidian shrink-0">
                        {formatINR(p.price * item.quantity)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center border border-border bg-white/60">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateQuantity(item._id, item.quantity - 1)}
                          className="px-3 py-2 text-obsidian hover:bg-ivory-deep"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-9 text-center text-xs">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateQuantity(item._id, item.quantity + 1)}
                          className="px-3 py-2 text-obsidian hover:bg-ivory-deep"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item._id)}
                        className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-stone hover:text-burgundy transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary */}
          <aside className="lg:col-span-4 bg-white border border-border p-6 sm:p-8 space-y-6 lg:sticky lg:top-28">
            <h2 className="font-serif text-2xl text-obsidian border-b border-border pb-4">
              Order Summary
            </h2>

            {remainingForFree > 0 ? (
              <div className="bg-ivory p-3.5 border border-border text-xs text-stone">
                Add <span className="text-obsidian font-medium">{formatINR(remainingForFree)}</span> more
                for complimentary standard shipping across India.
              </div>
            ) : (
              <div className="bg-ivory p-3.5 border border-sand/50 text-xs text-obsidian">
                Your order qualifies for complimentary standard shipping.
              </div>
            )}

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-stone">Subtotal</span>
                <span className="text-obsidian">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone">Estimated Shipping</span>
                <span className="text-obsidian">{shippingFee === 0 ? 'Complimentary' : formatINR(shippingFee)}</span>
              </div>
              <div className="pt-4 border-t border-border flex justify-between text-base">
                <span className="font-serif text-xl text-obsidian">Estimated Total</span>
                <span className="text-obsidian font-medium">{formatINR(total)}</span>
              </div>
              <p className="text-[11px] text-stone">Prices are inclusive of applicable GST.</p>
            </div>

            <Link to="/checkout" className="btn-burgundy w-full">
              Proceed to Checkout <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link to="/collections" className="block text-center text-[11px] uppercase tracking-[0.18em] text-stone hover:text-obsidian">
              Continue Exploring
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
