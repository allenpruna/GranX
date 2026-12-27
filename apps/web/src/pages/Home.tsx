import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard';
import { SectionTitle } from '../components/Common';

import type { Product } from '../data/products';
import { staticProducts } from '../data/products';
export type { Product } from '../data/products';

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
      <div className="mx-auto w-full max-w-7xl px-6 py-24">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Hero */}
      <section className="mx-auto w-full max-w-7xl px-6 pt-24 pb-32">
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
              className="w-full max-w-md"
              loading="eager"
            />
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="mx-auto w-full max-w-7xl px-6 py-24">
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
