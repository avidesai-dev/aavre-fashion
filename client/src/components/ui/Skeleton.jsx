export function ProductCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[3/4] bg-ivory-deep border border-border/40" />
      <div className="pt-4 space-y-2">
        <div className="h-2.5 w-1/3 bg-ivory-deep" />
        <div className="h-4 w-3/4 bg-ivory-deep" />
        <div className="h-3 w-1/4 bg-ivory-deep" />
      </div>
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
      <span className="font-serif text-2xl tracking-[0.3em] text-obsidian/70 uppercase">AAVRÉ</span>
      <div className="w-24 h-px bg-border overflow-hidden">
        <div className="w-1/2 h-full bg-obsidian animate-pulse" />
      </div>
    </div>
  );
}
