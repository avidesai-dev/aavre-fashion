import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, Search } from 'lucide-react';
import { productApi, catalogApi } from '../services/api';
import { useDocumentMeta } from '../utils/seo';
import { SafeImage } from '../components/ui/SafeImage';
import { ProductCard } from '../components/product/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';

export function CollectionPage({ mode = 'all' }) {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [filtersMeta, setFiltersMeta] = useState({ sizes: [], colors: [], categories: [], priceRange: { min: 0, max: 30000 } });
  const [collectionInfo, setCollectionInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const gender = mode === 'men' || mode === 'women' ? mode : '';
  const activeCategory = searchParams.get('category') || '';
  const activeSize = searchParams.get('size') || '';
  const activeColor = searchParams.get('color') || '';
  const activeSort = searchParams.get('sort') || 'featured';
  const activeMaxPrice = searchParams.get('maxPrice') || '';
  const activeInStock = searchParams.get('inStock') === 'true';
  const activeQuery = searchParams.get('q') || '';
  const [localSearch, setLocalSearch] = useState(activeQuery);

  const pageTitle =
    mode === 'men'
      ? 'Menswear'
      : mode === 'women'
      ? 'Womenswear'
      : mode === 'new-arrivals'
      ? 'New Arrivals'
      : mode === 'search'
      ? activeQuery
        ? `Search: "${activeQuery}"`
        : 'Search Catalogue'
      : collectionInfo?.name || 'Collection';

  useDocumentMeta({ title: pageTitle });

  useEffect(() => {
    setLocalSearch(activeQuery);
  }, [activeQuery]);

  useEffect(() => {
    productApi
      .filters(gender)
      .then((res) => setFiltersMeta(res.filters))
      .catch(() => {});
  }, [gender]);

  useEffect(() => {
    if (mode === 'collection' && slug) {
      catalogApi
        .collectionBySlug(slug)
        .then((res) => setCollectionInfo(res.collection))
        .catch(() => setCollectionInfo(null));
    } else {
      setCollectionInfo(null);
    }
  }, [mode, slug]);

  useEffect(() => {
    let active = true;
    async function fetchProducts() {
      setLoading(true);
      try {
        const params = {
          sort: activeSort,
          limit: 24,
        };
        if (gender) params.gender = gender;
        if (mode === 'new-arrivals') params.newArrival = 'true';
        if (mode === 'collection' && slug) params.collection = slug;
        if (activeCategory) params.category = activeCategory;
        if (activeSize) params.size = activeSize;
        if (activeColor) params.color = activeColor;
        if (activeMaxPrice) params.maxPrice = activeMaxPrice;
        if (activeInStock) params.inStock = 'true';
        if (activeQuery) params.search = activeQuery;

        const res = await productApi.list(params);
        if (!active) return;
        setProducts(res.products || []);
        setPagination(res.pagination || { total: 0, page: 1, pages: 1 });
      } catch {
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchProducts();
    return () => {
      active = false;
    };
  }, [mode, slug, gender, activeCategory, activeSize, activeColor, activeSort, activeMaxPrice, activeInStock, activeQuery]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const clearFilters = () => {
    const next = new URLSearchParams();
    if (activeQuery && mode === 'search') next.set('q', activeQuery);
    setSearchParams(next);
  };

  const handleInlineSearch = (e) => {
    e.preventDefault();
    updateParam('q', localSearch.trim());
  };

  const bannerImage =
    mode === 'men'
      ? '/images/men/men-editorial.jpg'
      : mode === 'women'
      ? '/images/women/women-editorial.jpg'
      : mode === 'collection' && collectionInfo?.bannerImage
      ? collectionInfo.bannerImage
      : mode === 'new-arrivals'
      ? '/images/campaigns/hero-campaign.jpg'
      : null;

  const hasFilters = Boolean(activeCategory || activeSize || activeColor || activeMaxPrice || activeInStock);

  const FilterPanel = () => (
    <div className="space-y-8">
      {/* Category */}
      <div>
        <p className="label-micro mb-3.5 text-obsidian">Category</p>
        <ul className="space-y-2">
          <li>
            <button
              type="button"
              onClick={() => updateParam('category', '')}
              className={`text-xs transition-colors ${!activeCategory ? 'text-burgundy font-medium underline underline-offset-4' : 'text-stone hover:text-obsidian'}`}
            >
              All Categories
            </button>
          </li>
          {(filtersMeta.categories || []).map((cat) => (
            <li key={cat._id}>
              <button
                type="button"
                onClick={() => updateParam('category', cat.slug)}
                className={`text-xs transition-colors ${
                  activeCategory === cat.slug
                    ? 'text-burgundy font-medium underline underline-offset-4'
                    : 'text-stone hover:text-obsidian'
                }`}
              >
                {cat.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Size */}
      <div className="pt-6 border-t border-border">
        <p className="label-micro mb-3.5 text-obsidian">Size</p>
        <div className="flex flex-wrap gap-2">
          {(filtersMeta.sizes || []).map((size) => {
            const selected = activeSize === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => updateParam('size', selected ? '' : size)}
                className={`min-w-[40px] px-2.5 py-1.5 text-[11px] border transition-colors ${
                  selected
                    ? 'bg-obsidian text-ivory border-obsidian'
                    : 'bg-transparent text-obsidian border-border hover:border-obsidian'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* Colour */}
      <div className="pt-6 border-t border-border">
        <p className="label-micro mb-3.5 text-obsidian">Colour</p>
        <div className="space-y-2">
          {(filtersMeta.colors || []).map((c) => {
            const selected = activeColor === c.name;
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => updateParam('color', selected ? '' : c.name)}
                className={`flex items-center gap-2.5 text-xs transition-colors ${
                  selected ? 'text-burgundy font-medium' : 'text-stone hover:text-obsidian'
                }`}
              >
                <span
                  style={{ backgroundColor: c.hex }}
                  className={`w-3.5 h-3.5 border ${selected ? 'border-burgundy ring-1 ring-burgundy' : 'border-obsidian/25'}`}
                />
                <span>{c.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Price */}
      <div className="pt-6 border-t border-border">
        <div className="flex items-center justify-between mb-3">
          <p className="label-micro text-obsidian">Max Price</p>
          <span className="text-xs text-stone">
            {activeMaxPrice ? `₹${Number(activeMaxPrice).toLocaleString('en-IN')}` : 'Any'}
          </span>
        </div>
        <input
          type="range"
          min={2000}
          max={26000}
          step={1000}
          value={activeMaxPrice || 26000}
          onChange={(e) => updateParam('maxPrice', Number(e.target.value) >= 26000 ? '' : e.target.value)}
          className="w-full accent-burgundy"
        />
      </div>

      {/* Availability */}
      <div className="pt-6 border-t border-border">
        <label className="flex items-center gap-2.5 text-xs text-obsidian cursor-pointer">
          <input
            type="checkbox"
            checked={activeInStock}
            onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
            className="accent-burgundy w-3.5 h-3.5"
          />
          <span>In stock only</span>
        </label>
      </div>

      {hasFilters && (
        <button
          type="button"
          onClick={clearFilters}
          className="text-[10px] uppercase tracking-[0.2em] text-burgundy border-b border-burgundy pb-0.5"
        >
          Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <div>
      {/* Editorial Banner Header */}
      <section className="border-b border-border bg-ivory-deep/50">
        <div className={`container-editorial py-12 lg:py-16 ${bannerImage ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-center' : ''}`}>
          <div className={bannerImage ? 'lg:col-span-7' : 'max-w-2xl'}>
            <p className="label-micro text-burgundy mb-2">
              {mode === 'collection' && collectionInfo?.season
                ? collectionInfo.season
                : mode === 'new-arrivals'
                ? 'Seasonal Dispatch'
                : 'AAVRÉ Catalogue'}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-obsidian leading-[1.06]">
              {pageTitle}
            </h1>
            <p className="mt-4 text-sm text-stone leading-relaxed max-w-xl">
              {mode === 'men'
                ? 'Disciplined contemporary menswear combining unbleached khadi, tropical wool-linen tailoring, and restrained ceremonial forms.'
                : mode === 'women'
                ? 'Fluid silhouettes rendered in raw mulberry silk, Chanderi organza, and breathable organic linen.'
                : mode === 'new-arrivals'
                ? 'Our latest small-batch pieces straight from the Mumbai atelier.'
                : mode === 'collection' && collectionInfo?.description
                ? collectionInfo.description
                : 'Explore contemporary silhouettes crafted across India’s heritage weaving clusters.'}
            </p>
            {mode === 'search' && (
              <form onSubmit={handleInlineSearch} className="mt-6 flex max-w-lg gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-stone absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={localSearch}
                    onChange={(e) => setLocalSearch(e.target.value)}
                    placeholder="Search garments, fabrics, colours..."
                    className="input-editorial pl-10 bg-white"
                  />
                </div>
                <button type="submit" className="btn-primary !px-6">
                  Search
                </button>
              </form>
            )}
          </div>
          {bannerImage && (
            <div className="lg:col-span-5 hidden sm:block">
              <SafeImage
                src={bannerImage}
                alt={pageTitle}
                aspectClass="aspect-[16/10]"
                className="object-cover object-[center_22%]"
              />
            </div>
          )}
        </div>
      </section>

      {/* Toolbar */}
      <div className="border-b border-border bg-ivory sticky top-[72px] z-30">
        <div className="container-editorial py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-obsidian border border-obsidian px-3.5 py-2"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} /> Filters
            </button>
            <p className="text-xs text-stone">
              {loading ? 'Loading catalogue...' : `${pagination.total} piece${pagination.total === 1 ? '' : 's'}`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="sort-select" className="hidden sm:inline label-micro">
              Sort
            </label>
            <select
              id="sort-select"
              value={activeSort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="bg-transparent border border-border px-3 py-2 text-xs text-obsidian focus:outline-none focus:border-obsidian"
            >
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container-editorial py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 pr-6 border-r border-border">
          <FilterPanel />
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-5 sm:gap-x-7 gap-y-10">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-20 text-center border border-border bg-white/40 px-6">
              <p className="font-serif text-3xl text-obsidian mb-3">No pieces match your selection.</p>
              <p className="text-sm text-stone max-w-md mx-auto mb-6">
                Try adjusting your active filters or search terms to discover other silhouettes in our
                current edit.
              </p>
              <button type="button" onClick={clearFilters} className="btn-outline">
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 sm:gap-x-7 gap-y-10">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-obsidian/50" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative w-[84%] max-w-sm h-full bg-ivory border-r border-border overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-border">
              <h3 className="font-serif text-2xl">Filters</h3>
              <button type="button" onClick={() => setMobileFilterOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterPanel />
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="btn-primary w-full mt-8"
            >
              Show {pagination.total} Pieces
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
