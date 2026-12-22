import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { api, currency } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { ProductCard } from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/ProductCard';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { SectionTitle, EmptyState, Skeleton } from '../components/Common';

interface FilterState {
  q: string;
  brand: string;
  storage: string;
  ram: string;
  minPrice: string;
  maxPrice: string;
  availability: string;
  newArrivals: boolean;
  bestSellers: boolean;
  sort: string;
}

export default function Catalog() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [filters, setFilters] = useState<FilterState>({
    q: searchParams.get('q') ?? '',
    brand: searchParams.get('brand') ?? '',
    storage: searchParams.get('storage') ?? '',
    ram: searchParams.get('ram') ?? '',
    minPrice: searchParams.get('minPrice') ?? '',
    maxPrice: searchParams.get('maxPrice') ?? '',
    availability: searchParams.get('availability') ?? 'all',
    newArrivals: searchParams.get('newArrivals') === 'true',
    bestSellers: searchParams.get('bestSellers') === 'true',
    sort: searchParams.get('sort') ?? 'featured',
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [data, setData] = useState<{ products: any[]; total: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [brands, setBrands] = useState<string[]>([]);
  const [storages, setStorages] = useState<string[]>([]);
  const [rams, setRams] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState({ min: 0, max: 0 });

  const params = useMemo(() => {
    const p = new URLSearchParams();
    if (filters.q) p.set('q', filters.q);
    if (filters.brand) p.set('brand', filters.brand);
    if (filters.storage) p.set('storage', filters.storage);
    if (filters.ram) p.set('ram', filters.ram);
    if (filters.minPrice) p.set('minPrice', filters.minPrice);
    if (filters.maxPrice) p.set('maxPrice', filters.maxPrice);
    if (filters.availability !== 'all') p.set('availability', filters.availability);
    if (filters.newArrivals) p.set('newArrivals', 'true');
    if (filters.bestSellers) p.set('bestSellers', 'true');
    p.set('sort', filters.sort);
    p.set('limit', '24');
    p.set('offset', '0');
    return p;
  }, [filters]);

  const fetchPage = useCallback(async () => {
    setLoading(true);
    try {
      const [productsData, filtersData] = await Promise.all([
        api.get(`/products?${params.toString()}`),
        api.get('/products/filters'),
      ]);
      setData(productsData as any);
      setBrands((filtersData as any).brands);
      setStorages((filtersData as any).storages);
      setRams((filtersData as any).rams);
      setPriceRange((filtersData as any).priceRange);
    } catch {
      setData({ products: [], total: 0 });
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchPage();
    setSearchParams(params, { replace: true });
  }, [params, setSearchParams]);

  const handleChange = useCallback((key: keyof FilterState, value: string | boolean) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleSearch = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, q: (e.currentTarget as any).elements['q'].value }));
  }, []);

  const handleAdd = useCallback((product: any) => {
    if (!user) {
      navigate(`/login?next=/product/${product.id}`);
      return;
    }
    const variant = product.variants.find((v: any) => v.active && v.stock > 0);
    if (!variant) return;
    addItem(variant.id, 1).catch(() => {});
  }, [user, addItem, navigate]);

  const sortLabels: Record<string, string> = {
    featured: 'Featured',
    price_asc: 'Price: Low to High',
    price_desc: 'Price: High to Low',
    newest: 'Newest',
    best_selling: 'Best Selling',
    name: 'Alphabetical',
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 lg:px-8">
      <section className="mb-10">
        <SectionTitle title="Product Catalog" subtitle="Browse our smartphone lineup and configure your next device." />
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 mb-6">
          <Input
            name="q"
            placeholder="Search by brand, model, or keyword…"
            defaultValue={filters.q}
            className="flex-1"
          />
          <Button type="submit" variant="primary">Search</Button>
        </form>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <aside className="lg:col-span-3 space-y-6">
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold text-brand-text uppercase tracking-wider mb-3">Brand</p>
                <div className="space-y-2">
                  {brands.map((b) => (
                    <button
                      key={b}
                      onClick={() => handleChange('brand', filters.brand === b ? '' : b)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${filters.brand === b ? 'bg-brand-accent/10 text-brand-accent border border-brand-accent/20' : 'border border-brand-border/50 bg-white/5 text-brand-muted hover:text-brand-text'}`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-brand-text uppercase tracking-wider mb-3">Storage</p>
                <div className="space-y-2">
                  {storages.map((s) => (
                    <button
                      key={s}
                      onClick={() => handleChange('storage', filters.storage === s ? '' : s)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${filters.storage === s ? 'bg-brand-accent/10 text-brand-accent border border-brand-accent/20' : 'border border-brand-border/50 bg-white/5 text-brand-muted hover:text-brand-text'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-brand-text uppercase tracking-wider mb-3">RAM</p>
                <div className="space-y-2">
                  {rams.map((r) => (
                    <button
                      key={r}
                      onClick={() => handleChange('ram', filters.ram === r ? '' : r)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${filters.ram === r ? 'bg-brand-accent/10 text-brand-accent border border-brand-accent/20' : 'border border-brand-border/50 bg-white/5 text-brand-muted hover:text-brand-text'}`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-brand-text uppercase tracking-wider mb-3">Price range</p>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    type="number"
                    placeholder="Min"
                    defaultValue={filters.minPrice}
                    onChange={(e) => handleChange('minPrice', e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="Max"
                    defaultValue={filters.maxPrice}
                    onChange={(e) => handleChange('maxPrice', e.target.value)}
                  />
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-brand-text uppercase tracking-wider mb-3">Availability</p>
                <div className="space-y-2">
                  {['all', 'available', 'out_of_stock'].map((a) => (
                    <button
                      key={a}
                      onClick={() => handleChange('availability', a)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${filters.availability === a ? 'bg-brand-accent/10 text-brand-accent border border-brand-accent/20' : 'border border-brand-border/50 bg-white/5 text-brand-muted hover:text-brand-text'}`}
                    >
                      {a === 'all' ? 'All' : a === 'available' ? 'In stock' : 'Out of stock'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-start gap-2 pt-2">
                <input
                  id="newArrivals"
                  type="checkbox"
                  checked={filters.newArrivals}
                  onChange={() => handleChange('newArrivals', !filters.newArrivals)}
                  className="rounded border-brand-border bg-brand-black text-brand-accent focus:ring-brand-accent"
                />
                <label htmlFor="newArrivals" className="text-sm text-brand-muted cursor-pointer select-none">
                  New arrivals
                </label>
              </div>
              <div className="flex items-start gap-2 pt-2">
                <input
                  id="bestSellers"
                  type="checkbox"
                  checked={filters.bestSellers}
                  onChange={() => handleChange('bestSellers', !filters.bestSellers)}
                  className="rounded border-brand-border bg-brand-black text-brand-accent focus:ring-brand-accent"
                />
                <label htmlFor="bestSellers" className="text-sm text-brand-muted cursor-pointer select-none">
                  Best sellers
                </label>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setFilters({ q: '', brand: '', storage: '', ram: '', minPrice: '', maxPrice: '', availability: 'all', newArrivals: false, bestSellers: false, sort: 'featured' })}>Reset</Button>
            </div>
          </aside>

          <div className="lg:col-span-9">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
              <div>
                <p className="text-sm text-brand-muted">
                  {data?.total ?? 0} product{data?.total !== 1 ? 's' : ''} found
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-brand-muted">Sort by</span>
                <select
                  value={filters.sort}
                  onChange={(e) => handleChange('sort', e.target.value)}
                  className="input border-brand-border bg-brand-black text-xs"
                >
                  {Object.entries(sortLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                {[0, 1, 2, 3, 5, 6, 7, 8].map((i) => <ProductCardSkeleton key={i} />)}
              </div>
            ) : data?.products.length === 0 ? (
              <EmptyState
                title="No products found"
                description="Try adjusting your filters or search terms."
                action={<Button variant="secondary" onClick={() => setFilters({ q: '', brand: '', storage: '', ram: '', minPrice: '', maxPrice: '', availability: 'all', newArrivals: false, bestSellers: false, sort: 'featured' })}>Clear filters</Button>}
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                {(data?.products ?? []).map((p: any) => (
                  <ProductCard key={p.id} product={p} onAdd={(variantId) => {
                    if (!user) { navigate(`/login?next=/product/${p.id}`); return; }
                    addItem(variantId, 1).catch(() => {});
                  }} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
