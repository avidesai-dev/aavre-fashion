import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentMeta } from '../utils/seo';

export function RegisterPage() {
  useDocumentMeta({ title: 'Create Account' });
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      showToast('Welcome to AAVRÉ. Your account has been created.');
      navigate('/account', { replace: true });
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
          <p className="label-micro text-burgundy mb-2 text-center">Join the House</p>
          <h1 className="font-serif text-4xl text-obsidian text-center mb-8">Create Account</h1>

          {error && (
            <div className="mb-5 p-3.5 bg-burgundy/10 border border-burgundy text-xs text-burgundy">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="label-micro block mb-1.5">Full Name</label>
              <input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-editorial" placeholder="Your full name" />
            </div>
            <div>
              <label htmlFor="email" className="label-micro block mb-1.5">Email Address</label>
              <input id="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-editorial" placeholder="name@domain.com" />
            </div>
            <div>
              <label htmlFor="phone" className="label-micro block mb-1.5">Phone (Optional)</label>
              <input id="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-editorial" placeholder="+91 98000 00000" />
            </div>
            <div>
              <label htmlFor="password" className="label-micro block mb-1.5">Password</label>
              <input id="password" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-editorial" placeholder="Minimum 8 characters" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading ? 'Creating...' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-border text-center text-xs text-stone">
            Already registered?{' '}
            <Link to="/login" className="text-obsidian underline underline-offset-4 hover:text-burgundy">
              Sign in here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
