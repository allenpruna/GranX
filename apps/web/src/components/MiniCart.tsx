import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../lib/cart';
import { Button } from './Button';
import { currency } from '../lib/api';

interface MiniCartProps {
  open: boolean;
  onClose: () => void;
}

export function MiniCart({ open, onClose }: MiniCartProps) {
  const { cart, refresh, removeItem, updateItem } = useCart();
  const navigate = useNavigate();

  if (!cart) return null;

  const total = cart.items.reduce((sum, item) => sum + item.lineTotal, 0);

  const handleRemove = async (id: string) => {
    try { await removeItem(id); } catch { /* toast handled by page */ }
  };

  const handleQty = async (id: string, change: number) => {
    const item = cart.items.find((i) => i.id === id);
    if (!item) return;
    const next = Math.max(1, item.quantity + change);
    if (next > item.maxQuantity) return;
    try { await updateItem(id, next); } catch { /* error shown by server */ }
  };

  return (
    <>
      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-brand-panel border border-brand-border shadow-panel flex flex-col transform transition-transform duration-300 translate-x-0">
            <div className="px-6 py-4 border-b border-brand-border flex items-center justify-between">
              <h2 className="font-semibold text-brand-text">Your cart</h2>
              <button onClick={onClose} className="text-brand-muted hover:text-brand-text">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.items.length === 0 ? (
                <div className="text-center text-brand-muted py-10">
                  <p>Your cart is empty.</p>
                  <Link to="/catalog" className="mt-3 inline-block text-brand-accent hover:underline">
                    Continue shopping
                  </Link>
                </div>
              ) : (
                cart.items.map((item) => (
                  <div key={item.id} className="flex gap-3 items-start">
                    <img src={item.imageUrl} alt={item.productName} className="w-16 h-16 rounded-xl object-cover bg-brand-black/30" loading="lazy" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="font-semibold text-brand-text line-clamp-1">{item.productName}</span>
                        <span className="text-xs text-brand-muted">{item.variant.storage}{item.variant.ram ? ` · ${item.variant.ram}` : ''} · {item.variant.color}</span>
                      </div>
                      <p className="text-xs text-brand-muted line-clamp-1">{item.brand}</p>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-brand-text">{currency(item.unitPrice)}</span>
                        <span className="text-xs text-brand-muted">× {item.quantity}</span>
                        <span className="ml-auto text-sm font-medium text-brand-text">{currency(item.lineTotal)}</span>
                      </div>
                      {!item.available && <p className="mt-1 text-xs text-rose-400">Low/out of stock</p>}
                      <div className="mt-3 flex items-center gap-2">
                        <button onClick={() => handleQty(item.id, -1)} disabled={item.quantity <= 1} className="p-1.5 rounded border border-brand-border text-brand-text hover:bg-white/5">−</button>
                        <span className="w-6 text-center text-xs text-brand-text">{item.quantity}</span>
                        <button onClick={() => handleQty(item.id, 1)} disabled={item.quantity >= item.maxQuantity || !item.available} className="p-1.5 rounded border border-brand-border text-brand-text hover:bg-white/5">+</button>
                        <button onClick={() => handleRemove(item.id)} className="ml-auto text-xs text-brand-muted hover:text-rose-400">Remove</button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-brand-border p-6">
              <div className="flex justify-between mb-2 text-sm">
                <span className="text-brand-muted">Subtotal</span>
                <span className="font-medium text-brand-text">{currency(total)}</span>
              </div>
              <p className="text-xs text-brand-muted mb-4">Shipping calculated at checkout.</p>
              <div className="space-y-2">
                <Link to="/cart" className="btn-secondary w-full text-center">View full cart</Link>
                <div className="flex gap-2">
                  <button onClick={onClose} className="btn-ghost flex-1 text-center">Continue shopping</button>
                  <Link to="/checkout" className="btn-primary flex-1 text-center disabled:opacity-60">Checkout</Link>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
