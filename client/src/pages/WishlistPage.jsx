import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useDocumentMeta } from '../utils/seo';
import { ProductCard } from '../components/product/ProductCard';

export function WishlistPage() {
  useDocumentMeta({ title: 'Saved Wishlist' });
  const { products } = useWishlist();

  return (
    <div className="py-12 lg:py-20 min-h-[65vh]">
      <div className="container-editorial">
        <div className="border-b border-border pb-8 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="label-micro text-burgundy mb-2">Curated Selection</p>
            <h1 className="font-serif text-4xl sm:text-5xl text-obsidian">Your Wishlist</h1>
          </div>
          <p className="text-xs text-stone">{products.length} saved piece{products.length === 1 ? '' : 's'}</p>
        </div>

        {products.length === 0 ? (
          <div className="py-20 text-center border border-border bg-white/40 px-6">
            <Heart className="w-8 h-8 text-stone/60 mx-auto mb-4" strokeWidth={1.2} />
            <h2 className="font-serif text-3xl text-obsidian mb-3">Your wishlist is quietly empty.</h2>
            <p className="text-sm text-stone max-w-md mx-auto mb-8">
              Save pieces you wish to return to as you explore our menswear, womenswear, and seasonal
              archive capsules.
            </p>
            <Link to="/collections" className="btn-primary">
              Explore Collections <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 sm:gap-x-7 gap-y-10">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
