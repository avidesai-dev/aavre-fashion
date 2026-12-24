import { useState } from 'react';
import { Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { ShieldCheck, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDocumentMeta } from '../../utils/seo';
import { BrandLogo } from '../../components/ui/BrandLogo';

export function AdminLoginPage() {
  useDocumentMeta({ title: 'Admin Console Sign In' });
  const { login, logout, user, isAuthenticated, isAdmin, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname?.startsWith('/admin')
    ? location.state.from.pathname
    : '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!authLoading && isAuthenticated && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const signedInUser = await login({ email: email.trim(), password });
      if (signedInUser.role !== 'admin') {
        await logout();
        setError(
          'This account is registered as a customer and does not have administrator privileges.'
        );
        return;
      }
      showToast('Welcome to the AAVRÉ Admin Console.');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid administrator credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian text-ivory flex flex-col">
      <div className="p-6 sm:p-8 flex items-center justify-between">
        <BrandLogo variant="light" size="sm" />
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-ivory/70 hover:text-ivory transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Back to Storefront</span>
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-5 pb-16">
        <div className="w-full max-w-md bg-ivory text-obsidian border border-border p-8 sm:p-10">
          <div className="flex justify-center mb-4">
            <div className="w-11 h-11 bg-obsidian text-sand flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.5} />
            </div>
          </div>

          <p className="label-micro text-burgundy text-center mb-1.5">Restricted Portal</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-obsidian text-center mb-2">
            Admin Console
          </h1>
          <p className="text-xs text-stone text-center mb-8">
            Sign in with your administrator credentials to manage products, orders, inventory, and
            content.
          </p>

          {isAuthenticated && !isAdmin && (
            <div className="mb-5 p-3.5 bg-sand/15 border border-sand text-xs text-obsidian">
              Currently signed in as <strong>{user?.email}</strong> (customer). Sign in with an
              administrator account below.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 bg-burgundy/10 border border-burgundy text-xs text-burgundy"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="admin-email" className="label-micro block mb-1.5">
                Administrator Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-editorial bg-white"
                placeholder="admin@aavre.in"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="label-micro block mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-editorial bg-white pr-11"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone hover:text-obsidian p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-burgundy w-full">
              {loading ? 'Verifying...' : 'Sign In to Admin Console'}
            </button>
          </form>

          <div className="mt-7 pt-5 border-t border-border text-[11px] text-stone space-y-1.5 leading-relaxed">
            <p className="text-[10px] uppercase tracking-[0.18em] text-obsidian font-medium">
              Local Setup Reference
            </p>
            <p>
              Configure <code className="bg-ivory-deep px-1">SEED_ADMIN_EMAIL</code> and{' '}
              <code className="bg-ivory-deep px-1">SEED_ADMIN_PASSWORD</code> in{' '}
              <code className="bg-ivory-deep px-1">server/.env</code>, then run{' '}
              <code className="bg-ivory-deep px-1">npm --prefix server run seed:admin</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
