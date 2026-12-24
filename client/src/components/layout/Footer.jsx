import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { publicApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useSettings } from '../../context/SettingsContext';

export function Footer() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();
  const { settings } = useSettings();

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await publicApi.subscribe(email.trim(), 'footer');
      showToast(res.message);
      setEmail('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-obsidian text-ivory border-t border-obsidian">
      <div className="container-editorial py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <div className="inline-block">
              <BrandLogo variant="light" size="md" showDescriptor />
            </div>
            <p className="text-xs leading-relaxed text-ivory/65 max-w-sm">
              {settings.aboutBlurb ||
                'Independent contemporary Indian fashion house uniting heirloom weaving clusters with disciplined architectural tailoring.'}
            </p>
            <div className="pt-2 space-y-1 text-xs text-ivory/60">
              <p>{settings.contact?.address}</p>
              <p>{settings.contact?.email} · {settings.contact?.phone}</p>
            </div>
          </div>

          {/* Shop Column */}
          <div className="lg:col-span-2">
            <p className="text-[10px] uppercase tracking-[0.22em] text-sand mb-5">Wardrobe</p>
            <ul className="space-y-3 text-xs text-ivory/75">
              <li><Link to="/men" className="hover:text-ivory transition-colors">Menswear</Link></li>
              <li><Link to="/women" className="hover:text-ivory transition-colors">Womenswear</Link></li>
              <li><Link to="/new-arrivals" className="hover:text-ivory transition-colors">New Arrivals</Link></li>
              <li><Link to="/collections" className="hover:text-ivory transition-colors">Collections</Link></li>
              <li><Link to="/wishlist" className="hover:text-ivory transition-colors">Saved Wishlist</Link></li>
            </ul>
          </div>

          {/* House & Support Column */}
          <div className="lg:col-span-2">
            <p className="text-[10px] uppercase tracking-[0.22em] text-sand mb-5">House</p>
            <ul className="space-y-3 text-xs text-ivory/75">
              <li><Link to="/about" className="hover:text-ivory transition-colors">About AAVRÉ</Link></li>
              <li><Link to="/contact" className="hover:text-ivory transition-colors">Contact Atelier</Link></li>
              <li><Link to="/faq" className="hover:text-ivory transition-colors">FAQ</Link></li>
              <li><Link to="/shipping-policy" className="hover:text-ivory transition-colors">Shipping Policy</Link></li>
              <li><Link to="/returns-policy" className="hover:text-ivory transition-colors">Returns & Exchanges</Link></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4 space-y-4">
            <p className="text-[10px] uppercase tracking-[0.22em] text-sand">Private Dispatch</p>
            <h3 className="font-serif text-2xl font-normal text-ivory">
              Seasonal lookbooks, archive releases & private atelier invitations.
            </h3>
            <form onSubmit={handleSubscribe} className="flex border-b border-ivory/35 focus-within:border-sand transition-colors">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address for newsletter"
                className="flex-1 bg-transparent py-3 text-xs text-ivory placeholder:text-ivory/45 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                aria-label="Subscribe"
                className="pl-4 py-3 text-[10px] uppercase tracking-[0.2em] text-ivory hover:text-sand flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <span>{submitting ? 'Joining' : 'Join'}</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </form>
            <p className="text-[10px] text-ivory/45">
              By subscribing you agree to our{' '}
              <Link to="/privacy-policy" className="underline hover:text-ivory/80">Privacy Policy</Link>.
            </p>
          </div>
        </div>

        <div className="mt-16 pt-6 border-t border-ivory/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] uppercase tracking-[0.18em] text-ivory/50">
          <p>© {new Date().getFullYear()} AAVRÉ Contemporary Indian Wardrobe. Portfolio Demonstration.</p>
          <div className="flex items-center gap-6">
            <Link to="/privacy-policy" className="hover:text-ivory transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-ivory transition-colors">Terms</Link>
            <Link to="/admin" className="hover:text-sand transition-colors">Admin Portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
