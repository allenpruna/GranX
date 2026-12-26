import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard';
import { SectionTitle } from '../components/Common';
import { Carousel } from '../components/Carousel';
import { Reveal } from '../components/Reveal';
import { Accordion } from '../components/Accordion';

import type { Product } from '../data/products';
import { staticProducts } from '../data/products';
export type { Product } from '../data/products';

const reviews = [
  {
    name: 'Marcus L.',
    rating: 5,
    text: 'Build quality and battery life are exactly as advertised. Support answered within a day and the device feels premium.',
  },
  {
    name: 'Priya S.',
    rating: 5,
    text: 'Setup was instant and the display is stunning. Easily my new daily driver for work and travel.',
  },
  {
    name: 'Tom K.',
    rating: 4,
    text: 'Great value for the price. Would buy again for my travel setup, and the trade-in process was simple.',
  },
];

export default function Home() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="relative">
      <section className="relative flex min-h-[100dvh] flex-col justify-center overflow-hidden px-4 pt-24 pb-32 lg:px-8">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-accent/20 bg-brand-accent/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-accent">
              New arrivals
            </span>
            <h1 className="mt-4 text-5xl font-bold leading-tight tracking-tight text-brand-text md:text-7xl">
              Power, refined.
              <br />
              <span className="text-brand-accent">GranX smartphones.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-brand-muted md:text-xl">
              The future fits in your hand. Discover flagship devices with authentic warranty, secure checkout, and fast delivery.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link to="/catalog" className="btn-primary">
                Shop Now
              </Link>
              <Link to="/catalog" className="btn-secondary">
                Explore Products
              </Link>
            </div>
            <div className="mt-12 flex flex-wrap items-center gap-8 text-xs text-brand-muted">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-brand-accent" /> 18-month warranty
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-brand-accent" /> Secure checkout
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-brand-accent" /> Authentic devices
              </div>
            </div>
          </div>
          <div
            className="relative flex h-[600px] w-full items-center justify-center"
            onMouseMove={(e) => {
              const el = e.currentTarget;
              const rect = el.getBoundingClientRect();
              const x = (e.clientX - rect.left) / rect.width - 0.5;
              const y = (e.clientY - rect.top) / rect.height - 0.5;
              const img = el.querySelector('img');
              if (img) {
                (img as HTMLElement).style.transform = `translate3d(${x * 24}px, ${y * 24}px, 0) scale(${1 + Math.min(Math.abs(x) + Math.abs(y), 1) * 0.08})`;
              }
            }}
            onMouseLeave={(e) => {
              const img = e.currentTarget.querySelector('img');
              if (img) (img as HTMLElement).style.transform = 'translate3d(0,0,0) scale(1)';
            }}
          >
            <img
              src="/images/products/GranXInfinite.png"
              alt="GranX Infinite"
              className="relative z-10 w-full max-w-lg self-center drop-shadow-[0_30px_60px_rgba(0,0,0,0.6)] will-change-transform md:max-w-xl"
              loading="eager"
              draggable={false}
            />
          </div>
        </div>
      </section>

      <Reveal className="mb-20 px-4 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <SectionTitle title="Featured Products" subtitle="Our most recommended devices right now." />
          </div>
          <Link to="/catalog?sort=featured" className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-brand-accent hover:underline">
            View all <span aria-hidden>→</span>
          </Link>
        </div>
        <div className="mt-8">
          <Carousel ariaLabel="Featured products">
            {featured.map((p) => (
              <div key={p.id} className="w-[85%] shrink-0 sm:w-[60%] lg:w-[40%]">
                <ProductCard product={p} onAdd={(variantId) => addVariant(p, variantId)} />
              </div>
            ))}
          </Carousel>
        </div>
      </Reveal>

      <Reveal className="mb-20 px-4 lg:px-8">
        <SectionTitle title="Customer Reviews" subtitle="Real feedback from people who live with GranX devices." />
        <div className="mt-8">
          <Carousel ariaLabel="Customer reviews">
            {reviews.map((review) => (
              <div key={review.name} className="w-[85%] shrink-0 sm:w-[60%] lg:w-[40%]">
                <div className="card flex h-full flex-col p-6">
                  <div className="mb-3 flex items-center gap-1 text-brand-accent" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <span key={i}>★</span>
                    ))}
                  </div>
                  <p className="mb-4 flex-1 text-sm leading-relaxed text-brand-text">“{review.text}”</p>
                  <p className="text-xs font-medium text-brand-muted">{review.name}</p>
                </div>
              </div>
            ))}
          </Carousel>
        </div>
      </Reveal>

      <Reveal className="mb-20 px-4 lg:px-8">
        <div className="rounded-3xl border border-brand-border bg-brand-black/40 p-10 text-center md:p-16">
          <SectionTitle title="Spring Upgrade Event" subtitle="Trade in your current device and get credit toward a new GranX smartphone." />
          <div className="mt-8 flex justify-center">
            <Link to="/catalog" className="btn-primary">
              Shop the event
            </Link>
          </div>
          <div className="mx-auto mt-10 max-w-3xl text-left">
            <Accordion
              items={[
                {
                  title: 'How does trade-in work?',
                  content: 'Add your current device to a trade-in quote, compare your credit, and check out online. We’ll coordinate pickup or drop-off and ship your new GranX device.',
                },
                {
                  title: 'What credit can I get?',
                  content: 'Trade-in value depends on your device’s model, condition, and storage. You’ll see an exact quote before committing, and any difference is applied to your order.',
                },
                {
                  title: 'Is there a deadline?',
                  content: 'The Spring Upgrade Event runs through the end of the season. Act early to lock in your credit and ensure availability.',
                },
              ]}
            />
          </div>
        </div>
      </Reveal>

      <Reveal className="mb-20 px-4 lg:px-8">
        <SectionTitle title="Why shop with us?" subtitle="The little things that make buying a device easier." />
        <div className="mx-auto mt-8 max-w-3xl">
          <Accordion
            items={[
              {
                title: 'Authentic Products',
                content: 'Sourced directly from manufacturers and authorized distributors, with documentation to back it up.',
              },
              {
                title: 'Official Warranty',
                content: 'Every device includes manufacturer warranty documentation, so you’re covered from day one.',
              },
              {
                title: 'Secure Shopping',
                content: 'Encrypted checkout and protected customer accounts keep your data and payment safe.',
              },
              {
                title: 'Reliable Support',
                content: 'Repair, warranty, and order assistance from a real team, reachable whenever you need it.',
              },
            ]}
          />
        </div>
      </Reveal>

      <Reveal className="px-4 pb-32 lg:px-8">
        <div className="rounded-3xl border border-brand-accent/30 bg-gradient-to-b from-brand-accent/5 to-transparent p-12 text-center md:p-20">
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
