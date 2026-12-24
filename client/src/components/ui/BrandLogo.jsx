import { Link } from 'react-router-dom';

export function BrandLogo({ variant = 'dark', size = 'md', showDescriptor = false }) {
  const textColor = variant === 'light' ? 'text-ivory' : 'text-obsidian';
  const subColor = variant === 'light' ? 'text-ivory/65' : 'text-stone';
  const strokeColor = variant === 'light' ? '#F3EFE8' : '#211C1B';

  const wordmarkSize =
    size === 'lg' ? 'text-3xl tracking-[0.28em]' : size === 'sm' ? 'text-xl tracking-[0.24em]' : 'text-2xl tracking-[0.26em]';

  return (
    <Link to="/" className="inline-flex flex-col items-center group focus:outline-none">
      <span className="inline-flex items-center gap-2.5">
        <svg
          width="18"
          height="20"
          viewBox="0 0 18 20"
          fill="none"
          aria-hidden="true"
          className="shrink-0 transition-transform duration-500 group-hover:scale-105"
        >
          <path
            d="M2 18V8.5C2 4.35786 5.13401 1 9 1C12.866 1 16 4.35786 16 8.5V18"
            stroke={strokeColor}
            strokeWidth="1.15"
          />
          <path d="M5.5 18L9 7L12.5 18" stroke="#773B43" strokeWidth="1.15" />
          <line x1="6.8" y1="14" x2="11.2" y2="14" stroke={strokeColor} strokeWidth="1" />
        </svg>
        <span className={`font-serif font-medium leading-none uppercase ${wordmarkSize} ${textColor}`}>
          AAVRÉ
        </span>
      </span>
      {showDescriptor && (
        <span className={`mt-1.5 text-[8.5px] uppercase tracking-[0.32em] ${subColor}`}>
          Contemporary Indian Wardrobe
        </span>
      )}
    </Link>
  );
}
