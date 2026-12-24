import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { catalogApi } from '../services/api';
import { useDocumentMeta } from '../utils/seo';
import { SafeImage } from '../components/ui/SafeImage';
import { PageLoader } from '../components/ui/Skeleton';

export function CollectionsIndexPage() {
  useDocumentMeta({
    title: 'Collections',
    description: 'Explore seasonal and archive collections by AAVRÉ.',
  });
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    catalogApi
      .collections()
      .then((res) => setCollections(res.collections || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="py-14 lg:py-20">
      <div className="container-editorial">
        <div className="max-w-2xl mb-14">
          <p className="label-micro text-burgundy mb-3">Seasonal Capsules</p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-obsidian leading-[1.06]">
            The Collections
          </h1>
          <p className="mt-4 text-sm text-stone leading-relaxed">
            Each AAVRÉ collection explores a distinct regional textile, architectural reference, and
            tonal study—produced in limited quantities.
          </p>
        </div>

        <div className="space-y-16">
          {collections.map((col, idx) => (
            <article
              key={col._id}
              className={`grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border-b border-border pb-16 ${
                idx % 2 === 1 ? 'lg:flex-row-reverse' : ''
              }`}
            >
              <div className={`lg:col-span-7 ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                <Link to={`/collections/${col.slug}`} className="block group overflow-hidden">
                  <SafeImage
                    src={col.bannerImage || col.cardImage}
                    alt={col.name}
                    aspectClass="aspect-[16/10]"
                    className="transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </Link>
              </div>
              <div className={`lg:col-span-5 space-y-4 ${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
                <p className="label-micro text-sand">{col.season}</p>
                <h2 className="font-serif text-3xl sm:text-4xl text-obsidian">{col.name}</h2>
                <p className="text-sm text-stone leading-relaxed">{col.description}</p>
                <p className="text-xs text-stone">{col.productCount || 0} pieces available</p>
                <div className="pt-2">
                  <Link to={`/collections/${col.slug}`} className="btn-outline">
                    Explore Collection <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
