import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Package, User, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authApi, orderApi } from '../services/api';
import { useDocumentMeta } from '../utils/seo';
import { formatDate, formatINR, ORDER_STATUS_STYLES } from '../utils/format';

export function AccountPage() {
  useDocumentMeta({ title: 'My Account' });
  const { user, isAuthenticated, isAdmin, logout, updateUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setProfile({ name: user?.name || '', phone: user?.phone || '' });
    orderApi
      .mine()
      .then((res) => setOrders(res.orders || []))
      .catch(() => {});
  }, [isAuthenticated, user, navigate]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authApi.updateProfile(profile);
      updateUser(res.user);
      showToast('Profile updated.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast('Signed out.');
    navigate('/');
  };

  return (
    <div className="py-12 lg:py-20 min-h-[70vh]">
      <div className="container-editorial">
        <div className="border-b border-border pb-6 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="label-micro text-burgundy mb-2">Personal Atelier</p>
            <h1 className="font-serif text-4xl sm:text-5xl text-obsidian">
              Welcome, {user?.name?.split(' ')[0]}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin && (
              <Link to="/admin" className="btn-burgundy !py-2.5 !px-5">
                <ShieldCheck className="w-3.5 h-3.5" /> Admin Dashboard
              </Link>
            )}
            <button type="button" onClick={handleLogout} className="btn-outline !py-2.5 !px-5">
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <aside className="lg:col-span-3 flex lg:flex-col gap-2">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`flex items-center gap-2.5 px-4 py-3 text-xs uppercase tracking-[0.18em] border text-left transition-colors ${
                tab === 'orders' ? 'bg-obsidian text-ivory border-obsidian' : 'bg-white/60 text-obsidian border-border hover:border-obsidian'
              }`}
            >
              <Package className="w-4 h-4" strokeWidth={1.5} /> Order History
            </button>
            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`flex items-center gap-2.5 px-4 py-3 text-xs uppercase tracking-[0.18em] border text-left transition-colors ${
                tab === 'profile' ? 'bg-obsidian text-ivory border-obsidian' : 'bg-white/60 text-obsidian border-border hover:border-obsidian'
              }`}
            >
              <User className="w-4 h-4" strokeWidth={1.5} /> Profile Details
            </button>
          </aside>

          <div className="lg:col-span-9">
            {tab === 'orders' ? (
              orders.length === 0 ? (
                <div className="bg-white border border-border p-12 text-center">
                  <p className="font-serif text-3xl text-obsidian mb-3">No orders yet.</p>
                  <p className="text-sm text-stone mb-6">Your future AAVRÉ orders and receipts will appear here.</p>
                  <Link to="/collections" className="btn-primary">Explore Collections</Link>
                </div>
              ) : (
                <div className="space-y-5">
                  {orders.map((order) => (
                    <div key={order._id} className="bg-white border border-border p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                        <div>
                          <p className="text-xs font-medium tracking-wider text-obsidian">{order.orderNumber}</p>
                          <p className="text-[11px] text-stone mt-0.5">{formatDate(order.createdAt)}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] border ${ORDER_STATUS_STYLES[order.status] || ORDER_STATUS_STYLES.pending}`}>
                            {order.status}
                          </span>
                          <span className="text-sm font-medium text-obsidian">{formatINR(order.pricing?.total)}</span>
                        </div>
                      </div>
                      <div className="space-y-2 text-xs text-stone">
                        {order.items?.map((item, i) => (
                          <div key={i} className="flex justify-between">
                            <span className="text-obsidian">
                              {item.name} — {item.size} / {item.color} × {item.quantity}
                            </span>
                            <span>{formatINR(item.price * item.quantity)}</span>
                          </div>
                        ))}
                      </div>
                      <div className="pt-2">
                        <Link
                          to={`/order-confirmation/${order.orderNumber}`}
                          state={{ order }}
                          className="text-[10px] uppercase tracking-[0.18em] text-burgundy border-b border-burgundy pb-0.5"
                        >
                          View Order Details
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <form onSubmit={handleSaveProfile} className="bg-white border border-border p-6 sm:p-8 max-w-lg space-y-5">
                <h2 className="font-serif text-2xl text-obsidian border-b border-border pb-3">
                  Account Profile
                </h2>
                <div>
                  <label className="label-micro block mb-1.5">Full Name</label>
                  <input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="input-editorial" required />
                </div>
                <div>
                  <label className="label-micro block mb-1.5">Email</label>
                  <input value={user?.email || ''} disabled className="input-editorial opacity-70" />
                </div>
                <div>
                  <label className="label-micro block mb-1.5">Phone</label>
                  <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="input-editorial" />
                </div>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
