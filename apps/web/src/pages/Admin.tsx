import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, currency } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { Button } from '../components/Button';
import { Input } from '../components/Input';

const STATUS_ORDER: Record<string, number> = { pending: 0, confirmed: 1, processing: 2, shipped: 3, delivered: 4, cancelled: 5 };

interface ProductForm {
  name: string;
  brand: string;
  description: string;
  category: string;
  imageUrl: string;
  images: string;
  specs: string;
  warranty: string;
  basePrice: string;
  discountPrice: string;
  featured: boolean;
  bestSeller: boolean;
  isNew: boolean;
  status: string;
}
interface VariantForm {
  storage: string;
  ram: string | null;
  color: string;
  price: string;
  stock: string;
  sku: string | null;
}

export default function Admin() {
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [section, setSection] = useState<'overview' | 'products' | 'orders' | 'customers' | 'support' | 'faqs'>('overview');
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [faqs, setFaqs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [newFaq, setNewFaq] = useState({ question: '', answer: '' });
  const [editingFaq, setEditingFaq] = useState<{ id: string; question: string; answer: string; active: boolean } | null>(null);

  const emptyForm = (): ProductForm => ({
    name: '', brand: '', description: '', category: 'Smartphone', imageUrl: '', images: '', specs: '{}', warranty: '',
    basePrice: '', discountPrice: '', featured: false, bestSeller: false, isNew: false, status: 'active',
  });
  const emptyVariant = (): VariantForm => ({ storage: '', ram: '', color: '', price: '', stock: '', sku: '' });
  const [form, setForm] = useState<ProductForm>(emptyForm());
  const [variants, setVariants] = useState<any[]>([]);
  const [newVariant, setNewVariant] = useState<VariantForm>(emptyVariant());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editingProduct) {
      setForm(emptyForm());
      setVariants([]);
      setNewVariant(emptyVariant());
      return;
    }
    setForm({
      name: editingProduct.name || '',
      brand: editingProduct.brand || '',
      description: editingProduct.description || '',
      category: editingProduct.category || 'Smartphone',
      imageUrl: editingProduct.imageUrl || '',
      images: (editingProduct.images || []).join('\n'),
      specs: JSON.stringify(editingProduct.specs || {}, null, 2),
      warranty: editingProduct.warranty || '',
      basePrice: String(editingProduct.basePrice ?? ''),
      discountPrice: String(editingProduct.discountPrice ?? ''),
      featured: Boolean(editingProduct.featured),
      bestSeller: Boolean(editingProduct.bestSeller),
      isNew: Boolean(editingProduct.isNew),
      status: editingProduct.status || 'active',
    });
    setVariants(editingProduct.variants || []);
    setNewVariant(emptyVariant());
  }, [editingProduct]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, p, o, c, t, f] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/products'),
        api.get('/admin/orders'),
        api.get('/admin/customers'),
        api.get('/admin/tickets'),
        api.get('/admin/faqs'),
      ]);
      setStats(s);
      setProducts((p as any).products || []);
      setOrders((o as any).orders || []);
      setCustomers((c as any).customers || []);
      setTickets((t as any).tickets || []);
      setFaqs((f as any).faqs || []);
    } catch (err: any) {
      notify(err.message || 'Unable to load dashboard', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const handleLogout = async () => {
    await api.post('/auth/logout');
    navigate('/');
  };

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'border-brand-accent/20 bg-brand-accent/5 text-brand-accent',
      confirmed: 'border-brand-border/50 text-brand-muted bg-white/5',
      processing: 'border-brand-border/50 text-brand-muted bg-white/5',
      shipped: 'border-brand-border/50 text-brand-muted bg-white/5',
      delivered: 'border-brand-border/50 text-brand-muted bg-white/5',
      cancelled: 'border-rose-500/30 bg-rose-900/20 text-rose-400',
    };
    return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${colors[status] || colors.pending}`}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>;
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center" />;

  // Product editor
  if (editingProduct) {

    const uploadImage = async (file: File) => {
      try {
        const d: any = await api.upload('/admin/upload', file);
        setForm((p: any) => ({ ...p, imageUrl: d.url, images: d.url }));
        notify('Image uploaded.', 'success');
      } catch (err: any) { notify(err.message || 'Upload failed', 'error'); }
    };

    const saveProduct = async () => {
      setSaving(true);
      try {
        const payload: any = {
          name: form.name, brand: form.brand, description: form.description, category: form.category,
          imageUrl: form.imageUrl,
          images: form.images.split('\n').map((s: string) => s.trim()).filter(Boolean),
          specs: JSON.parse(form.specs || '{}'),
          warranty: form.warranty,
          basePrice: Number(form.basePrice) || 0,
          discountPrice: form.discountPrice ? Number(form.discountPrice) : null,
          featured: form.featured, bestSeller: form.bestSeller, isNew: form.isNew, status: form.status,
        };
        let saved: any;
        if (editingProduct.id) {
          saved = (await api.put(`/admin/products/${editingProduct.id}`, payload)) as any;
        } else {
          saved = (await api.post('/admin/products', { ...payload, variants })) as any;
        }
        setEditingProduct(saved.product || saved);
        setProducts((prev) => prev.map((p) => (p.id === saved.product?.id ? saved.product : p)));
        notify('Product saved.', 'success');
      } catch (err: any) {
        notify(err.message || 'Unable to save product', 'error');
      } finally {
        setSaving(false);
      }
    };

    const addVariant = async () => {
      if (!editingProduct.id) {
        notify('Save the product first before adding variants.', 'error');
        return;
      }
      try {
        const created = (await api.post(`/admin/products/${editingProduct.id}/variants`, newVariant)) as any;
        setVariants((prev: any) => [...prev, created.variant]);
        setNewVariant({ storage: '', ram: '', color: '', price: '', stock: '', sku: '' });
      } catch (err: any) { notify(err.message || 'Unable to add variant', 'error'); }
    };

    const updateVariant = async (variant: any, field: string, value: any) => {
      try {
        await api.put(`/admin/variants/${variant.id}`, { [field]: value });
        notify('Variant updated.', 'success');
      } catch (err: any) { notify(err.message || 'Unable to update variant', 'error'); }
    };

    const deleteVariant = async (variant: any) => {
      if (!window.confirm('Delete this variant?')) return;
      try {
        await api.del(`/admin/variants/${variant.id}`);
        setVariants((prev: any) => prev.filter((v: any) => v.id !== variant.id));
        notify('Variant deleted.', 'success');
      } catch (err: any) { notify(err.message || 'Unable to delete variant', 'error'); }
    };

    return (
      <div className="max-w-5xl mx-auto px-4 py-8 lg:px-8">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="secondary" onClick={() => setEditingProduct(null)}>← Back to products</Button>
          <h2 className="text-xl font-bold text-brand-text">{editingProduct.id ? 'Edit product' : 'Add product'}</h2>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); saveProduct(); }} className="rounded-xl border border-brand-border bg-brand-panel p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Product name" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            <Input label="Brand" required value={form.brand} onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))} />
            <Input label="Category" required value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} />
            <div>
              <Input label="Main image URL" required value={form.imageUrl} onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))} />
              <label className="flex items-center justify-center w-full mt-2 cursor-pointer gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors border border-brand-border/50 bg-white/5 text-brand-muted hover:text-brand-text hover:bg-brand-accent/10">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                Upload image
                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f); e.target.value = ''; }} />
              </label>
            </div>
          </div>
          <Input label="Image URLs (one per line)" value={form.images} onChange={(e) => setForm((p) => ({ ...p, images: e.target.value }))} className="min-h-[100px]" />
          <Input label="Description" required value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="min-h-[80px]" />
          <Input label="Technical specifications (JSON)" value={form.specs} onChange={(e) => setForm((p) => ({ ...p, specs: e.target.value }))} className="font-mono text-xs min-h-[120px]" />
          <Input label="Warranty" value={form.warranty} onChange={(e) => setForm((p) => ({ ...p, warranty: e.target.value }))} className="min-h-[80px]" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input label="Base price" type="number" value={form.basePrice} onChange={(e) => setForm((p) => ({ ...p, basePrice: e.target.value }))} />
            <Input label="Discount price" type="number" value={form.discountPrice} onChange={(e) => setForm((p) => ({ ...p, discountPrice: e.target.value }))} />
            <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="input w-full">
              <option value="active">Active</option>
              <option value="out_of_stock">Out of stock</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
          <div className="flex gap-3 items-center">
            <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" checked={form.featured} onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))} className="rounded border-brand-border bg-brand-black text-brand-accent" /> Featured</label>
            <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" checked={form.bestSeller} onChange={(e) => setForm((p) => ({ ...p, bestSeller: e.target.checked }))} className="rounded border-brand-border bg-brand-black text-brand-accent" /> Best seller</label>
            <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" checked={form.isNew} onChange={(e) => setForm((p) => ({ ...p, isNew: e.target.checked }))} className="rounded border-brand-border bg-brand-black text-brand-accent" /> New arrival</label>
          </div>
          <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Saving…' : 'Save product'}</Button>
        </form>

        <div className="mt-10 rounded-xl border border-brand-border bg-brand-panel p-6">
          <h3 className="font-semibold text-brand-text mb-4">Variants</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
            <Input label="Storage" value={newVariant.storage} onChange={(e) => setNewVariant((n) => ({ ...n, storage: e.target.value }))} />
            <Input label="RAM" value={newVariant.ram ?? ''} onChange={(e) => setNewVariant((n) => ({ ...n, ram: e.target.value }))} />
            <Input label="Color" value={newVariant.color} onChange={(e) => setNewVariant((n) => ({ ...n, color: e.target.value }))} />
            <div className="flex gap-2">
              <Input label="Price" type="number" value={newVariant.price} onChange={(e) => setNewVariant((n) => ({ ...n, price: e.target.value }))} className="w-full" />
              <Input label="Stock" type="number" value={newVariant.stock} onChange={(e) => setNewVariant((n) => ({ ...n, stock: e.target.value }))} className="w-full" />
            </div>
            <Input label="SKU (optional)" value={newVariant.sku ?? ''} onChange={(e) => setNewVariant((n) => ({ ...n, sku: e.target.value }))} />
            <Button onClick={addVariant} disabled={!newVariant.storage || !newVariant.color || !newVariant.price} className="w-full">Add variant</Button>
          </div>
          <div className="space-y-3">
            {variants.length === 0 ? (
              <p className="text-brand-muted">No variants yet.</p>
            ) : (
              variants.map((v: any) => (
                <div key={v.id} className="flex flex-col sm:flex-row gap-3 items-start border-b border-brand-border/50 pb-3 last:border-0">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-brand-text">{v.storage} · {v.color}</div>
                    <div className="text-xs text-brand-muted">{v.ram ? v.ram + ' RAM' : ''} · SKU {v.sku ?? '—'} · ${v.price}</div>
                  </div>
                  <div className="flex gap-2">
                    <Input label="Price" type="number" value={String(v.price ?? '')} onChange={(e) => updateVariant(v, 'price', Number(e.target.value) || 0)} className="w-20" />
                    <Input label="Stock" type="number" value={String(v.stock ?? '')} onChange={(e) => updateVariant(v, 'stock', Number(e.target.value) || 0)} className="w-20" />
                    <button onClick={() => deleteVariant(v)} className="text-xs text-rose-400 hover:underline ml-2">Delete</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-col md:flex-row md:h-auto">
        <aside className="hidden md:flex md:flex-col md:w-64 border-r border-brand-border bg-brand-panel/50 p-6 shrink-0">
          <div className="mb-8 flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg border border-brand-accent/30 bg-brand-black flex items-center justify-center text-[10px] font-bold text-brand-accent tracking-widest">GX</div>
            <span className="font-bold text-lg text-brand-text">Gran<span className="text-brand-accent">X</span></span>
          </div>
          <nav className="space-y-2">
            {[
              { key: 'overview' as const, label: 'Overview' },
              { key: 'products' as const, label: 'Products' },
              { key: 'orders' as const, label: 'Orders' },
              { key: 'customers' as const, label: 'Customers' },
              { key: 'support' as const, label: 'Support tickets' },
              { key: 'faqs' as const, label: 'FAQs' },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => setSection(item.key)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${section === item.key ? 'bg-brand-accent/10 text-brand-accent border border-brand-accent/20' : 'border border-transparent text-brand-muted hover:text-brand-text'}`}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="mt-8 pt-6 border-t border-brand-border/50">
            <button onClick={handleLogout} className="text-sm text-brand-muted flex items-center gap-2 hover:text-rose-400">
              Sign out
            </button>
          </div>
        </aside>

        <div className="flex-1 p-6 md:p-8 overflow-y-auto">
          <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-brand-text">{section.charAt(0).toUpperCase() + section.slice(1)}</h2>
              <p className="text-brand-muted">Admin dashboard · {user?.name}</p>
            </div>
            {section === 'products' ? (
              <Button onClick={() => setEditingProduct(null)}>Add product</Button>
            ) : null}
          </header>

          {section === 'overview' ? (<>
<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
              {(stats ? [
                { label: 'Total Products', value: stats.totalProducts, sub: stats.activeProducts + ' active' },
                { label: 'Available Stock', value: stats.totalStock, sub: 'units' },
                { label: 'Customers', value: stats.totalCustomers, sub: 'registered' },
                { label: 'Orders', value: stats.totalOrders, sub: stats.pendingOrders + ' pending' },
                { label: 'Support Tickets', value: stats.totalSupportTickets, sub: stats.openTickets + ' open' },
              ] : []).map((card) => (
                <div key={card.label} className="rounded-xl border border-brand-border bg-brand-panel p-5">
                  <div className="text-2xl font-bold text-brand-text">{card.value}</div>
                  <div className="text-xs text-brand-muted">{card.label}</div>
                  <div className="text-xs text-brand-muted">{card.sub}</div>
                </div>
              ))}
            </div>
            {stats ? (
<div className="rounded-xl border border-brand-border bg-brand-panel p-6 mb-8">
                <h3 className="font-semibold text-brand-text mb-4">Monthly sales</h3>
                <div className="flex items-end gap-2 h-40">
                  {(stats.monthlySales || []).map((m: any) => (
                    <div key={m.month} className="flex flex-col items-center gap-1">
                      <div className="w-full bg-brand-accent/10 rounded-t" style={{ height: Math.max(20, (m.revenue || 0) / 100) }} />
                      <span className="text-xs text-brand-muted">{m.month}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex gap-6 text-sm text-brand-muted">
                  {(stats.orderStatusCounts || []).map((s: any) => (
                    <div key={s.status} className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-brand-accent" /> {s.status}: {s.count}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            {stats ? (
<div className="rounded-xl border border-brand-border bg-brand-panel p-6">
                <h3 className="font-semibold text-brand-text mb-4">Top products</h3>
                <div className="space-y-3">
                  {(stats.topProducts || []).map((p: any, i: number) => (
                    <div key={i} className="flex justify-between items-center border-b border-brand-border/50 pb-3 last:border-0">
                      <div className="text-sm">{p.name}</div>
                      <div className="text-sm text-brand-muted text-right">{p.units} units · {currency(p.revenue)}</div>
                    </div>
                  ))}
                </div>
</div>
              ) : null}
            </>) : null}

          {section === 'products' ? (
<div className="rounded-xl border border-brand-border bg-brand-panel overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-brand-border/50 text-brand-muted text-xs uppercase">
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Brand</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/50">
                  {products.map((p) => (
                    <tr key={p.id} className="group hover:bg-white/5">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img src={p.imageUrl} alt={p.name} className="w-10 h-10 rounded-lg object-cover bg-black" />
                          <div>
                            <div className="font-medium text-brand-text line-clamp-1">{p.name}</div>
                            <div className="text-xs text-brand-muted">{p.brand}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-brand-muted">{p.brand}</td>
                      <td className="px-4 py-3 text-brand-text">{p.minPrice != null ? currency(p.minPrice) : '—'}</td>
                      <td className="px-4 py-3 text-brand-text">{p.stock}</td>
                      <td className="px-4 py-3">{statusBadge(p.status)}</td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => setEditingProduct(p)} className="text-xs text-brand-accent hover:underline mr-3">Edit</button>
                        <button
                          onClick={() => {
                            const next = p.status === 'active' ? 'hidden' : 'active';
                            api.patch(`/admin/products/${p.id}/status`, { status: next }).then(() => {
                              setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: next } : x)));
                              notify(`Product ${next}.`, 'success');
                            }).catch((err: any) => notify(err.message || 'Unable to update', 'error'));
                          }}
                          className="text-xs text-brand-muted hover:text-brand-text">{p.status === 'hidden' ? 'Show' : 'Hide'}</button>
                        <button
                          onClick={() => {
                            if (window.confirm('Delete this product?')) {
                              api.del(`/admin/products/${p.id}`).then(() => {
                                setProducts((prev) => prev.filter((x) => x.id !== p.id));
                                notify('Product deleted.', 'success');
                              }).catch((err: any) => notify(err.message || 'Unable to delete', 'error'));
                            }
                          }}
                          className="text-xs text-rose-400 hover:underline">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {section === 'orders' ? (
<div className="rounded-xl border border-brand-border bg-brand-panel overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-brand-border/50 text-brand-muted text-xs uppercase">
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/50">
                  {orders.map((o) => (
                    <tr key={o.id} className="group hover:bg-white/5">
                      <td className="px-4 py-3 font-medium text-brand-text">{o.orderNumber}</td>
                      <td className="px-4 py-3 text-brand-muted">{o.customer_name}</td>
                      <td className="px-4 py-3 text-brand-text">{currency(o.total)}</td>
                      <td className="px-4 py-3">{statusBadge(o.status)}</td>
                      <td className="px-4 py-3 text-right">
                        <select
                          value={o.status}
                          onChange={(e) => {
                            api.patch(`/admin/orders/${o.id}/status`, { status: e.target.value }).then(() => {
                              setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status: e.target.value } : x)));
                              notify('Order status updated.', 'success');
                            }).catch((err: any) => notify(err.message || 'Unable to update', 'error'));
                          }}
                          className="input text-xs border-transparent bg-transparent text-brand-text"
                        >
                          {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((s) => (
                            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {section === 'customers' ? (
<div className="rounded-xl border border-brand-border bg-brand-panel overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-brand-border/50 text-brand-muted text-xs uppercase">
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Orders</th>
                    <th className="px-4 py-3">Spent</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/50">
                  {customers.map((c) => (
                    <tr key={c.id} className="group hover:bg-white/5">
                      <td className="px-4 py-3 font-medium text-brand-text">{c.name}</td>
                      <td className="px-4 py-3 text-brand-muted">{c.email}</td>
                      <td className="px-4 py-3 text-brand-text">{c.order_count}</td>
                      <td className="px-4 py-3 text-brand-text">{currency(c.total_spent)}</td>
                      <td className="px-4 py-3 text-right">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={c.is_active}
                            onChange={() => {
                              api.patch(`/admin/customers/${c.id}`, { isActive: !c.is_active }).then(() => {
                                setCustomers((prev) => prev.map((x) => (x.id === c.id ? { ...x, is_active: !x.is_active } : x)));
                                notify('Customer status updated.', 'success');
                              }).catch((err: any) => notify(err.message || 'Unable to update', 'error'));
                            }}
                            className="rounded border-brand-border bg-brand-black text-brand-accent"
                          />
                          {c.is_active ? 'Active' : 'Inactive'}
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {section === 'support' ? (
<div className="space-y-6">
              <div className="rounded-xl border border-brand-border bg-brand-panel overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-brand-border/50 text-brand-muted text-xs uppercase">
                      <th className="px-4 py-3">Ticket</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Response</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border/50">
                    {tickets.map((t) => (
                      <tr key={t.id} className="group hover:bg-white/5">
                        <td className="px-4 py-3 font-medium text-brand-text">{t.ticketNo}</td>
                        <td className="px-4 py-3 text-brand-muted">{t.customerName || t.name}</td>
                        <td className="px-4 py-3 text-brand-text line-clamp-1">{t.subject}</td>
                        <td className="px-4 py-3">{statusBadge(t.status)}</td>
                        <td className="px-4 py-3 text-right">
                          <select
                            value={t.status}
                            onChange={(e) => {
                              api.patch(`/admin/tickets/${t.id}`, { status: e.target.value }).then(() => {
                                setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, status: e.target.value } : x)));
                                notify('Ticket updated.', 'success');
                              }).catch((err: any) => notify(err.message || 'Unable to update', 'error'));
                            }}
                            className="input text-xs border-transparent bg-transparent text-brand-text"
                          >
                            {['open', 'pending', 'resolved'].map((s) => (
                              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="rounded-xl border border-brand-border bg-brand-panel p-6">
                <h3 className="font-semibold text-brand-text mb-4">Admin response</h3>
                <div className="space-y-4">
                  {tickets.map((t) => (
                    <div key={t.id} className="border-b border-brand-border/50 pb-4 last:border-0">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="font-medium text-brand-text text-sm">{t.ticketNo}</div>
                          <div className="text-xs text-brand-muted">{t.customerName || t.name}</div>
                        </div>
                        <span className="text-xs text-brand-muted">{t.category}</span>
                      </div>
                      <div className="text-sm text-brand-muted mb-3 max-w-md">{t.description}</div>
                      <textarea
                        value={t.adminResponse || ''}
                        onChange={(e) => {
                          api.patch(`/admin/tickets/${t.id}`, { adminResponse: e.target.value }).catch((err: any) => notify(err.message || 'Unable to save response', 'error'));
                        }}
                        className="input w-full min-h-[60px] text-sm"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {section === 'faqs' ? (
<div className="space-y-6">
              <div className="flex flex-col sm:flex-row gap-3 items-end">
                <Input label="Question" value={newFaq.question} onChange={(e) => setNewFaq((n) => ({ ...n, question: e.target.value }))} className="flex-1" />
                <Input label="Answer" value={newFaq.answer} onChange={(e) => setNewFaq((n) => ({ ...n, answer: e.target.value }))} className="flex-1 min-h-[80px]" />
                <Button onClick={async () => {
                  if (!newFaq.question || !newFaq.answer) return;
                  try {
                    await api.post('/admin/faqs', { question: newFaq.question, answer: newFaq.answer });
                    setNewFaq({ question: '', answer: '' });
                    loadData();
                    notify('FAQ added.', 'success');
                  } catch (err: any) { notify(err.message || 'Unable to add FAQ', 'error'); }
                }}>Add FAQ</Button>
              </div>
              <div className="rounded-xl border border-brand-border bg-brand-panel overflow-hidden">
                <div className="space-y-3">
                  {faqs.map((f) => (
                    <div key={f.id} className="border-b border-brand-border/50 pb-4 last:border-0 p-4">
                      <div className="font-medium text-brand-text line-clamp-2">{f.question}</div>
                      <div className="text-sm text-brand-muted mt-1">{f.answer}</div>
                      <div className="mt-3 flex gap-2 text-xs">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={f.active} onChange={() => {
                            api.put(`/admin/faqs/${f.id}`, { active: !f.active }).then(() => {
                              setFaqs((prev) => prev.map((x) => (x.id === f.id ? { ...x, active: !x.active } : x)));
                              notify('FAQ updated.', 'success');
                            }).catch((err: any) => notify(err.message || 'Unable to update', 'error'));
                          }} className="rounded border-brand-border bg-brand-black text-brand-accent" />
                          {f.active ? 'Active' : 'Inactive'}
                        </label>
                        <button onClick={() => {
                          if (window.confirm('Delete this FAQ?')) {
                            api.del(`/admin/faqs/${f.id}`).then(() => {
                              setFaqs((prev) => prev.filter((x) => x.id !== f.id));
                              notify('FAQ deleted.', 'success');
                            }).catch((err: any) => notify(err.message || 'Unable to delete', 'error'));
                          }
                        }} className="text-rose-400 hover:underline">Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
