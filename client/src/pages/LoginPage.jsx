import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentMeta } from '../utils/seo';

export function LoginPage() {
  useDocumentMeta({ title: 'Sign In' });
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login({ email: email.trim(), password });
      showToast(`Welcome back, ${user.name.split(' ')[0]}.`);
      navigate(user.role === 'admin' && from === '/account' ? '/admin' : from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-16 lg:py-24">
      <div className="container-editorial max-w-md">
        <div className="bg-white border border-border p-8 sm:p-10">
          <p className="label-micro text-burgundy mb-2 text-center">Member Access</p>
          <h1 className="font-serif text-4xl text-obsidian text-center mb-8">Sign In</h1>

          {error && (
            <div className="mb-5 p-3.5 bg-burgundy/10 border border-burgundy text-xs text-burgundy">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="label-micro block mb-1.5">Email Address</label>
              <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-editorial" placeholder="name@domain.com" />
            </div>
            <div>
              <label htmlFor="password" className="label-micro block mb-1.5">Password</label>
              <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input-editorial" placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-border text-center text-xs text-stone">
            New to AAVRÉ?{' '}
            <Link to="/register" className="text-obsidian underline underline-offset-4 hover:text-burgundy">
              Create an account
            </Link>
          </div>

          <div className="mt-6 p-3.5 bg-ivory border border-border text-[11px] text-stone space-y-1">
            <p className="uppercase tracking-[0.16em] text-obsidian text-[10px]">Local Demo Note</p>
            <p>Use the credentials configured in your local seed script (see README.md for setup).</p>
          </div>
        </div>
      </div>
    </div>
  );
}
