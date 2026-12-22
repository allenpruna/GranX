import { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, currency } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { useToast } from '../lib/toast';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { EmptyState } from '../components/Common';

export default function Cart() {
  const { cart, refresh, updateItem, removeItem, clearCart } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();

  if (!cart) return null;

  const total = cart.items.reduce((sum, item) => sum + item.lineTotal, 0);
  const hasUnavailable = cart.items.some((i) => !i.available);

  const handleQty = useCallback(
    (id: string, change: number) => {
      const item = cart.items.find((i) => i.id === id);
      if (!item) return;
      const next = Math.max(1, item.quantity + change);
      if (next > item.maxQuantity) {
        notify(`Only ${item.maxQuantity} unit(s) available`, 'error');
        return;
      }
      updateItem(id, next).catch((err: any) => notify(err.message || 'Unable to update quantity', 'error'));
    },
    [cart.items, updateItem, notify]
  );

  const handleRemove = useCallback((id: string) => {
    removeItem(id).catch((err: any) => notify(err.message || 'Unable to remove item', 'error'));
  }, [removeItem, notify]);

  const handleClear = useCallback(() => {
    if (window.confirm('Clear your entire cart?')) {
      clearCart().catch((err: any) => notify(err.message || 'Unable to clear cart', 'error'));
    }
  }, [clearCart, notify]);

  if (cart.items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <EmptyState
          title="Your cart is empty"
          description="Sign in and add smartphones to your cart to get started."
          action={<Link to="/catalog" className="btn-primary">Start shopping</Link>}
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 lg:px-8">
      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8">
          <h2 className="text-2xl font-bold text-brand-text mb-6">Shopping cart</h2>
          {hasUnavailable && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-900/20 p-4 mb-6 text-sm text-rose-200">
              Some items are no longer available or exceed current stock. Please adjust quantities or remove them before checkout.
            </div>
          )}
          <div className="space-y-5">
            {cart.items.map((item) => (
              <div key={item.id} className="rounded-xl border border-brand-border bg-brand-panel p-4 flex gap-4 items-start">
                <img src={item.imageUrl} alt={item.productName} className="w-20 h-20 rounded-xl object-cover bg-brand-black/30 flex-shrink-0" loading="lazy" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 mb-1">
                    <h3 className="font-semibold text-brand-text line-clamp-1">{item.productName}</h3>
                  </div>
                  <p className="text-xs text-brand-muted line-clamp-1">
                    {item.variant.storage}{item.variant.ram ? ` · ${item.variant.ram}` : ''} · {item.variant.color} · SKU {item.variant.sku ?? '—'}
                  </p>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-brand-text">{currency(item.unitPrice)}</span>
                    <span className="ml-auto text-sm font-medium text-brand-text">{currency(item.lineTotal)}</span>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      onClick={() => handleQty(item.id, -1)}
                      disabled={item.quantity <= 1 || !item.available}
                      className="p-1.5 rounded border border-brand-border text-brand-text hover:bg-white/5 disabled:opacity-40"
                    >
                      −
                    </button>
                    <Input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => {
                        const next = Math.max(1, Number(e.target.value) || 1);
                        if (next > item.maxQuantity) {
                          notify(`Only ${item.maxQuantity} available`, 'error');
                          return;
                        }
                        updateItem(item.id, next).catch((err: any) => notify(err.message || 'Unable to update', 'error'));
                      }}
                      className="w-16 text-center"
                    />
                    <button
                      onClick={() => handleQty(item.id, 1)}
                      disabled={item.quantity >= item.maxQuantity || !item.available}
                      className="p-1.5 rounded border border-brand-border text-brand-text hover:bg-white/5 disabled:opacity-40"
                    >
                      +
                    </button>
                    <p className="ml-auto text-xs text-brand-muted">Max {item.maxQuantity}</p>
                    <button
                      onClick={() => handleRemove(item.id)}
                      className="ml-auto text-xs text-brand-muted hover:text-rose-400"
                    >
                      Remove
                    </button>
                  </div>
                  {!item.available && <p className="mt-1 text-xs text-rose-400">No longer available</p>}
                </div>
              </div>
            ))}
            <div className="mt-6 flex gap-3">
              <Button variant="secondary" onClick={handleClear}>Clear cart</Button>
              <Link to="/catalog" className="btn-ghost">Continue shopping</Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-brand-border bg-brand-panel p-6 sticky top-6">
            <h3 className="font-semibold text-brand-text mb-5">Order summary</h3>
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-brand-muted">Subtotal</span>
                <span className="text-brand-text">{currency(total)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-brand-muted">Shipping</span>
                <span className="text-brand-text">Free</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-brand-muted">Tax</span>
                <span className="text-brand-text">$0.00</span>
              </div>
            </div>
            <div className="border-t border-brand-border/50 pt-5 mb-6">
              <div className="flex justify-between text-base font-bold text-brand-text">
                <span>Total</span>
                <span>{currency(total)}</span>
              </div>
            </div>
            <p className="text-xs text-brand-muted mb-6">Prices validated against current stock and pricing before checkout.</p>
            <Link to="/checkout" className="btn-primary w-full">
              Proceed to checkout
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
