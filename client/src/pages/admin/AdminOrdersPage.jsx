import { useEffect, useState } from 'react';
import { Search, Eye } from 'lucide-react';
import { adminApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useDocumentMeta } from '../../utils/seo';
import { formatDate, formatINR, ORDER_STATUS_STYLES } from '../../utils/format';
import { Modal } from '../../components/ui/Modal';

export function AdminOrdersPage() {
  useDocumentMeta({ title: 'Admin Orders' });
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const loadOrders = () => {
    setLoading(true);
    adminApi
      .orders({ status: statusFilter, search: search || undefined })
      .then((res) => setOrders(res.orders || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter, search]);

  const handleStatusUpdate = async (orderId, nextStatus, nextPayment) => {
    try {
      const res = await adminApi.updateOrderStatus(orderId, {
        status: nextStatus,
        paymentStatus: nextPayment,
      });
      showToast('Order status updated.');
      setSelectedOrder(res.order);
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="label-micro text-burgundy mb-1">Fulfilment</p>
        <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">Order Management</h1>
      </div>

      <div className="bg-white border border-border p-4 flex flex-col sm:flex-row gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Search className="w-4 h-4 text-stone shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, name, email..."
            className="flex-1 text-sm bg-transparent focus:outline-none min-w-0"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-border px-3 py-2 text-xs bg-ivory/40"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Mobile Cards */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {loading ? (
          <div className="bg-white border border-border p-8 text-center text-xs text-stone">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white border border-border p-8 text-center text-xs text-stone">
            No matching orders found.
          </div>
        ) : (
          orders.map((o) => (
            <div key={o._id} className="bg-white border border-border p-4 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-obsidian">{o.orderNumber}</p>
                  <p className="text-[11px] text-stone">{o.customer?.fullName}</p>
                  <p className="text-[10px] text-stone">{formatDate(o.createdAt)}</p>
                </div>
                <span className={`px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] border shrink-0 ${ORDER_STATUS_STYLES[o.status] || ORDER_STATUS_STYLES.pending}`}>
                  {o.status}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border/70">
                <span className="font-medium text-sm text-obsidian">{formatINR(o.pricing?.total)}</span>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(o)}
                  className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-burgundy border border-burgundy/40 px-3 py-1.5"
                >
                  <Eye className="w-3.5 h-3.5" /> Details
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white border border-border overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-[10px] uppercase tracking-[0.16em] text-stone border-b border-border bg-ivory/50">
            <tr>
              <th className="py-3 px-4">Order #</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Payment</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {loading ? (
              <tr><td colSpan={7} className="py-8 text-center text-stone">Loading orders...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={7} className="py-8 text-center text-stone">No orders found.</td></tr>
            ) : orders.map((o) => (
              <tr key={o._id} className="hover:bg-ivory/40">
                <td className="py-3 px-4 font-medium text-obsidian whitespace-nowrap">{o.orderNumber}</td>
                <td className="py-3 px-4">
                  <p className="text-obsidian">{o.customer?.fullName}</p>
                  <p className="text-[10px] text-stone">{o.customer?.email}</p>
                </td>
                <td className="py-3 px-4 text-stone whitespace-nowrap">{formatDate(o.createdAt)}</td>
                <td className="py-3 px-4 uppercase text-[10px] tracking-wider text-stone">{o.paymentStatus}</td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] border ${ORDER_STATUS_STYLES[o.status] || ORDER_STATUS_STYLES.pending}`}>
                    {o.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-right text-obsidian whitespace-nowrap">{formatINR(o.pricing?.total)}</td>
                <td className="py-3 px-4 text-right">
                  <button type="button" onClick={() => setSelectedOrder(o)} className="inline-flex items-center gap-1 text-burgundy hover:underline">
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={Boolean(selectedOrder)} onClose={() => setSelectedOrder(null)} title={`Order ${selectedOrder?.orderNumber || ''}`}>
        {selectedOrder && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-border">
              <div>
                <p className="label-micro mb-1">Customer</p>
                <p className="text-obsidian font-medium">{selectedOrder.customer?.fullName}</p>
                <p className="text-stone">{selectedOrder.customer?.email}</p>
                <p className="text-stone">{selectedOrder.customer?.phone}</p>
              </div>
              <div>
                <p className="label-micro mb-1">Shipping</p>
                <p className="text-obsidian">{selectedOrder.shippingAddress?.line1}</p>
                <p className="text-stone">
                  {selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} {selectedOrder.shippingAddress?.postalCode}
                </p>
              </div>
            </div>

            <div className="space-y-2 border-b border-border pb-4">
              <p className="label-micro mb-2">Items</p>
              {selectedOrder.items?.map((item, i) => (
                <div key={i} className="flex justify-between gap-2">
                  <span className="text-obsidian">{item.name} ({item.size} / {item.color}) × {item.quantity}</span>
                  <span className="shrink-0">{formatINR(item.price * item.quantity)}</span>
                </div>
              ))}
              <div className="flex justify-between font-medium text-sm pt-2 border-t border-border/60">
                <span>Total</span>
                <span>{formatINR(selectedOrder.pricing?.total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-micro block mb-1.5">Order Status</label>
                <select
                  value={selectedOrder.status}
                  onChange={(e) => handleStatusUpdate(selectedOrder._id, e.target.value, selectedOrder.paymentStatus)}
                  className="input-editorial !py-2 !text-xs"
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="label-micro block mb-1.5">Payment Status</label>
                <select
                  value={selectedOrder.paymentStatus}
                  onChange={(e) => handleStatusUpdate(selectedOrder._id, selectedOrder.status, e.target.value)}
                  className="input-editorial !py-2 !text-xs"
                >
                  <option value="pending">Pending</option>
                  <option value="demo_authorized">Demo Authorized</option>
                  <option value="paid">Paid</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
