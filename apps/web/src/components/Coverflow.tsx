import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProductCard } from './ProductCard';
import type { Product } from '../data/products';

interface CoverflowProps {
  items: Product[];
  onAdd: (product: Product, variantId: string) => void;
}

export function Coverflow({ items, onAdd }: CoverflowProps) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<number | null>(null);

  const go = useCallback((next: number) => {
    setActive(((next % items.length) + items.length) % items.length);
  }, [items.length]);

  // Auto-rotate
  useEffect(() => {
    if (paused || items.length <= 1) return;
    timerRef.current = window.setInterval(() => {
      setActive((a) => (a + 1) % items.length);
    }, 3500);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [paused, items.length]);

  return (
    <div
      className="relative mx-auto w-full max-w-5xl perspective"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="relative flex h-[420px] items-center justify-center preserve-3d"
        style={{ perspective: '1400px', transformStyle: 'preserve-3d' }}
      >
        {items.map((p, i) => {
          let offset = i - active;
          // shortest path around
          const half = items.length / 2;
          if (offset > half) offset -= items.length;
          if (offset < -half) offset += items.length;
          const abs = Math.abs(offset);
          const isActive = offset === 0;
          const translateX = offset * 260;
          const translateZ = -abs * 220;
          const rotateY = offset * -45;
          const scale = isActive ? 1 : 0.78;
          const opacity = abs > 2 ? 0 : 1 - abs * 0.25;
          return (
            <div
              key={p.id}
              onClick={() => !isActive && go(i)}
              className="absolute left-1/2 top-1/2 w-[260px] -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-out cursor-pointer"
              style={{
                transform: `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                opacity,
                zIndex: items.length - abs,
                transformStyle: 'preserve-3d',
                pointerEvents: abs > 2 ? 'none' : 'auto',
              }}
            >
              <div
                className={`transition-all duration-500 ${isActive ? 'glow' : ''}`}
                style={{ transform: isActive ? 'translateZ(40px)' : 'translateZ(0)' }}
              >
                <ProductCard product={p} onAdd={(vid) => onAdd(p, vid)} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Controls */}
      <div className="mt-8 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => go(active - 1)}
          aria-label="Previous product"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-brand-border bg-brand-panel text-brand-text transition-colors hover:border-brand-accent/60"
        >
          ←
        </button>
        <div className="flex items-center gap-2">
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Show product ${i + 1}`}
              onClick={() => go(i)}
              className={`h-2 rounded-full transition-all ${i === active ? 'w-8 bg-brand-accent' : 'w-2 bg-brand-border hover:bg-brand-muted'}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(active + 1)}
          aria-label="Next product"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-brand-border bg-brand-panel text-brand-text transition-colors hover:border-brand-accent/60"
        >
          →
        </button>
      </div>

      <div className="mt-6 text-center">
        <Link to="/catalog" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-accent hover:underline">
          View all products <span aria-hidden>→</span>
        </Link>
      </div>
    </div>
  );
}
