import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { SafeImage } from '../ui/SafeImage';
import { formatINR, getDiscountPercent } from '../../utils/format';
import { useWishlist } from '../../context/WishlistContext';

export function ProductCard({ product }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const saved = isWishlisted(product._id);
  const discount = getDiscountPercent(product.price, product.originalPrice);
  const primaryImage = product.images?.[0];
  const secondaryImage = product.images?.[1];

  return (
    <article className="group flex flex-col">
      <div className="relative overflow-hidden bg-ivory-deep border border-border/50">
        <Link to={`/product/${product.slug}`} className="block relative aspect-[3/4] overflow-hidden">
          <SafeImage
            src={primaryImage?.url}
            alt={primaryImage?.alt || product.name}
            aspectClass="w-full h-full"
            className="transition-transform duration-700 ease-editorial group-hover:scale-[1.04]"
          />
          {secondaryImage?.url && (
            <SafeImage
              src={secondaryImage.url}
              alt={secondaryImage.alt || `${product.name} alternate view`}
              loading="lazy"
              containerClassName="!absolute inset-0 z-[2] pointer-events-none opacity-0 transition-opacity duration-500 ease-editorial group-hover:opacity-100"
              aspectClass="w-full h-full"
            />
          )}
        </Link>

        {/* Minimal editorial tags */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {product.isNewArrival && (
            <span className="bg-ivory/95 text-obsidian px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.2em] border border-border/60">
              New
            </span>
          )}
          {discount > 0 && (
            <span className="bg-burgundy text-white px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.18em]">
              −{discount}%
            </span>
          )}
          {product.stock === 0 && (
            <span className="bg-obsidian/90 text-ivory px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.18em]">
              Sold Out
            </span>
          )}
        </div>

        {/* Wishlist toggle */}
        <button
          type="button"
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product);
          }}
          className={`absolute top-3 right-3 w-9 h-9 flex items-center justify-center border transition-colors duration-300 ${
            saved
              ? 'bg-burgundy text-white border-burgundy'
              : 'bg-ivory/90 text-obsidian border-border/70 hover:bg-obsidian hover:text-ivory hover:border-obsidian'
          }`}
        >
          <Heart className="w-4 h-4" strokeWidth={1.5} fill={saved ? 'currentColor' : 'none'} />
        </button>

        {/* Subtle hover bar */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-editorial bg-obsidian/92 text-ivory px-4 py-2.5 flex items-center justify-between text-[10px] uppercase tracking-[0.2em]">
          <span>Select Size</span>
          <span>{product.sizes?.join(' · ')}</span>
        </div>
      </div>

      <div className="pt-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[10px] uppercase tracking-[0.18em] text-stone truncate">
            {product.category?.name || product.gender}
          </span>
          {product.colors?.length > 0 && (
            <div className="flex items-center gap-1.5 shrink-0">
              {product.colors.slice(0, 3).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  style={{ backgroundColor: c.hex }}
                  className="w-2.5 h-2.5 border border-obsidian/25"
                />
              ))}
            </div>
          )}
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="font-serif text-lg sm:text-[19px] leading-snug text-obsidian hover:text-burgundy transition-colors"
        >
          {product.name}
        </Link>

        <div className="mt-1.5 flex items-center gap-2.5 text-sm">
          <span className="text-obsidian font-normal">{formatINR(product.price)}</span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="text-stone line-through text-xs">{formatINR(product.originalPrice)}</span>
          )}
        </div>
      </div>
    </article>
  );
}
