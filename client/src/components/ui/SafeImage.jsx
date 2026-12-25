import { useState, useEffect, useRef } from 'react';

export function SafeImage({
  src,
  alt,
  className = '',
  containerClassName = '',
  aspectClass = '',
  loading = 'eager',
}) {
  const imgRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-ivory-deep border border-border/60 flex flex-col items-center justify-center text-center px-6 select-none ${aspectClass} ${containerClassName}`}
        role="img"
        aria-label={alt || 'AAVRÉ garment preview'}
      >
        <svg
          width="22"
          height="24"
          viewBox="0 0 18 20"
          fill="none"
          aria-hidden="true"
          className="mb-2 opacity-40"
        >
          <path
            d="M2 18V8.5C2 4.35786 5.13401 1 9 1C12.866 1 16 4.35786 16 8.5V18"
            stroke="#211C1B"
            strokeWidth="1.1"
          />
          <path d="M5.5 18L9 7L12.5 18" stroke="#773B43" strokeWidth="1.1" />
        </svg>
        <span className="font-serif text-lg tracking-[0.26em] text-obsidian/40 uppercase">
          AAVRÉ
        </span>
        <span className="mt-1 text-[9px] uppercase tracking-[0.22em] text-stone/80">
          Visual Unavailable
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-ivory-deep ${aspectClass} ${containerClassName}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-ivory-deep animate-pulse pointer-events-none"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt || 'AAVRÉ contemporary Indian garment'}
        loading={loading}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`relative z-[1] w-full h-full object-cover object-center ${className}`}
      />
    </div>
  );
}
