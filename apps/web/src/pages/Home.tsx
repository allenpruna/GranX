import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, currency } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { Button } from '../components/Button';
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard';
import { SectionTitle, EmptyState, Skeleton } from '../components/Common';

export interface Product {
  id: string;
  name: string;
  brand: string;
  description: string;
  imageUrl: string;
  isNew: boolean;
  minPrice: number | null;
  maxPrice: number | null;
  stock: number;
  status: string;
  variantCount: number;
  variants: Array<{ id: string; storage: string; color: string; price: number; stock: number; active: boolean }>;
}

export default function Home() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [featured, setFeatured] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPage = useCallback(async () => {
    setLoading(true);
    try {
      const [featuredData, bestData, newData, filtersData] = await Promise.all([
        api.get('/products?limit=8&sort=featured'),
        api.get('/products?limit=8&sort=best_selling'),
        api.get('/products?limit=8&newArrivals=true'),
        api.get('/products/filters'),
      ]);
      setFeatured((featuredData as any).products);
      setBestSellers((bestData as any).products);
      setNewArrivals((newData as any).products);
      setBrands((filtersData as any).brands);
    } catch {
      /* empty states handled */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPage();
  }, [fetchPage]);

  const handleAdd = useCallback((product: Product) => {
    if (!user) {
      navigate(`/login?next=/product/${product.id}`);
      return;
    }
    const variant = product.variants.find((v) => v.active && v.stock > 0);
    if (!variant) return;
    addItem(variant.id, 1).catch(() => {});
  }, [user, addItem, navigate]);

  const heroProduct = featured[0];
  const price = heroProduct?.variants[0]?.price ?? heroProduct?.minPrice ?? 0;

  const renderSection = (title: string, subtitle: string | undefined, items: Product[], linkTo: string) => (
    <section className="mb-20" key={title}>
      <div className="flex items-center justify-between mb-8">
        <SectionTitle title={title} subtitle={subtitle} />
        <Link to={linkTo} className="inline-flex items-center gap-2 text-sm font-semibold text-brand-accent hover:underline">
          View all <span>→</span>
        </Link>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
        {items.length === 0 ? (
          <div className="col-span-full"><EmptyState title="No products" description="Check back soon." /></div>
        ) : (
          items.map((p) => (
            <ProductCard key={p.id} product={p} onAdd={(variantId) => {
              if (!user) { navigate(`/login?next=/product/${p.id}`); return; }
              addItem(variantId, 1).catch(() => {});
            }} />
          ))
        )}
      </div>
    </section>
  );

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <SectionTitle title="Featured" subtitle="Explore this week's highlighted devices." />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
          {[0, 1, 2, 3].map((i) => <ProductCardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <section className="relative pt-24 pb-32 px-4 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[url('/images/hero.svg')] bg-center bg-no-repeat bg-contain opacity-20" />
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-accent/20 bg-brand-accent/10 px-3 py-1 text-[11px] font-bold text-brand-accent uppercase tracking-wider">
              New arrivals
            </span>
            <h1 className="mt-4 text-5xl md:text-7xl font-bold text-brand-text tracking-tight leading-tight">
              Power, refined.<br />
              <span className="text-brand-accent">GranX smartphones.</span>
            </h1>
            <p className="mt-6 text-lg md:text-xl text-brand-muted max-w-md leading-relaxed">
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
            <div className="mt-12 flex items-center gap-8 text-xs text-brand-muted">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-brand-accent" /> 18-month warranty
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-brand-accent" /> Secure checkout
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-brand-accent" /> Authentic devices
              </div>
            </div>
          </div>
          <div
            className="relative h-[600px] w-full flex items-center justify-center"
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
              className="relative z-10 w-full max-w-lg md:max-w-xl self-center will-change-transform drop-shadow-[0_30px_60px_rgba(0,0,0,0.6)]"
              loading="eager"
              draggable={false}
            />
          </div>
        </div>
      </section>

      {renderSection('Featured Products', 'Our most recommended devices right now.', featured, '/catalog?sort=featured')}
      {renderSection('Best Sellers', 'Customer favorites, proven and popular.', bestSellers, '/catalog?sort=best_selling')}
      {renderSection('New Arrivals', 'Recently added to the GranX catalog.', newArrivals, '/catalog?newArrivals=true')}

      <section className="mb-20 px-4 lg:px-8">
        <SectionTitle title="Featured Brands" />
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-10 items-center">
          {brands.length === 0 ? (
            <span className="col-span-full text-brand-muted">Loading brands…</span>
          ) : (
            brands.map((brand) => (
              <div key={brand} className="flex flex-col items-center gap-3 group cursor-pointer" onClick={() => navigate(`/catalog?brand=${brand}`)}>
                <div className="w-24 h-12 rounded-xl border border-brand-border/50 bg-white/5 flex items-center justify-center text-xs font-medium text-brand-muted group-hover:border-brand-accent/50 group-hover:bg-brand-accent/5 transition-colors">
                  {brand}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="mb-20 px-4 lg:px-8">
        <div className="rounded-3xl border border-brand-border bg-brand-black/40 p-10 md:p-16 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-brand-text mb-4">Spring upgrade event</h2>
          <p className="text-brand-muted max-w-xl mx-auto mb-8">Trade in your current device and get credit toward a new GranX smartphone. Limited-time offer.</p>
          <Link to="/catalog" className="btn-primary">Shop the event</Link>
        </div>
      </section>

      <section className="mb-20 px-4 lg:px-8">
        <SectionTitle title="Why shop with us?" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
          {[
            { title: 'Authentic Products', text: 'Sourced directly from manufacturers and authorized distributors.' },
            { title: 'Official Warranty', text: 'Every device includes manufacturer warranty documentation.' },
            { title: 'Secure Shopping', text: 'Encrypted checkout and protected customer accounts.' },
            { title: 'Reliable Support', text: 'Repair, warranty, and order assistance from our team.' },
          ].map((feature) => (
            <div key={feature.title} className="rounded-2xl border border-brand-border bg-brand-panel p-6">
              <div className="w-12 h-12 rounded-xl border border-brand-accent/20 bg-brand-accent/5 flex items-center justify-center text-brand-accent mb-4">
                ✦
              </div>
              <h4 className="font-semibold text-brand-text mb-2">{feature.title}</h4>
              <p className="text-sm text-brand-muted leading-relaxed">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-4 lg:px-8 pb-32">
        <div className="rounded-3xl border border-brand-accent/30 bg-gradient-to-b from-brand-accent/5 to-transparent p-12 md:p-20 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-brand-text mb-4">Ready to upgrade?</h2>
          <p className="text-brand-muted max-w-xl mx-auto mb-8">Browse the full catalog and configure your next smartphone.</p>
          <Link to="/catalog" className="btn-primary">Explore the catalog</Link>
        </div>
      </section>
    </div>
  );
}
