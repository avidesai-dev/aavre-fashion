import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, User, Heart, ShoppingBag, Menu, X, ChevronRight, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { SafeImage } from '../ui/SafeImage';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';

const MEGA_MENUS = {
  men: {
    title: 'Menswear',
    to: '/men',
    image: '/images/men/men-editorial.jpg',
    caption: 'Autumn / Winter Handloom Tailoring',
    categories: [
      { label: 'All Menswear', to: '/men' },
      { label: 'Shirts', to: '/men?category=men-shirts' },
      { label: 'T-Shirts', to: '/men?category=men-t-shirts' },
      { label: 'Trousers', to: '/men?category=men-trousers' },
      { label: 'Jackets', to: '/men?category=men-jackets' },
      { label: 'Kurtas', to: '/men?category=men-kurtas' },
      { label: 'Ethnic Wear', to: '/men?category=men-ethnic-wear' },
    ],
    edits: [
      { label: 'Deccan Evening', to: '/collections/deccan-evening' },
      { label: 'Kala Ghoda Studio', to: '/collections/kala-ghoda-studio' },
      { label: 'The Loom Archive', to: '/collections/the-loom-archive' },
    ],
  },
  women: {
    title: 'Womenswear',
    to: '/women',
    image: '/images/women/women-editorial.jpg',
    caption: 'Quiet Ceremonial & Everyday Forms',
    categories: [
      { label: 'All Womenswear', to: '/women' },
      { label: 'Dresses', to: '/women?category=women-dresses' },
      { label: 'Kurtas', to: '/women?category=women-kurtas' },
      { label: 'Co-ord Sets', to: '/women?category=women-co-ord-sets' },
      { label: 'Tops', to: '/women?category=women-tops' },
      { label: 'Trousers', to: '/women?category=women-trousers' },
      { label: 'Contemporary Ethnic', to: '/women?category=women-contemporary-ethnic' },
    ],
    edits: [
      { label: 'Zari & Restraint', to: '/collections/zari-and-restraint' },
      { label: 'Deccan Evening', to: '/collections/deccan-evening' },
      { label: 'Kala Ghoda Studio', to: '/collections/kala-ghoda-studio' },
    ],
  },
};

