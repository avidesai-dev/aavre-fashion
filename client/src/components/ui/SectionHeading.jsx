import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  actionLabel,
  actionTo,
  align = 'left',
  dark = false,
}) {
  const centered = align === 'center';
  return (
    <div
      className={`flex flex-col ${
        centered ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between'
      } gap-5 mb-10 md:mb-14`}
    >
      <div className={centered ? 'max-w-2xl' : 'max-w-xl'}>
        {eyebrow && (
          <p
            className={`text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.24em] mb-3 ${
              dark ? 'text-sand' : 'text-burgundy'
            }`}
          >
            {eyebrow}
          </p>
        )}
        <h2
          className={`font-serif text-3xl sm:text-4xl lg:text-[46px] font-normal leading-[1.08] tracking-[-0.01em] ${
            dark ? 'text-ivory' : 'text-obsidian'
          }`}
        >
          {title}
        </h2>
        {subtitle && (
          <p
            className={`mt-3 text-sm leading-relaxed ${
              dark ? 'text-ivory/75' : 'text-stone'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>

      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className={`group inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] pb-1 border-b transition-colors shrink-0 ${
            dark
              ? 'text-ivory border-ivory/40 hover:border-sand hover:text-sand'
              : 'text-obsidian border-obsidian/40 hover:border-burgundy hover:text-burgundy'
          }`}
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.5} />
        </Link>
      )}
    </div>
  );
}
