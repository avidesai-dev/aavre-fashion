import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Heart, Truck, RotateCcw, ShieldCheck, ChevronDown, Minus, Plus } from 'lucide-react';
import { productApi } from '../services/api';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { useDocumentMeta } from '../utils/seo';
import { formatINR, getDiscountPercent, getRecentlyViewed, pushRecentlyViewed } from '../utils/format';
import { SafeImage } from '../components/ui/SafeImage';
import { ProductCard } from '../components/product/ProductCard';
import { PageLoader } from '../components/ui/Skeleton';

export function ProductDetailPage() {
  const { slug } = useParams();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState('details');
  const [adding, setAdding] = useState(false);

  useDocumentMeta({
    title: product?.name || 'Product Detail',
    description: product?.subtitle || product?.description,
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveImg(0);
    setSelectedSize('');
    setSelectedColor('');
    setQuantity(1);
    productApi
      .get(slug)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setRelated(res.related || []);
        if (res.product?.colors?.length === 1) {
          setSelectedColor(res.product.colors[0].name);
        }
        const prev = getRecentlyViewed().filter((p) => p._id !== res.product._id);
        setRecent(prev.slice(0, 4));
        pushRecentlyViewed(res.product);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) return <PageLoader />;
  if (!product) {
    return (
      <div className="container-editorial py-24 text-center">
        <h1 className="font-serif text-4xl mb-4">Piece Not Found</h1>
        <p className="text-sm text-stone mb-8">This garment may have been archived from our current edit.</p>
        <Link to="/collections" className="btn-primary">
          Explore Collections
        </Link>
      </div>
    );
  }

  const saved = isWishlisted(product._id);
  const discount = getDiscountPercent(product.price, product.originalPrice);

  const selectedVariantStock = (() => {
    if (!selectedSize || !selectedColor) return product.stock;
    if (product.variants?.length) {
      const match = product.variants.find(
        (v) => v.size === selectedSize && v.color.toLowerCase() === selectedColor.toLowerCase()
      );
      return match ? match.stock : 0;
    }
    return product.stock;
  })();

  const handleAddToBag = async () => {
    if (!selectedColor) {
      showToast('Please select a colour before adding to your bag.', 'error');
      return;
    }
    if (!selectedSize) {
      showToast('Please select a size before adding to your bag.', 'error');
      return;
    }
    if (selectedVariantStock < 1) {
      showToast('This variant is currently sold out.', 'error');
      return;
    }
    setAdding(true);
    await addItem(product, selectedSize, selectedColor, quantity);
    setAdding(false);
  };

  const accordions = [
    {
      id: 'details',
      title: 'Fabric & Construction',
      content: (
        <div className="space-y-2 text-xs text-stone leading-relaxed">
          <p>{product.fabricDetails || 'Handloom natural fibre blend tailored in small runs.'}</p>
          <p>{product.fitNotes}</p>
          <p className="pt-1 text-obsidian/70">SKU: {product.sku}</p>
        </div>
      ),
    },
    {
      id: 'care',
      title: 'Garment Care',
      content: (
        <ul className="space-y-1.5 text-xs text-stone list-disc pl-4">
          {(product.careInstructions || []).map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ul>
      ),
    },
    {
      id: 'shipping',
      title: 'Delivery & Returns',
      content: (
        <p className="text-xs text-stone leading-relaxed">
          Complimentary express delivery across India on orders above ₹5,000. Standard delivery arrives
          within 4–6 business days. Unworn garments with tags may be exchanged or returned within 14 days.
        </p>
      ),
    },
  ];

  return (
    <div className="py-8 sm:py-12 lg:py-16">
      <div className="container-editorial">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-[10px] uppercase tracking-[0.18em] text-stone mb-8 flex flex-wrap gap-2">
          <Link to="/" className="hover:text-obsidian">Home</Link>
          <span>/</span>
          <Link to={`/${product.gender === 'women' ? 'women' : 'men'}`} className="hover:text-obsidian">
            {product.gender}
          </Link>
          {product.category && (
            <>
              <span>/</span>
              <span className="text-obsidian">{product.category.name}</span>
            </>
          )}
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
          {/* Gallery */}
          <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
            {product.images?.length > 1 && (
              <div className="flex sm:flex-col gap-3 sm:w-20 shrink-0 overflow-x-auto">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveImg(i)}
                    className={`border transition-colors shrink-0 w-16 sm:w-full ${
                      activeImg === i ? 'border-obsidian' : 'border-border opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeImage src={img.url} alt={img.alt || product.name} aspectClass="aspect-[3/4]" />
                  </button>
                ))}
              </div>
            )}
            <div className="flex-1">
              <SafeImage
                src={product.images?.[activeImg]?.url}
                alt={product.images?.[activeImg]?.alt || product.name}
                aspectClass="aspect-[3/4]"
                loading="eager"
              />
            </div>
          </div>

          {/* Info Panel */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="border-b border-border pb-6">
              <div className="flex items-center gap-3 mb-2">
                <p className="label-micro text-burgundy">
                  {product.category?.name || product.gender}
                </p>
                {product.isNewArrival && (
                  <span className="text-[9px] uppercase tracking-[0.2em] border border-border px-2 py-0.5 text-obsidian">
                    New Arrival
                  </span>
                )}
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] leading-[1.08] text-obsidian">
                {product.name}
              </h1>
              {product.subtitle && <p className="mt-2 text-sm text-stone">{product.subtitle}</p>}

              <div className="mt-5 flex items-baseline gap-3">
                <span className="text-2xl font-normal text-obsidian">{formatINR(product.price)}</span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <>
                    <span className="text-sm text-stone line-through">{formatINR(product.originalPrice)}</span>
                    <span className="text-[11px] uppercase tracking-[0.16em] text-burgundy">
                      Save {discount}%
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1 text-[11px] text-stone">Inclusive of all taxes (GST).</p>
            </div>

            <p className="py-6 text-sm leading-relaxed text-obsidian/85">{product.description}</p>

            {/* Colour Selector */}
            {product.colors?.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="label-micro text-obsidian">Colour</span>
                  <span className="text-xs text-stone">{selectedColor || 'Select a colour'}</span>
                </div>
                <div className="flex flex-wrap gap-3">
                  {product.colors.map((c) => {
                    const active = selectedColor === c.name;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c.name)}
                        aria-label={`Select colour ${c.name}`}
                        className={`flex items-center gap-2 px-3 py-2 border text-xs transition-colors ${
                          active
                            ? 'border-obsidian bg-white text-obsidian'
                            : 'border-border text-stone hover:border-obsidian'
                        }`}
                      >
                        <span
                          style={{ backgroundColor: c.hex }}
                          className="w-3.5 h-3.5 border border-obsidian/25"
                        />
                        <span>{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size Selector */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2.5">
                <span className="label-micro text-obsidian">Size</span>
                <span className="text-xs text-stone">
                  {selectedSize
                    ? selectedColor
                      ? selectedVariantStock > 0
                        ? `${selectedVariantStock} left in stock`
                        : 'Out of stock'
                      : `Selected: ${selectedSize}`
                    : 'Select a size'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {(product.sizes || []).map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[52px] px-4 py-2.5 text-xs border transition-colors ${
                        active
                          ? 'bg-obsidian text-ivory border-obsidian'
                          : 'bg-white/50 text-obsidian border-border hover:border-obsidian'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Actions */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="flex items-center border border-border bg-white/60 w-fit">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-3 text-obsidian hover:bg-ivory-deep transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, selectedVariantStock || 10), q + 1))}
                  className="px-3.5 py-3 text-obsidian hover:bg-ivory-deep transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={adding || product.stock === 0}
                onClick={handleAddToBag}
                className="btn-primary flex-1"
              >
                {product.stock === 0
                  ? 'Sold Out'
                  : adding
                  ? 'Adding...'
                  : 'Add to Bag'}
              </button>

              <button
                type="button"
                aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
                onClick={() => toggleWishlist(product)}
                className={`px-4 py-3 border transition-colors flex items-center justify-center ${
                  saved
                    ? 'bg-burgundy text-white border-burgundy'
                    : 'border-obsidian text-obsidian hover:bg-obsidian hover:text-ivory'
                }`}
              >
                <Heart className="w-4 h-4" strokeWidth={1.5} fill={saved ? 'currentColor' : 'none'} />
              </button>
            </div>

            {/* Trust notes */}
            <div className="grid grid-cols-3 gap-3 py-5 border-y border-border text-center">
              <div className="flex flex-col items-center gap-1.5">
                <Truck className="w-4 h-4 text-sand" strokeWidth={1.4} />
                <span className="text-[10px] uppercase tracking-[0.14em] text-stone">Free Ship 5K+</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <RotateCcw className="w-4 h-4 text-sand" strokeWidth={1.4} />
                <span className="text-[10px] uppercase tracking-[0.14em] text-stone">14-Day Return</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-sand" strokeWidth={1.4} />
                <span className="text-[10px] uppercase tracking-[0.14em] text-stone">Handloom Auth</span>
              </div>
            </div>

            {/* Accordions */}
            <div className="mt-2 divide-y divide-border border-b border-border">
              {accordions.map((acc) => {
                const isOpen = openAccordion === acc.id;
                return (
                  <div key={acc.id}>
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(isOpen ? '' : acc.id)}
                      className="w-full py-4 flex items-center justify-between text-left text-[11px] uppercase tracking-[0.2em] text-obsidian"
                    >
                      <span>{acc.title}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                        strokeWidth={1.5}
                      />
                    </button>
                    {isOpen && <div className="pb-5">{acc.content}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-20 pt-16 border-t border-border">
            <h2 className="font-serif text-3xl sm:text-4xl text-obsidian mb-10">You May Also Appreciate</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-7 gap-y-10">
              {related.map((item) => (
                <ProductCard key={item._id} product={item} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed */}
        {recent.length > 0 && (
          <section className="mt-20 pt-16 border-t border-border">
            <h2 className="font-serif text-3xl sm:text-4xl text-obsidian mb-10">Recently Viewed</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-7 gap-y-10">
              {recent.map((item) => (
                <ProductCard key={item._id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