export function Navbar() {
  const { itemCount } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { isAuthenticated, isAdmin } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const [activeMenu, setActiveMenu] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(`/search?q=${encodeURIComponent(q)}`);
    setSearchQuery('');
  };

  const navLinkClass = ({ isActive }) =>
    `text-[11px] uppercase tracking-[0.18em] py-1 border-b transition-colors whitespace-nowrap ${
      isActive
        ? 'text-burgundy border-burgundy'
        : 'text-obsidian border-transparent hover:text-burgundy'
    }`;

  return (
    <header
      className="sticky top-0 z-50 w-full"
      onMouseLeave={() => setActiveMenu(null)}
    >
      {/* Announcement Bar */}
      {settings.announcementBar?.enabled && (
        <div className="bg-obsidian text-ivory text-center px-4 py-2 text-[10px] sm:text-[11px] tracking-[0.14em] uppercase">
          {settings.announcementBar.text}
        </div>
      )}

      {/* Main Nav */}
      <nav
        aria-label="Primary navigation"
        className={`w-full border-b border-border transition-colors duration-300 ${
          scrolled ? 'bg-ivory/98 backdrop-blur-md' : 'bg-ivory'
        }`}
      >
        <div className="container-editorial h-[72px] flex items-center justify-between gap-4">
          {/* Left: Mobile toggle + Desktop Links */}
          <div className="flex items-center gap-6 lg:gap-8 flex-1">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-obsidian hover:text-burgundy transition-colors"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>

            <div className="hidden lg:flex items-center gap-7">
              <NavLink to="/" end className={navLinkClass}>
                Home
              </NavLink>
              <div onMouseEnter={() => setActiveMenu('men')}>
                <NavLink to="/men" className={navLinkClass}>
                  Men
                </NavLink>
              </div>
              <div onMouseEnter={() => setActiveMenu('women')}>
                <NavLink to="/women" className={navLinkClass}>
                  Women
                </NavLink>
              </div>
              <NavLink to="/new-arrivals" className={navLinkClass}>
                New Arrivals
              </NavLink>
              <NavLink to="/collections" className={navLinkClass}>
                Collections
              </NavLink>
            </div>
          </div>

          {/* Center: Brand Logo */}
          <div className="shrink-0">
            <BrandLogo variant="dark" size="md" />
          </div>

          {/* Right: Actions */}
          <div className="flex items-center justify-end gap-3 sm:gap-5 flex-1">
            <button
              type="button"
              aria-label="Search products"
              onClick={() => setSearchOpen((prev) => !prev)}
              className="p-1.5 text-obsidian hover:text-burgundy transition-colors"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.5} />
            </button>

            {isAdmin && (
              <Link
                to="/admin"
                title="Admin Dashboard"
                className="hidden sm:inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-burgundy border border-burgundy/40 px-2.5 py-1 hover:bg-burgundy hover:text-white transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Admin</span>
              </Link>
            )}

            <Link
              to={isAuthenticated ? '/account' : '/login'}
              aria-label="Account"
              className="hidden sm:inline-flex p-1.5 text-obsidian hover:text-burgundy transition-colors"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.5} />
            </Link>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative p-1.5 text-obsidian hover:text-burgundy transition-colors"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.5} />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-1 min-w-[16px] h-4 px-1 bg-burgundy text-white text-[9px] flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              aria-label="Shopping bag"
              className="relative p-1.5 text-obsidian hover:text-burgundy transition-colors flex items-center gap-1.5"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.5} />
              {itemCount > 0 && (
                <span className="absolute -top-0.5 -right-1 min-w-[16px] h-4 px-1 bg-obsidian text-ivory text-[9px] flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Desktop Mega Menu */}
        <AnimatePresence>
          {activeMenu && MEGA_MENUS[activeMenu] && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="hidden lg:block absolute left-0 right-0 bg-ivory border-b border-border shadow-sm"
            >
              <div className="container-editorial py-10 grid grid-cols-12 gap-10">
                <div className="col-span-3">
                  <p className="label-micro mb-4">Categories</p>
                  <ul className="space-y-2.5">
                    {MEGA_MENUS[activeMenu].categories.map((cat) => (
                      <li key={cat.to}>
                        <Link
                          to={cat.to}
                          onClick={() => setActiveMenu(null)}
                          className="text-sm text-obsidian hover:text-burgundy transition-colors"
                        >
                          {cat.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="col-span-3">
                  <p className="label-micro mb-4">Featured Edits</p>
                  <ul className="space-y-2.5">
                    {MEGA_MENUS[activeMenu].edits.map((edit) => (
                      <li key={edit.to}>
                        <Link
                          to={edit.to}
                          onClick={() => setActiveMenu(null)}
                          className="font-serif text-lg text-obsidian hover:text-burgundy transition-colors"
                        >
                          {edit.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="col-span-6 grid grid-cols-2 gap-6 items-end">
                  <Link
                    to={MEGA_MENUS[activeMenu].to}
                    onClick={() => setActiveMenu(null)}
                    className="group col-span-2 grid grid-cols-2 gap-6 items-center bg-ivory-deep/60 border border-border p-4"
                  >
                    <SafeImage
                      src={MEGA_MENUS[activeMenu].image}
                      alt={MEGA_MENUS[activeMenu].title}
                      aspectClass="aspect-[4/3]"
                      className="transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="pr-4">
                      <p className="label-micro text-burgundy mb-2">Editorial Spotlight</p>
                      <h4 className="font-serif text-2xl text-obsidian leading-tight">
                        {MEGA_MENUS[activeMenu].title}
                      </h4>
                      <p className="mt-2 text-xs text-stone leading-relaxed">
                        {MEGA_MENUS[activeMenu].caption}
                      </p>
                      <span className="inline-flex items-center gap-1 mt-4 text-[10px] uppercase tracking-[0.2em] border-b border-obsidian pb-0.5">
                        Explore <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expandable Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-border bg-ivory"
            >
              <form
                onSubmit={handleSearchSubmit}
                className="container-editorial py-4 flex items-center gap-3"
              >
                <Search className="w-4 h-4 text-stone shrink-0" strokeWidth={1.5} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search kurtas, Nehru jackets, khadi shirts, silk dresses..."
                  autoFocus
                  className="flex-1 bg-transparent text-sm text-obsidian placeholder:text-stone/70 focus:outline-none"
                />
                <button type="submit" className="btn-primary !py-2 !px-5">
                  Search
                </button>
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => setSearchOpen(false)}
                  className="p-2 text-stone hover:text-obsidian"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-obsidian/50"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-[86%] max-w-sm h-full bg-ivory border-r border-border flex flex-col overflow-y-auto"
            >
              <div className="flex items-center justify-between px-6 py-5 border-b border-border">
                <BrandLogo variant="dark" size="sm" />
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileOpen(false)}
                  className="p-1 text-obsidian"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>

              <form onSubmit={handleSearchSubmit} className="px-6 py-4 border-b border-border flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search catalogue..."
                  className="input-editorial !py-2.5 !text-xs"
                />
                <button type="submit" className="btn-primary !px-4 !py-2.5">
                  Go
                </button>
              </form>

              <div className="px-6 py-6 flex flex-col gap-5 flex-1">
                {[
                  { label: 'Home', to: '/' },
                  { label: 'Men', to: '/men' },
                  { label: 'Women', to: '/women' },
                  { label: 'New Arrivals', to: '/new-arrivals' },
                  { label: 'Collections', to: '/collections' },
                  { label: 'Wishlist', to: '/wishlist' },
                  { label: 'Shopping Bag', to: '/cart' },
                  { label: isAuthenticated ? 'My Account' : 'Sign In / Register', to: isAuthenticated ? '/account' : '/login' },
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileOpen(false)}
                    className="font-serif text-2xl text-obsidian hover:text-burgundy flex items-center justify-between border-b border-border/60 pb-3"
                  >
                    <span>{link.label}</span>
                    <ChevronRight className="w-4 h-4 text-stone" strokeWidth={1.5} />
                  </Link>
                ))}

                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="btn-burgundy w-full mt-2"
                  >
                    <ShieldCheck className="w-4 h-4" /> Admin Console
                  </Link>
                )}

                <div className="pt-4 mt-auto space-y-2 text-xs text-stone">
                  <Link to="/about" onClick={() => setMobileOpen(false)} className="block hover:text-obsidian">
                    About AAVRÉ
                  </Link>
                  <Link to="/contact" onClick={() => setMobileOpen(false)} className="block hover:text-obsidian">
                    Contact & Atelier
                  </Link>
                  <Link to="/faq" onClick={() => setMobileOpen(false)} className="block hover:text-obsidian">
                    FAQ & Policies
                  </Link>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
