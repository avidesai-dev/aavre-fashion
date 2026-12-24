import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Truck, Info } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { orderApi } from '../services/api';
import { useDocumentMeta } from '../utils/seo';
import { formatINR } from '../utils/format';
import { SafeImage } from '../components/ui/SafeImage';

export function CheckoutPage() {
  useDocumentMeta({ title: 'Checkout' });
  const navigate = useNavigate();
  const { items, subtotal, clearCart } = useCart();
  const { user } = useAuth();
  const { settings } = useSettings();
  const { showToast } = useToast();

  const defaultAddr = user?.addresses?.[0] || {};
  const [form, setForm] = useState({
    fullName: user?.name || defaultAddr.fullName || '',
    email: user?.email || '',
    phone: user?.phone || defaultAddr.phone || '',
    line1: defaultAddr.line1 || '',
    line2: defaultAddr.line2 || '',
    city: defaultAddr.city || '',
    state: defaultAddr.state || '',
    postalCode: defaultAddr.postalCode || '',
    country: 'India',
    notes: '',
  });
  const [deliveryOption, setDeliveryOption] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState('demo_card');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const idempotencyKey = useMemo(
    () => `ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    []
  );

  const freeThreshold = settings.shipping?.freeThreshold ?? 5000;
  const standardFee = subtotal >= freeThreshold ? 0 : settings.shipping?.standardFee ?? 250;
  const expressFee = settings.shipping?.expressFee ?? 550;
  const shippingFee = deliveryOption === 'express' ? expressFee : standardFee;
  const total = subtotal + shippingFee;

  if (items.length === 0) {
    return (
      <div className="container-editorial py-24 text-center">
        <h1 className="font-serif text-4xl mb-4">Your bag is empty</h1>
        <p className="text-sm text-stone mb-8">Add pieces to your shopping bag before checking out.</p>
        <Link to="/collections" className="btn-primary">Return to Store</Link>
      </div>
    );
  }

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.fullName.trim() || !form.email.trim() || !form.phone.trim() || !form.line1.trim() || !form.city.trim() || !form.state.trim() || !form.postalCode.trim()) {
      setErrorMsg('Please complete all required customer and shipping fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await orderApi.create({
        customer: {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        },
        shippingAddress: {
          line1: form.line1.trim(),
          line2: form.line2.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          postalCode: form.postalCode.trim(),
          country: form.country,
        },
        items: items.map((i) => ({
          productId: i.product?._id || i.productId,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
        })),
        deliveryOption,
        paymentMethod,
        notes: form.notes.trim(),
        idempotencyKey,
      });

      await clearCart();
      showToast('Order placed successfully.');
      navigate(`/order-confirmation/${res.order.orderNumber}`, { state: { order: res.order } });
    } catch (err) {
      setErrorMsg(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-10 lg:py-16">
      <div className="container-editorial">
        <div className="border-b border-border pb-6 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="label-micro text-burgundy mb-2">Secure Dispatch</p>
            <h1 className="font-serif text-4xl sm:text-5xl text-obsidian">Checkout</h1>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-stone bg-white px-3.5 py-2 border border-border">
            <Info className="w-3.5 h-3.5 text-burgundy shrink-0" />
            <span>Demo Checkout Mode — No real payment is charged</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Form */}
          <div className="lg:col-span-7 space-y-10">
            {errorMsg && (
              <div className="p-4 bg-burgundy/10 border border-burgundy text-xs text-burgundy">
                {errorMsg}
              </div>
            )}

            {/* Contact Details */}
            <section className="space-y-5">
              <h2 className="font-serif text-2xl text-obsidian border-b border-border pb-3">
                01. Contact Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="label-micro block mb-1.5" htmlFor="fullName">Full Name *</label>
                  <input id="fullName" name="fullName" required value={form.fullName} onChange={handleChange} className="input-editorial" placeholder="Ananya Mehta" />
                </div>
                <div>
                  <label className="label-micro block mb-1.5" htmlFor="email">Email Address *</label>
                  <input id="email" name="email" type="email" required value={form.email} onChange={handleChange} className="input-editorial" placeholder="you@domain.com" />
                </div>
                <div>
                  <label className="label-micro block mb-1.5" htmlFor="phone">Phone Number *</label>
                  <input id="phone" name="phone" required value={form.phone} onChange={handleChange} className="input-editorial" placeholder="+91 98201 00000" />
                </div>
              </div>
            </section>

            {/* Shipping Address */}
            <section className="space-y-5">
              <h2 className="font-serif text-2xl text-obsidian border-b border-border pb-3">
                02. Shipping Address
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="label-micro block mb-1.5" htmlFor="line1">Address Line 1 *</label>
                  <input id="line1" name="line1" required value={form.line1} onChange={handleChange} className="input-editorial" placeholder="Flat / House No., Building, Street" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label-micro block mb-1.5" htmlFor="line2">Address Line 2 (Optional)</label>
                  <input id="line2" name="line2" value={form.line2} onChange={handleChange} className="input-editorial" placeholder="Landmark / Locality" />
                </div>
                <div>
                  <label className="label-micro block mb-1.5" htmlFor="city">City *</label>
                  <input id="city" name="city" required value={form.city} onChange={handleChange} className="input-editorial" placeholder="Mumbai" />
                </div>
                <div>
                  <label className="label-micro block mb-1.5" htmlFor="state">State *</label>
                  <input id="state" name="state" required value={form.state} onChange={handleChange} className="input-editorial" placeholder="Maharashtra" />
                </div>
                <div>
                  <label className="label-micro block mb-1.5" htmlFor="postalCode">PIN Code *</label>
                  <input id="postalCode" name="postalCode" required value={form.postalCode} onChange={handleChange} className="input-editorial" placeholder="400001" />
                </div>
                <div>
                  <label className="label-micro block mb-1.5" htmlFor="country">Country</label>
                  <input id="country" name="country" disabled value="India" className="input-editorial opacity-70" />
                </div>
              </div>
            </section>

            {/* Delivery Option */}
            <section className="space-y-4">
              <h2 className="font-serif text-2xl text-obsidian border-b border-border pb-3">
                03. Delivery Method
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className={`cursor-pointer border p-4 flex items-start gap-3 transition-colors ${deliveryOption === 'standard' ? 'border-obsidian bg-white' : 'border-border hover:border-obsidian/50'}`}>
                  <input type="radio" name="deliveryOption" value="standard" checked={deliveryOption === 'standard'} onChange={() => setDeliveryOption('standard')} className="mt-1 accent-burgundy" />
                  <div className="flex-1">
                    <div className="flex justify-between text-sm text-obsidian">
                      <span>Standard Courier</span>
                      <span>{standardFee === 0 ? 'Free' : formatINR(standardFee)}</span>
                    </div>
                    <p className="text-xs text-stone mt-1">{settings.shipping?.standardEta || '4–6 business days'}</p>
                  </div>
                </label>
                <label className={`cursor-pointer border p-4 flex items-start gap-3 transition-colors ${deliveryOption === 'express' ? 'border-obsidian bg-white' : 'border-border hover:border-obsidian/50'}`}>
                  <input type="radio" name="deliveryOption" value="express" checked={deliveryOption === 'express'} onChange={() => setDeliveryOption('express')} className="mt-1 accent-burgundy" />
                  <div className="flex-1">
                    <div className="flex justify-between text-sm text-obsidian">
                      <span>Express Air Dispatch</span>
                      <span>{formatINR(expressFee)}</span>
                    </div>
                    <p className="text-xs text-stone mt-1">{settings.shipping?.expressEta || '1–2 business days'}</p>
                  </div>
                </label>
              </div>
            </section>

            {/* Payment Method */}
            <section className="space-y-4">
              <h2 className="font-serif text-2xl text-obsidian border-b border-border pb-3">
                04. Payment Method (Demo)
              </h2>
              <p className="text-xs text-stone leading-relaxed">
                This storefront runs in clearly labelled demonstration mode. No real card details are
                collected or processed. Server-side validation recalculates all totals from database prices.
              </p>
              <div className="space-y-3">
                {[
                  { id: 'demo_card', label: 'Demo Credit / Debit Card', desc: 'Simulates instant card authorization without charging.' },
                  { id: 'demo_upi', label: 'Demo UPI Instant Pay', desc: 'Simulates UPI payment confirmation for testing.' },
                  { id: 'cod', label: 'Cash on Delivery (COD)', desc: 'Pay upon courier arrival. Status begins as pending.' },
                ].map((opt) => (
                  <label key={opt.id} className={`cursor-pointer border p-4 flex items-start gap-3 transition-colors ${paymentMethod === opt.id ? 'border-obsidian bg-white' : 'border-border hover:border-obsidian/50'}`}>
                    <input type="radio" name="paymentMethod" value={opt.id} checked={paymentMethod === opt.id} onChange={() => setPaymentMethod(opt.id)} className="mt-1 accent-burgundy" />
                    <div>
                      <p className="text-sm text-obsidian">{opt.label}</p>
                      <p className="text-xs text-stone mt-0.5">{opt.desc}</p>
                    </div>
                  </label>
                ))}
              </div>

              <div>
                <label className="label-micro block mb-1.5 mt-4" htmlFor="notes">Order Notes (Optional)</label>
                <textarea id="notes" name="notes" rows={2} value={form.notes} onChange={handleChange} className="input-editorial" placeholder="Gift note or delivery instructions..." />
              </div>
            </section>
          </div>

          {/* Right Summary */}
          <aside className="lg:col-span-5 bg-white border border-border p-6 sm:p-8 space-y-6 lg:sticky lg:top-28">
            <h2 className="font-serif text-2xl text-obsidian border-b border-border pb-4">
              Order Summary ({items.reduce((s, i) => s + i.quantity, 0)})
            </h2>

            <div className="space-y-4 max-h-[320px] overflow-y-auto pr-1">
              {items.map((item) => {
                const p = item.product;
                if (!p) return null;
                return (
                  <div key={item._id} className="flex gap-4 items-center">
                    <div className="w-16 shrink-0">
                      <SafeImage src={p.images?.[0]?.url} alt={p.name} aspectClass="aspect-[3/4]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-lg leading-tight text-obsidian truncate">{p.name}</p>
                      <p className="text-[11px] text-stone mt-0.5">
                        {item.size} · {item.color} · Qty {item.quantity}
                      </p>
                    </div>
                    <p className="text-xs text-obsidian shrink-0">{formatINR(p.price * item.quantity)}</p>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-border space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-stone">Subtotal</span>
                <span className="text-obsidian">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone">Shipping ({deliveryOption})</span>
                <span className="text-obsidian">{shippingFee === 0 ? 'Complimentary' : formatINR(shippingFee)}</span>
              </div>
              <div className="pt-4 border-t border-border flex justify-between items-baseline">
                <span className="font-serif text-2xl text-obsidian">Total</span>
                <span className="text-lg font-medium text-obsidian">{formatINR(total)}</span>
              </div>
              <p className="text-[11px] text-stone">
                Includes {settings.tax?.ratePercent ?? 12}% GST. Final payable verified by server.
              </p>
            </div>

            <button type="submit" disabled={submitting} className="btn-burgundy w-full">
              {submitting ? 'Confirming Order...' : `Place Demo Order · ${formatINR(total)}`}
            </button>

            <div className="flex items-center justify-center gap-5 pt-2 text-[10px] uppercase tracking-[0.16em] text-stone">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" /> Server Validated</span>
              <span className="inline-flex items-center gap-1.5"><Truck className="w-3.5 h-3.5" /> Insured Dispatch</span>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
