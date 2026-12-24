import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { orderApi } from '../services/api';
import { useDocumentMeta } from '../utils/seo';
import { formatINR, formatDate } from '../utils/format';
import { PageLoader } from '../components/ui/Skeleton';

export function OrderConfirmationPage() {
  useDocumentMeta({ title: 'Order Confirmed' });
  const { orderNumber } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);

  useEffect(() => {
    if (order) return;
    orderApi
      .byNumber(orderNumber)
      .then((res) => setOrder(res.order))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [order, orderNumber]);

  if (loading) return <PageLoader />;

  if (!order) {
    return (
      <div className="container-editorial py-24 text-center">
        <h1 className="font-serif text-4xl mb-3">Order Reference: {orderNumber}</h1>
        <p className="text-sm text-stone mb-8">Sign in to your account to view private order details.</p>
        <Link to="/account" className="btn-primary">Go to Account</Link>
      </div>
    );
  }

  return (
    <div className="py-16 lg:py-24">
      <div className="container-editorial max-w-3xl">
        <div className="bg-white border border-border p-8 sm:p-12 text-center mb-8">
          <CheckCircle2 className="w-10 h-10 text-burgundy mx-auto mb-5" strokeWidth={1.3} />
          <p className="label-micro text-sand mb-2">Thank You for Your Order</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-obsidian">Order Confirmed</h1>
          <p className="mt-4 text-sm text-stone max-w-lg mx-auto">
            Reference <span className="text-obsidian font-medium">{order.orderNumber}</span> placed on{' '}
            {formatDate(order.createdAt)}. Confirmation recorded in Demo Checkout mode.
          </p>
        </div>

        <div className="bg-white border border-border p-6 sm:p-10 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-border text-xs">
            <div>
              <p className="label-micro mb-2">Recipient</p>
              <p className="text-obsidian font-medium">{order.customer?.fullName}</p>
              <p className="text-stone mt-0.5">{order.customer?.email}</p>
              <p className="text-stone">{order.customer?.phone}</p>
            </div>
            <div>
              <p className="label-micro mb-2">Delivery Address</p>
              <p className="text-obsidian">{order.shippingAddress?.line1}</p>
              {order.shippingAddress?.line2 && <p className="text-stone">{order.shippingAddress.line2}</p>}
              <p className="text-stone">
                {order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.postalCode}
              </p>
            </div>
          </div>

          <div className="divide-y divide-border">
            {order.items?.map((item, idx) => (
              <div key={idx} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="font-serif text-lg text-obsidian">{item.name}</p>
                  <p className="text-xs text-stone">
                    {item.size} · {item.color} · Qty {item.quantity}
                  </p>
                </div>
                <p className="text-obsidian">{formatINR(item.price * item.quantity)}</p>
              </div>
            ))}
          </div>

          <div className="pt-5 border-t border-border space-y-2 text-sm">
            <div className="flex justify-between text-stone">
              <span>Subtotal</span>
              <span>{formatINR(order.pricing?.subtotal)}</span>
            </div>
            <div className="flex justify-between text-stone">
              <span>Shipping ({order.deliveryOption})</span>
              <span>{order.pricing?.shippingFee === 0 ? 'Complimentary' : formatINR(order.pricing?.shippingFee)}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-border text-base font-medium text-obsidian">
              <span className="font-serif text-2xl font-normal">Total</span>
              <span>{formatINR(order.pricing?.total)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-4">
            <Link to="/account" className="btn-primary">View Order History</Link>
            <Link to="/collections" className="btn-outline">
              Continue Exploring <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
