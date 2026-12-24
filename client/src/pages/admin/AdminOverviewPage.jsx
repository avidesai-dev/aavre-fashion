import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Package, IndianRupee, Clock, AlertTriangle, Users } from 'lucide-react';
import { adminApi } from '../../services/api';
import { formatINR, formatDate, ORDER_STATUS_STYLES } from '../../utils/format';
import { useDocumentMeta } from '../../utils/seo';
import { PageLoader } from '../../components/ui/Skeleton';

export function AdminOverviewPage() {
  useDocumentMeta({ title: 'Admin Overview' });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .overview()
      .then((res) => setData(res.overview))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;
  if (!data) return <p className="text-sm text-stone">Unable to load dashboard metrics.</p>;

  const stats = [
    { label: 'Recorded Revenue', value: formatINR(data.revenue), icon: IndianRupee, accent: 'text-burgundy' },
    { label: 'Total Orders', value: data.totalOrders, icon: ShoppingBag, accent: 'text-obsidian' },
    { label: 'Pending / Active', value: data.pendingOrders, icon: Clock, accent: 'text-sand' },
    { label: 'Active Products', value: data.totalProducts, icon: Package, accent: 'text-obsidian' },
    { label: 'Low Stock Alerts', value: data.lowStockCount, icon: AlertTriangle, accent: 'text-burgundy' },
    { label: 'Customers', value: data.totalCustomers, icon: Users, accent: 'text-obsidian' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="label-micro text-burgundy mb-1">Operations Summary</p>
        <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">Dashboard Overview</h1>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-white border border-border p-5 sm:p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] uppercase tracking-[0.18em] text-stone">{stat.label}</span>
                <Icon className={`w-4 h-4 ${stat.accent}`} strokeWidth={1.5} />
              </div>
              <p className="font-serif text-3xl sm:text-4xl text-obsidian">{stat.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Orders */}
        <section className="lg:col-span-8 bg-white border border-border p-6">
          <div className="flex items-center justify-between mb-5 border-b border-border pb-3">
            <h2 className="font-serif text-2xl text-obsidian">Recent Orders</h2>
            <Link to="/admin/orders" className="text-[10px] uppercase tracking-[0.18em] text-burgundy hover:underline">
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[10px] uppercase tracking-[0.16em] text-stone border-b border-border">
                <tr>
                  <th className="py-2.5 pr-4">Order</th>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {(data.recentOrders || []).map((order) => (
                  <tr key={order._id}>
                    <td className="py-3 pr-4 font-medium text-obsidian whitespace-nowrap">{order.orderNumber}</td>
                    <td className="py-3 pr-4 text-stone whitespace-nowrap">{order.customer?.fullName}</td>
                    <td className="py-3 pr-4 text-stone whitespace-nowrap">{formatDate(order.createdAt)}</td>
                    <td className="py-3 pr-4">
                      <span className={`inline-block px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] border ${ORDER_STATUS_STYLES[order.status] || ORDER_STATUS_STYLES.pending}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3 text-right text-obsidian whitespace-nowrap">{formatINR(order.pricing?.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Low Stock Alerts */}
        <section className="lg:col-span-4 bg-white border border-border p-6">
          <div className="flex items-center justify-between mb-5 border-b border-border pb-3">
            <h2 className="font-serif text-2xl text-obsidian">Low Stock</h2>
            <Link to="/admin/inventory" className="text-[10px] uppercase tracking-[0.18em] text-burgundy hover:underline">
              Manage
            </Link>
          </div>
          {(data.lowStockProducts || []).length === 0 ? (
            <p className="text-xs text-stone">All active products are sufficiently stocked.</p>
          ) : (
            <ul className="divide-y divide-border/70">
              {data.lowStockProducts.map((p) => (
                <li key={p._id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="text-obsidian font-medium truncate">{p.name}</p>
                    <p className="text-[10px] text-stone">{p.sku}</p>
                  </div>
                  <span className={`px-2 py-0.5 text-[10px] border shrink-0 ${p.stock === 0 ? 'bg-red-900/10 text-red-900 border-red-900/20' : 'bg-burgundy/10 text-burgundy border-burgundy/25'}`}>
                    {p.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
