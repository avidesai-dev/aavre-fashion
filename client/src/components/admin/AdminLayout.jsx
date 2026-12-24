import { useState } from 'react';
import { Link, NavLink, Outlet, Navigate, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Boxes,
  Users,
  Layers,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../ui/BrandLogo';
import { PageLoader } from '../ui/Skeleton';

const NAV_ITEMS = [
  { label: 'Overview', to: '/admin', end: true, icon: LayoutDashboard },
  { label: 'Products', to: '/admin/products', icon: Package },
  { label: 'Orders', to: '/admin/orders', icon: ShoppingCart },
  { label: 'Inventory', to: '/admin/inventory', icon: Boxes },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Collections', to: '/admin/collections', icon: Layers },
  { label: 'Content', to: '/admin/content', icon: FileText },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

export function AdminLayout() {
  const { user, loading, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (loading) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to="/admin/login" state={{ from: location }} replace />;
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
        <div className="max-w-md bg-white border border-border p-10 text-center">
          <p className="label-micro text-burgundy mb-2">Access Restricted</p>
          <h1 className="font-serif text-3xl text-obsidian mb-3">Administrator Only</h1>
          <p className="text-sm text-stone mb-6">
            Your account does not have permission to access the AAVRÉ administration console.
          </p>
          <Link to="/" className="btn-primary">Return to Storefront</Link>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-obsidian text-ivory">
      <div className="px-6 py-6 border-b border-ivory/15">
        <BrandLogo variant="light" size="sm" />
        <p className="mt-2 text-[9px] uppercase tracking-[0.24em] text-sand">Admin Console</p>
      </div>

      <nav className="flex-1 py-5 px-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 text-xs uppercase tracking-[0.16em] transition-colors ${
                  isActive
                    ? 'bg-burgundy text-white'
                    : 'text-ivory/70 hover:text-ivory hover:bg-ivory/10'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-ivory/15 space-y-2">
        <Link
          to="/"
          className="flex items-center gap-2 px-3 py-2 text-[11px] uppercase tracking-[0.16em] text-ivory/70 hover:text-ivory transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> View Storefront
        </Link>
        <div className="px-3 py-2 text-[11px] text-ivory/50 truncate">{user?.email}</div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 text-[11px] uppercase tracking-[0.16em] text-sand hover:text-ivory transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-40">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-obsidian/60" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-64 max-w-[82vw] h-full z-10">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute top-4 right-3 text-ivory p-1"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-border px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-1.5 text-obsidian"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs uppercase tracking-[0.18em] text-stone">
              AAVRÉ Management Portal
            </span>
          </div>
          <span className="text-[11px] text-obsidian hidden sm:inline">
            Signed in as <span className="font-medium">{user?.name}</span>
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1400px] w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
