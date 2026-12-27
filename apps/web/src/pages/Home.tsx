import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard';
import { SectionTitle } from '../components/Common';
import { Carousel } from '../components/Carousel';
import { Reveal } from '../components/Reveal';

import type { Product } from '../data/products';
import { staticProducts } from '../data/products';
export type { Product } from '../data/products';

const specs = [
  { title: 'All-day battery', text: 'Up to 28 hours of mixed use on a single charge.' },
  { title: 'Pro camera system', text: 'Triple lens with optical zoom and night mode.' },
  { title: '120 Hz display', text: 'Smooth scrolling and responsive gaming.' },
  { title: 'Titanium build', text: 'Lightweight, durable, and premium to the touch.' },
];

export default function Home() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const heroRef = useRef<HTMLElement>(null);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      setMouse({
        x: (e.clientX - rect.left) / rect.width - 0.5,
        y: (e.clientY - rect.top) / rect.height - 0.5,
      });
    };
    const onLeave = () => setMouse({ x: 0, y: 0 });
    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);
    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const fetchPage = useCallback(async () => {
    setLoading(true);
    setFeatured(staticProducts);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPage();
  }, [fetchPage]);

  const addVariant = useCallback(
    (product: Product, variantId: string) => {
      if (!user) {
        navigate(`/login?next=/product/${product.id}`);
        return;
      }
      addItem(variantId, 1).catch(() => {});
    },
    [user, addItem, navigate]
  );

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-12 lg:px-8">
        <SectionTitle title="Featured" subtitle="Explore this week's highlighted devices." />
        <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  const mx = mouse.x;
  const my = mouse.y;

  return (
    <div className="relative">
      <section
        ref={heroRef}
        className="relative flex min-h-[100dvh] items-center overflow-hidden px-4 perspective lg:px-8"
      >
        {/* Ambient depth layers */}
        <div
          className="pointer-events-none absolute -left-32 top-1/4 h-72 w-72 rounded-full bg-brand-accent/20 blur-[120px] transition-transform duration-300 ease-out"
          style={{ transform: `translate3d(${mx * -60}px, ${my * -60}px, 0)` }}
        />
        <div
          className="pointer-events-none absolute -right-32 bottom-1/4 h-96 w-96 rounded-full bg-brand-violet/20 blur-[140px] transition-transform duration-300 ease-out"
          style={{ transform: `translate3d(${mx * 60}px, ${my * 60}px, 0)` }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
            transform: `translate3d(${mx * -20}px, ${my * -20}px, 0)`,
          }}
        />

        {/* Floating geometric shapes */}
        <div
          className="pointer-events-none absolute left-[12%] top-[20%] h-16 w-16 rounded-2xl border border-brand-accent/30 bg-brand-accent/5 backdrop-blur-sm transition-transform duration-300 ease-out preserve-3d"
          style={{ transform: `translate3d(${mx * 40}px, ${my * 40}px, 40px) rotateX(${my * 20}deg) rotateY(${mx * 20}deg)` }}
        />
        <div
          className="pointer-events-none absolute right-[15%] top-[28%] h-12 w-12 rounded-full border border-brand-violet/40 bg-brand-violet/10 backdrop-blur-sm transition-transform duration-300 ease-out preserve-3d"
          style={{ transform: `translate3d(${mx * -50}px, ${my * -30}px, 60px) rotateX(${my * -15}deg) rotateY(${mx * -15}deg)` }}
        />
        <div
          className="pointer-events-none absolute bottom-[22%] left-[18%] h-20 w-20 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-sm transition-transform duration-300 ease-out preserve-3d"
          style={{ transform: `translate3d(${mx * 30}px, ${my * 20}px, 30px) rotateX(${my * 10}deg) rotateY(${mx * 10}deg)` }}
        />

        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-2">
          {/* Text column */}
          <div
            className="transition-transform duration-300 ease-out"
            style={{ transform: `translate3d(${mx * 8}px, ${my * 8 - scrollY * 0.15}px, 0)` }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-accent/30 bg-brand-accent/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-accent backdrop-blur">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-accent" /> New arrival
            </span>
            <h1 className="mt-6 text-6xl font-bold leading-[0.95] tracking-tight text-brand-text md:text-8xl">
              Power,
              <br />
              <span className="bg-gradient-to-r from-brand-accent to-brand-violet bg-clip-text text-transparent">refined.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-brand-muted md:text-lg">
              The future fits in your hand. Flagship devices, authentic warranty, fast delivery.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link to="/catalog" className="btn-primary">
                Shop Now
              </Link>
              <Link to="/catalog" className="btn-secondary">
                Explore
              </Link>
            </div>
          </div>

          {/* Product column */}
          <div
            className="flex items-center justify-center transition-transform duration-300 ease-out preserve-3d"
            style={{
              transform: `translate3d(${mx * 20}px, ${my * 20 - scrollY * 0.25}px, 0) rotateX(${my * -12}deg) rotateY(${mx * 12}deg)`,
            }}
          >
            <img
              src="/images/products/GranXInfinite.png"
              alt="GranX Infinite"
              className="w-full max-w-[520px] drop-shadow-[0_60px_80px_rgba(0,0,0,0.7)] will-change-transform float-3d"
              loading="eager"
              draggable={false}
            />
          </div>
        </div>

        {/* Scroll indicator */}
        <div
          className="pointer-events-none absolute bottom-8 left-1/2 z-20 -translate-x-1/2 transition-opacity duration-300"
          style={{ opacity: Math.max(0, 1 - scrollY / 300) }}
        >
          <div className="flex flex-col items-center gap-2 text-xs text-brand-muted">
            <span>Scroll</span>
            <div className="h-8 w-px bg-gradient-to-b from-brand-accent to-transparent" />
          </div>
        </div>
      </section>

      {/* Product showcase */}
      <Reveal className="px-4 py-24 lg:px-8">
        <div className="mx-auto w-full max-w-7xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <SectionTitle title="The lineup" subtitle="Four devices. One ecosystem." />
            </div>
            <Link to="/catalog" className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-brand-accent hover:underline">
              View all <span aria-hidden>→</span>
            </Link>
          </div>
          <div className="mt-10">
            <Carousel ariaLabel="Product lineup">
              {featured.map((p) => (
                <div key={p.id} className="w-[85%] shrink-0 sm:w-[60%] lg:w-[40%]">
                  <div className="card-3d">
                    <ProductCard product={p} onAdd={(variantId) => addVariant(p, variantId)} />
                  </div>
                </div>
              ))}
            </Carousel>
          </div>
        </div>
      </Reveal>

      {/* Specs strip */}
      <Reveal className="px-4 py-24 lg:px-8">
        <div className="mx-auto w-full max-w-7xl">
          <SectionTitle title="Engineered for everything" subtitle="Built to last, designed to impress." />
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {specs.map((s, i) => (
              <div
                key={s.title}
                className="card-3d glass glow rounded-2xl p-6"
                style={{ transitionDelay: `${i * 60}ms` }}
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-brand-accent/20 bg-brand-accent/5 text-brand-accent">
                  ✦
                </div>
                <h4 className="mb-2 font-semibold text-brand-text">{s.title}</h4>
                <p className="text-sm leading-relaxed text-brand-muted">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      {/* Final CTA */}
      <Reveal className="px-4 pb-32 lg:px-8">
        <div className="glass glow mx-auto w-full max-w-5xl rounded-3xl p-12 text-center md:p-20">
          <h2 className="mb-4 text-3xl font-bold text-brand-text md:text-4xl">Ready to upgrade?</h2>
          <p className="mx-auto mb-8 max-w-xl text-brand-muted">Browse the full catalog and configure your next smartphone.</p>
          <Link to="/catalog" className="btn-primary">
            Explore the catalog
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
