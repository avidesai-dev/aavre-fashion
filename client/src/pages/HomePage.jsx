import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { productApi, catalogApi, publicApi } from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { useDocumentMeta } from '../utils/seo';
import { SafeImage } from '../components/ui/SafeImage';
import { SectionHeading } from '../components/ui/SectionHeading';
import { ProductCard } from '../components/product/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
};

export function HomePage() {
  useDocumentMeta({
    title: 'Contemporary Indian Wardrobe',
    description:
      'AAVRÉ — Contemporary Indian fashion uniting artisanal handloom craftsmanship with modern minimalist silhouettes for men and women.',
  });

  const { settings } = useSettings();
  const { showToast } = useToast();
  const [newArrivals, setNewArrivals] = useState([]);
  const [bestsellers, setBestsellers] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [newRes, bestRes, colRes] = await Promise.all([
          productApi.list({ newArrival: 'true', limit: 4 }),
          productApi.list({ bestseller: 'true', limit: 4 }),
          catalogApi.collections({ featured: 'true' }),
        ]);
        if (!active) return;
        setNewArrivals(newRes.products || []);
        setBestsellers(bestRes.products || []);
        setCollections(colRes.collections || []);
      } catch {
        // Silent fallback UI
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await publicApi.subscribe(email.trim(), 'homepage');
      showToast(res.message);
      setEmail('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full overflow-x-hidden">
      {/* 1. CINEMATIC EDITORIAL HERO */}
      <section className="relative w-full min-h-[82vh] lg:min-h-[88vh] flex items-end overflow-hidden bg-obsidian">
        <motion.div
          initial={{ scale: 1.06, opacity: 0.85 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
        >
          <SafeImage
            src={settings.homepage?.heroImage || '/images/campaigns/hero-campaign.jpg'}
            alt="AAVRÉ Autumn Winter Campaign"
            loading="eager"
            containerClassName="w-full h-full"
            className="object-cover object-[center_22%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian/85 via-obsidian/28 to-obsidian/15" />
        </motion.div>

        <div className="relative z-10 container-editorial pb-12 sm:pb-16 lg:pb-24 pt-32">
          <div className="max-w-3xl">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-[10px] sm:text-[11px] uppercase tracking-[0.28em] text-sand mb-4"
            >
              {settings.homepage?.heroEyebrow || 'AUTUMN / WINTER 2026'}
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="font-serif text-4xl sm:text-6xl lg:text-[74px] font-normal text-ivory leading-[1.02] tracking-[-0.015em]"
            >
              {settings.homepage?.heroTitle || 'Quiet Form, Modern Heritage.'}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.35 }}
              className="mt-5 text-sm sm:text-base text-ivory/80 leading-relaxed max-w-xl"
            >
              {settings.homepage?.heroSubtitle}
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="mt-8 flex flex-wrap gap-4"
            >
              <Link to="/women" className="btn-burgundy">
                Shop Women
              </Link>
              <Link to="/men" className="btn-outline-light">
                Shop Men
              </Link>
            </motion.div>
          </div>
        </div>

        {/* Side vertical editorial coordinate */}
        <div className="hidden lg:flex absolute right-10 bottom-16 z-10 flex-col items-center gap-3 text-[9px] uppercase tracking-[0.26em] text-ivory/60">
          <span className="[writing-mode:vertical-rl]">Mumbai · Kala Ghoda</span>
          <span className="w-px h-10 bg-ivory/35" />
        </div>
      </section>

      {/* 2. BRAND STATEMENT STRIP */}
      <section className="border-b border-border bg-ivory">
        <div className="container-editorial py-12 sm:py-16 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-3">
            <p className="label-micro text-burgundy">The House Ethos</p>
          </div>
          <div className="md:col-span-9">
            <p className="font-serif text-2xl sm:text-3xl lg:text-[34px] leading-[1.3] text-obsidian font-normal max-w-3xl">
              An independent Indian label rooted in hand-spun khadi, raw mulberry silk, and disciplined
              architectural tailoring—made in small runs for wardrobes that outlast seasons.
            </p>
          </div>
        </div>
      </section>

      {/* 3. MEN & WOMEN COLLECTION INTRODUCTION (Asymmetric Editorial Pair) */}
      <section className="py-16 sm:py-24 bg-ivory">
        <div className="container-editorial">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <motion.div {...fadeUp} className="lg:col-span-6 group">
              <Link to="/women" className="block">
                <SafeImage
                  src="/images/women/women-editorial.jpg"
                  alt="AAVRÉ Womenswear Collection"
                  aspectClass="aspect-[3/4]"
                  className="transition-transform duration-700 ease-editorial group-hover:scale-[1.03] object-[center_18%]"
                />
                <div className="pt-6 flex items-end justify-between border-b border-border pb-5">
                  <div>
                    <p className="label-micro text-burgundy mb-1.5">Collection 01</p>
                    <h3 className="font-serif text-3xl sm:text-4xl text-obsidian">Womenswear</h3>
                    <p className="text-xs text-stone mt-1.5 max-w-sm">
                      Draped silk dresses, Chanderi organza kurta sets, and sculptural linen separates.
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-obsidian transition-transform group-hover:translate-x-1 shrink-0" strokeWidth={1.25} />
                </div>
              </Link>
            </motion.div>

            <motion.div {...fadeUp} className="lg:col-span-6 lg:pt-20 group">
              <Link to="/men" className="block">
                <SafeImage
                  src="/images/men/men-editorial.jpg"
                  alt="AAVRÉ Menswear Collection"
                  aspectClass="aspect-[3/4]"
                  className="transition-transform duration-700 ease-editorial group-hover:scale-[1.03] object-[center_18%]"
                />
                <div className="pt-6 flex items-end justify-between border-b border-border pb-5">
                  <div>
                    <p className="label-micro text-burgundy mb-1.5">Collection 02</p>
                    <h3 className="font-serif text-3xl sm:text-4xl text-obsidian">Menswear</h3>
                    <p className="text-xs text-stone mt-1.5 max-w-sm">
                      Mandarin-collar khadi shirts, tailored Nehru jackets, and minimalist evening achkans.
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-obsidian transition-transform group-hover:translate-x-1 shrink-0" strokeWidth={1.25} />
                </div>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4. NEW ARRIVALS */}
      <section className="py-16 sm:py-24 bg-white border-y border-border">
        <div className="container-editorial">
          <SectionHeading
            eyebrow="Just Arrived"
            title="New Arrivals"
            subtitle="First releases from our Autumn / Winter 2026 atelier dispatch."
            actionLabel="View All New"
            actionTo="/new-arrivals"
          />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-7 gap-y-10">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : newArrivals.map((product) => <ProductCard key={product._id} product={product} />)}
          </div>
        </div>
      </section>

      {/* 5. FEATURED COLLECTIONS */}
      <section className="py-16 sm:py-24 bg-ivory">
        <div className="container-editorial">
          <SectionHeading
            eyebrow="Curated Capsules"
            title="Featured Collections"
            actionLabel="All Collections"
            actionTo="/collections"
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {collections.slice(0, 3).map((col, idx) => (
              <motion.div
                key={col._id}
                {...fadeUp}
                transition={{ duration: 0.65, delay: idx * 0.08 }}
                className="group flex flex-col border border-border bg-white/40"
              >
                <Link to={`/collections/${col.slug}`} className="block overflow-hidden">
                  <SafeImage
                    src={col.cardImage || col.bannerImage}
                    alt={col.name}
                    aspectClass="aspect-[4/5]"
                    className="transition-transform duration-700 ease-editorial group-hover:scale-[1.04]"
                  />
                </Link>
                <div className="p-6 flex flex-col flex-1">
                  <p className="label-micro text-sand mb-2">{col.season}</p>
                  <Link
                    to={`/collections/${col.slug}`}
                    className="font-serif text-2xl text-obsidian hover:text-burgundy transition-colors"
                  >
                    {col.name}
                  </Link>
                  <p className="mt-2 text-xs text-stone leading-relaxed flex-1">{col.tagline}</p>
                  <Link
                    to={`/collections/${col.slug}`}
                    className="mt-5 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-obsidian border-b border-obsidian/40 pb-0.5 w-fit hover:text-burgundy hover:border-burgundy transition-colors"
                  >
                    Explore ({col.productCount || 0}) <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. EDITORIAL CAMPAIGN / STORY (Dark Obsidian Contrast Section) */}
      <section className="bg-obsidian text-ivory py-16 sm:py-24">
        <div className="container-editorial grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <motion.div {...fadeUp} className="lg:col-span-7">
            <SafeImage
              src={settings.homepage?.promoImage || '/images/campaigns/seasonal-campaign.jpg'}
              alt={settings.homepage?.promoTitle || 'The Deccan Evening Edit'}
              aspectClass="aspect-[16/10]"
            />
          </motion.div>
          <motion.div {...fadeUp} className="lg:col-span-5 space-y-6">
            <p className="text-[10px] uppercase tracking-[0.24em] text-sand">
              {settings.homepage?.promoEyebrow || 'SEASONAL CAMPAIGN'}
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl font-normal leading-[1.06]">
              {settings.homepage?.promoTitle || 'The Deccan Evening Edit'}
            </h2>
            <p className="text-sm leading-relaxed text-ivory/75">
              {settings.homepage?.promoSubtitle}
            </p>
            <div className="pt-2">
              <Link to={settings.homepage?.promoCtaLink || '/collections/deccan-evening'} className="btn-outline-light">
                {settings.homepage?.promoCtaText || 'Explore the Edit'}
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 7. BESTSELLERS */}
      <section className="py-16 sm:py-24 bg-ivory">
        <div className="container-editorial">
          <SectionHeading
            eyebrow="Most Coveted"
            title="Signature Bestsellers"
            subtitle="Timeless silhouettes consistently chosen by the AAVRÉ community."
            actionLabel="Shop All"
            actionTo="/collections"
          />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-7 gap-y-10">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : bestsellers.map((product) => <ProductCard key={product._id} product={product} />)}
          </div>
        </div>
      </section>

      {/* 8. BRAND CRAFTSMANSHIP */}
      <section className="py-16 sm:py-24 bg-white border-t border-border">
        <div className="container-editorial grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div {...fadeUp} className="lg:col-span-5 space-y-6 order-2 lg:order-1">
            <p className="label-micro text-burgundy">Craftsmanship & Provenance</p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl leading-[1.08] text-obsidian">
              Woven by hand, tailored with restraint.
            </h2>
            <p className="text-sm text-stone leading-relaxed">
              Every AAVRÉ garment begins at independent weaving cooperatives across Gujarat,
              Maheshwar, and Bhagalpur. We champion slow-loomed natural fibres—unbleached khadi,
              mulberry silk, and breathable linen—finished with French seams and zero excess.
            </p>
            <div className="grid grid-cols-3 gap-6 pt-4 border-t border-border">
              <div>
                <p className="font-serif text-3xl text-obsidian">100%</p>
                <p className="text-[10px] uppercase tracking-[0.16em] text-stone mt-1">Natural Fibres</p>
              </div>
              <div>
                <p className="font-serif text-3xl text-obsidian">04</p>
                <p className="text-[10px] uppercase tracking-[0.16em] text-stone mt-1">Weaving Clusters</p>
              </div>
              <div>
                <p className="font-serif text-3xl text-obsidian">Small</p>
                <p className="text-[10px] uppercase tracking-[0.16em] text-stone mt-1">Batch Runs</p>
              </div>
            </div>
            <Link to="/about" className="btn-outline mt-2">
              Read Our Story
            </Link>
          </motion.div>

          <motion.div {...fadeUp} className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-5 order-1 lg:order-2 items-center">
            <SafeImage
              src="/images/campaigns/craftsmanship.jpg"
              alt="Artisan hands working with natural ivory handloom khadi, burgundy and sand silk threads"
              aspectClass="aspect-[16/10]"
              containerClassName="sm:col-span-12"
            />
            <SafeImage
              src="/images/men/men-nehru-jacket.jpg"
              alt="Tailored obsidian Nehru collar wool-linen jacket craftsmanship"
              aspectClass="aspect-[3/4]"
              containerClassName="sm:col-span-6 hidden sm:block"
              className="object-[center_15%]"
            />
            <SafeImage
              src="/images/women/women-burgundy-dress.jpg"
              alt="Deep burgundy wine silk-linen draped midi tailoring"
              aspectClass="aspect-[3/4]"
              containerClassName="sm:col-span-6 hidden sm:block"
              className="object-[center_15%]"
            />
          </motion.div>
        </div>
      </section>

      {/* 9. NEWSLETTER */}
      <section className="py-20 sm:py-24 bg-ivory-deep border-t border-border">
        <div className="container-editorial max-w-2xl text-center">
          <p className="label-micro text-burgundy mb-3">The AAVRÉ Journal</p>
          <h2 className="font-serif text-3xl sm:text-5xl text-obsidian leading-tight">
            Receive quiet notes on new editions.
          </h2>
          <p className="mt-4 text-sm text-stone leading-relaxed">
            Early access to numbered archive drops, seasonal lookbooks, and private trunk shows in
            Mumbai and New Delhi.
          </p>
          <form onSubmit={handleNewsletter} className="mt-8 flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your.email@domain.com"
              className="input-editorial flex-1 bg-white"
            />
            <button type="submit" disabled={submitting} className="btn-primary sm:px-9">
              {submitting ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
