import { useCallback, useRef, useState } from 'react';

interface CarouselProps {
  children: React.ReactNode[];
  ariaLabel?: string;
}

export function Carousel({ children, ariaLabel = 'Carousel' }: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const scrollTo = useCallback((next: number) => {
    const track = trackRef.current;
    if (!track) return;
    const clamped = Math.max(0, Math.min(next, children.length - 1));
    const step = track.clientWidth;
    track.scrollTo({ left: clamped * step, behavior: 'smooth' });
    setIndex(clamped);
  }, [children.length]);

  const canPrev = index > 0;
  const canNext = index < children.length - 1;

  return (
    <div className="relative">
      <div
        ref={trackRef}
        role="region"
        aria-label={ariaLabel}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth scrollbar-hide pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&>div]:min-w-0 [&>div]:scroll-snap-align:start"
      >
        {children}
      </div>
      <div className="mt-6 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => scrollTo(index - 1)}
          disabled={!canPrev}
          aria-label="Previous"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-border bg-brand-panel text-brand-text transition-colors hover:border-brand-accent/60 disabled:opacity-30"
        >
          ←
        </button>
        <div className="flex items-center gap-2">
          {children.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Slide ${i + 1}`}
              onClick={() => scrollTo(i)}
              className={`h-2 rounded-full transition-all ${i === index ? 'w-6 bg-brand-accent' : 'w-2 bg-brand-border hover:bg-brand-muted'}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => scrollTo(index + 1)}
          disabled={!canNext}
          aria-label="Next"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-border bg-brand-panel text-brand-text transition-colors hover:border-brand-accent/60 disabled:opacity-30"
        >
          →
        </button>
      </div>
    </div>
  );
}
