import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard';
import { SectionTitle } from '../components/Common';

import type { Product } from '../data/products';
import { staticProducts } from '../data/products';
export type { Product } from '../data/products';

const features = [
  {
    title: 'Pro camera system',
    text: 'Triple lens with optical zoom and a dedicated night mode for low-light detail.',
  },
  {
    title: '120 Hz display',
    text: 'A fluid, responsive screen built for scrolling, gaming, and everything between.',
  },
  {
    title: 'All-day battery',
    text: 'Up to 28 hours of mixed use, with fast charging that keeps you going.',
  },
  {
    title: 'Titanium build',
    text: 'Lightweight and durable, with a premium feel and a design that lasts.',
  },
];

export default function Home() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);

  const fetchPage = useCallback(async () => {
    setLoading(true);
    setFeatured(staticProducts);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPage();
  }, [fetchPage]);

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const start = window.innerHeight * 0.9;
      const end = window.innerHeight * 0.2;
      const p = (start - rect.top) / (start - end);
      setProgress(Math.min(1, Math.max(0, p)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
      <div className="mx-auto w-full max-w-7xl px-6 py-24">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  const phoneStyle = {
    transform: `perspective(1200px) rotateX(${progress * 35}deg) rotateY(${progress * -70}deg) scale(${0.72 + progress * 0.28})`,
  };

  return (
    <div>
      {/* Hero */}
      <section className="mx-auto w-full max-w-7xl px-6 pt-24 pb-24">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          <div>
            <p className="text-sm font-medium uppercase tracking-widest text-brand-muted">New arrival</p>
            <h1 className="mt-4 text-5xl font-semibold leading-[1.05] tracking-tight text-brand-text md:text-7xl">
              Power, refined.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-brand-muted">
              The future fits in your hand. Discover flagship devices with authentic warranty, secure checkout, and fast delivery.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link to="/catalog" className="btn-primary">
                Shop Now
              </Link>
              <Link to="/catalog" className="btn-secondary">
                Explore Products
              </Link>
            </div>
          </div>
          <div className="flex justify-center">
            <img
              src="/images/products/GranXInfinite.png"
              alt="GranX Infinite"
              className="w-full max-w-xl"
              loading="eager"
            />
          </div>
        </div>
      </section>

      {/* Features with 3D phone */}
      <section ref={sectionRef} className="mx-auto w-full max-w-7xl px-6 py-32">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          <div className="flex justify-center">
            <div className="flex h-[520px] w-full max-w-md items-center justify-center" style={{ perspective: '1400px' }}>
              <img
                src="/images/products/GranXInfinite.png"
                alt="GranX Infinite"
                className="h-full max-h-full object-contain"
                style={phoneStyle}
              />
            </div>
          </div>
          <div>
            <SectionTitle title="Features" subtitle="Everything you need, nothing you don't." />
            <div className="mt-8 space-y-6">
              {features.map((f, i) => (
                <div
                  key={f.title}
                  className="transition-all duration-700 ease-out"
                  style={{ opacity: 0.45 + progress * 0.55, transform: `translateY(${(1 - progress) * 24}px)`, transitionDelay: `${i * 80}ms` }}
                >
                  <h3 className="text-lg font-semibold text-brand-text">{f.title}</h3>
                  <p className="mt-1 text-base leading-relaxed text-brand-muted">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="mx-auto w-full max-w-7xl px-6 pb-24">
        <div className="flex items-end justify-between gap-4">
          <SectionTitle title="Featured Products" subtitle="Our most recommended devices right now." />
          <Link to="/catalog" className="shrink-0 text-sm font-medium text-brand-muted hover:text-brand-text">
            View all →
          </Link>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} onAdd={(variantId) => addVariant(p, variantId)} />
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-7xl px-6 pb-32">
        <div className="rounded-3xl bg-brand-panel px-8 py-16 text-center md:px-16">
          <h2 className="text-3xl font-semibold tracking-tight text-brand-text md:text-4xl">Ready to upgrade?</h2>
          <p className="mx-auto mt-4 max-w-xl text-brand-muted">
            Browse the full catalog and configure your next smartphone.
          </p>
          <div className="mt-8">
            <Link to="/catalog" className="btn-primary">
              Explore the catalog
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
