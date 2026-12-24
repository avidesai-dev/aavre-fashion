import { Link } from 'react-router-dom';
import { useDocumentMeta } from '../utils/seo';

export function NotFoundPage() {
  useDocumentMeta({ title: 'Page Not Found' });
  return (
    <div className="py-24 lg:py-32 text-center container-editorial">
      <p className="label-micro text-burgundy mb-3">404</p>
      <h1 className="font-serif text-5xl sm:text-6xl text-obsidian mb-4">Page Not Found</h1>
      <p className="text-sm text-stone max-w-md mx-auto mb-8">
        The page you are looking for has moved or no longer exists in the AAVRÉ archive.
      </p>
      <Link to="/" className="btn-primary">Return Home</Link>
    </div>
  );
}
