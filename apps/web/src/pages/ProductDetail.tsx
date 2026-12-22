import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api, currency } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { useToast } from '../lib/toast';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { SectionTitle, EmptyState } from '../components/Common';
import { ProductCard } from '../components/ProductCard';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addItem } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [product, setProduct] = useState<any>(null);
  const [related, setRelated] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [quantity, setQuantity] = useState(1);
  const [mainImage, setMainImage] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([api.get(`/products/${id}`), api.get('/products?limit=12')])
      .then(([prodData, catData]) => {
        const p = (prodData as any).product;
        setProduct(p);
        setMainImage(p.images?.[0] || p.imageUrl);
        const all = (catData as any).products || [];
        setRelated(all.filter((r: any) => r.id !== p.id && r.brand === p.brand).slice(0, 4));
        const defaultVariant = p.variants.find((v: any) => v.active && v.stock > 0) || p.variants[0];
        if (defaultVariant) {
          setSelectedVariant(defaultVariant);
          setQuantity(Math.min(1, defaultVariant.stock));
        }
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  const variantMatch = useCallback(
    (storage: string, ram: string | null, color: string) => {
      if (!product) return null;
      return product.variants.find(
        (v: any) => v.storage === storage && v.ram === ram && v.color === color
      );
    },
    [product]
  );

  const handleAdd = useCallback(() => {
    if (!user) {
      navigate(`/login?next=/product/${id}`);
      return;
    }
    if (!selectedVariant) {
      notify('This configuration is not available.', 'error');
      return;
    }
    if (quantity > selectedVariant.stock) {
      notify(`Only ${selectedVariant.stock} unit(s) available.`, 'error');
      return;
    }
    addItem(selectedVariant.id, quantity)
      .then(() => notify(`${selectedVariant.quantity ? '' : ''}Added ${quantity} × ${product?.name} to cart`, 'success'))
      .catch((err: any) => notify(err.message || 'Unable to add to cart', 'error'));
  }, [user, id, navigate, notify, selectedVariant, quantity, product]);

  const handleBuyNow = useCallback(() => {
    if (!user) {
      navigate(`/login?next=/product/${id}`);
      return;
    }
    if (!selectedVariant) return;
    addItem(selectedVariant.id, quantity)
      .then(() => navigate('/checkout'))
      .catch((err: any) => notify(err.message || 'Unable to proceed', 'error'));
  }, [user, id, navigate, notify, selectedVariant, quantity]);

  const inStock = selectedVariant ? selectedVariant.active && selectedVariant.stock > 0 : false;
  const configurable = product ? product.variants.some((v: any) => v.active && v.stock > 0) : false;

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7"><div className="h-96 rounded-2xl bg-brand-panel animate-pulse" /></div>
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="h-8 w-3/4 bg-brand-panel rounded animate-pulse" />
            <div className="h-5 w-full bg-brand-panel rounded animate-pulse" />
            <div className="h-4 w-full bg-brand-panel rounded animate-pulse" />
            <div className="h-4 w-1/2 bg-brand-panel rounded animate-pulse" />
            <div className="h-10 bg-brand-panel rounded animate-pulse" />
            <div className="h-10 bg-brand-panel rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-24 text-center">
        <EmptyState title="Product not found" description="The smartphone you requested doesn’t exist." action={<Link to="/catalog" className="btn-secondary">Browse catalog</Link>} />
      </div>
    );
  }

  const storages: string[] = (Array.from(new Set(product.variants.map((v: any) => String(v.storage)))) as unknown as string[]);
  const rams: string[] = (Array.from(new Set(product.variants.map((v: any) => String(v.ram ?? '')))) as unknown as string[]);
  const colors: string[] = (Array.from(new Set(product.variants.map((v: any) => String(v.color)))) as unknown as string[]);
  const price = selectedVariant?.price ?? product.minPrice ?? 0;
  const original = product.minPrice != null && price < product.minPrice ? product.minPrice : null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 lg:px-8">
      <nav className="mb-6 text-xs text-brand-muted">
        <Link to="/catalog" className="hover:text-brand-accent">Catalog</Link> <span className="mx-1 text-brand-muted">/</span> <span className="text-brand-text">{product.name}</span>
      </nav>

      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <div className="relative h-[560px] rounded-2xl overflow-hidden border border-brand-border bg-brand-black/30">
            <img src={mainImage} alt={product.name} className="w-full h-full object-cover transition-opacity duration-300" loading="eager" />
            <button
              onClick={() => {
                const images = product.images.filter((img: string) => img !== mainImage);
                setMainImage(images.length ? images[0] : product.images[0] || product.imageUrl);
              }}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-white/10 backdrop-blur text-brand-text hover:bg-white/20 transition-colors"
              aria-label="Next image"
            >
              ▶
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {[product.imageUrl, ...product.images].map((img: string, i: number) => (
              <button
                key={i}
                onClick={() => setMainImage(img)}
                className={`w-16 h-16 rounded-xl object-cover border-2 transition-all ${mainImage === img ? 'border-brand-accent scale-105' : 'border-transparent hover:border-brand-border/50'}`}
              >
                <img src={img} alt="" className="w-full h-full object-cover rounded-xl" loading="lazy" />
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div>
            <span className="text-xs font-semibold text-brand-accent uppercase tracking-wider">{product.brand}</span>
            {product.isNew && (
              <span className="ml-3 px-2 py-0.5 rounded text-[10px] font-bold text-brand-accent border border-brand-accent/20 bg-brand-accent/10">New</span>
            )}
            <h1 className="mt-2 text-3xl font-bold text-brand-text leading-tight">{product.name}</h1>
            <p className="mt-3 text-brand-muted leading-relaxed">{product.description}</p>
          </div>

          <div className="rounded-xl border border-brand-border bg-brand-panel p-5">
            <div className="flex items-baseline gap-2 mb-3">
              <span className="text-3xl font-bold text-brand-text">{currency(price)}</span>
              {original && <span className="text-lg text-brand-muted line-through">{currency(original)}</span>}
              <span className="ml-auto text-xs text-brand-muted">{product.status}</span>
            </div>
            <p className="text-xs text-brand-muted mb-4">Price shown for selected configuration. Taxes and shipping calculated at checkout.</p>

            <div className="space-y-5">
              <div>
                <p className="label">Storage</p>
                <div className="flex gap-2">
                  {storages.map((s) => {
                    const matched = product.variants.find((v: any) => v.storage === s && (!selectedVariant || v.ram === selectedVariant.ram && v.color === selectedVariant.color));
                    return (
                      <button
                        key={s}
                        onClick={() => {
                          const v = variantMatch(s, selectedVariant?.ram ?? null, selectedVariant?.color ?? null) || product.variants.find((vv: any) => vv.storage === s);
                          if (v) setSelectedVariant(v);
                        }}
                        disabled={!matched}
                        className={`px-3 py-1.5 rounded text-xs font-medium transition-all ${matched ? 'bg-brand-accent text-brand-black shadow-neon' : 'border border-brand-border/50 bg-white/5 text-brand-muted hover:text-brand-text'}`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="label">RAM</p>
                <div className="flex gap-2">
                  {rams.map((r) => {
                    const matched = product.variants.find((v: any) => v.ram === r && (!selectedVariant || v.storage === selectedVariant.storage && v.color === selectedVariant.color));
                    return (
                      <button
                        key={r}
                        onClick={() => {
                          const v = variantMatch(selectedVariant?.storage ?? null, r, selectedVariant?.color ?? null) || product.variants.find((vv: any) => vv.ram === r);
                          if (v) setSelectedVariant(v);
                        }}
                        disabled={!matched}
                        className={`px-3 py-1.5 rounded text-xs font-medium transition-all ${matched ? 'bg-brand-accent text-brand-black shadow-neon' : 'border border-brand-border/50 bg-white/5 text-brand-muted hover:text-brand-text'}`}
                      >
                        {r}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="label">Color</p>
                <div className="flex gap-2">
                  {colors.map((c) => {
                    const matched = product.variants.find((v: any) => v.color === c && (!selectedVariant || v.storage === selectedVariant.storage && v.ram === selectedVariant.ram));
                    const colorMap: Record<string, string> = { Black: '#0f1115', White: '#f4f6f9', Blue: '#0a101b', Teal: '#0d0f16', Purple: '#2a143a', Gray: '#12151b', Silver: '#f4f6f9', Charcoal: '#0f1115', Graphite: '#0c0e13', 'Mineral Gray': '#12151b', 'Ocean Blue': '#0a101b', 'Veil Teal': '#0d0f16', 'Glow Purple': '#2a143a', 'Titanium Black': '#0b0d11', 'Natural Titanium': '#e8ecf2', 'Phantom White': '#f0f2f5', 'Mystic Black': '#050709', Obsidian: '#050709', Hazel: '#12151b', Ocean: '#0a101b' };
                    return (
                      <button
                        key={c}
                        onClick={() => {
                          const v = variantMatch(selectedVariant?.storage ?? null, selectedVariant?.ram ?? null, c) || product.variants.find((vv: any) => vv.color === c);
                          if (v) setSelectedVariant(v);
                        }}
                        disabled={!matched}
                        className={`w-8 h-8 rounded-full transition-all border-2 ${matched ? 'ring-2 ring-brand-accent scale-105' : 'border-brand-border/50'} ${colorMap[c] || '#9aa3af'} ${!matched ? 'opacity-50' : ''}`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-brand-border/50">
              <p className="label">Quantity</p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || !inStock}
                  className="p-1.5 rounded border border-brand-border text-brand-text hover:bg-white/5"
                >
                  −
                </button>
                <Input type="number" value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))} className="w-16 text-center" />
                <button
                  onClick={() => setQuantity((q) => Math.min(selectedVariant?.stock ?? 1, q + 1))}
                  disabled={quantity >= (selectedVariant?.stock ?? 1) || !inStock}
                  className="p-1.5 rounded border border-brand-border text-brand-text hover:bg-white/5"
                >
                  +
                </button>
                <span className="ml-auto text-xs text-brand-muted">Max {selectedVariant?.stock ?? 0}</span>
              </div>
              {!inStock && <p className="mt-2 text-xs text-rose-400">This configuration is out of stock.</p>}
            </div>

            <div className="mt-5 flex flex-col sm:flex-row gap-3">
              <Button variant="primary" onClick={handleAdd} disabled={!inStock || !configurable || loading} className="flex-1">
                {selectedVariant ? 'Add to Cart' : 'Configuration unavailable'}
              </Button>
              <Button onClick={handleBuyNow} disabled={!inStock || !configurable || loading} className="flex-1">
                Buy Now
              </Button>
            </div>
          </div>

          <div className="space-y-5">
            <SectionTitle title="Technical specifications" link={<button className="text-sm text-brand-accent hover:underline">View all</button>} />
            <div className="rounded-xl border border-brand-border bg-brand-panel overflow-hidden">
              <table className="w-full text-left text-sm">
                <tbody className="border-y border-brand-border/50">
                  {Object.entries(product.specs || {}).map(([key, value]) => (
                    <tr key={key} className="group hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3 text-brand-muted w-1/3">{key}</td>
                      <td className="px-4 py-3 text-brand-text">{String(value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="rounded-xl border border-brand-border bg-brand-panel p-5">
              <h4 className="font-semibold text-brand-text mb-2">Warranty</h4>
              <p className="text-brand-muted">{product.warranty || 'Standard manufacturer warranty.'}</p>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <div className="lg:col-span-12">
            <SectionTitle title="You may also like" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} onAdd={(variantId) => {
                  if (!user) { navigate(`/login?next=/product/${p.id}`); return; }
                  addItem(variantId, 1).catch(() => {});
                }} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
