import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api, currency } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { useToast } from '../lib/toast';
import { Button } from '../components/Button';
import { EmptyState } from '../components/Common';

export default function OrderConfirmation() {
  const { orderNumber } = useParams();
  const { user } = useAuth();
  const { clearCart } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderNumber) return;
    api.get(`/orders/${orderNumber}`)
      .then((data: any) => { setOrder(data.order); })
      .catch((err: any) => { notify(err.message || 'Unable to load order', 'error'); navigate('/cart'); })
      .finally(() => setLoading(false));
  }, [orderNumber, notify, navigate]);

  const instructions: Record<string, string> = {
    cod: 'Pay in cash to the courier when your order is delivered.',
    bank: 'Transfer the total amount to the bank account shown below. Include your order number as the reference.',
    wallet: 'Send the total amount to the e-wallet account shown below. Include your order number as the reference.',
  };

  if (loading) return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center">
      <div className="h-8 w-1/3 mx-auto bg-brand-panel rounded animate-pulse mb-6" />
      <div className="h-5 w-full bg-brand-panel rounded animate-pulse mb-4" />
      <div className="h-4 w-1/2 mx-auto bg-brand-panel rounded animate-pulse" />
    </div>
  );

  if (!order) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 lg:px-8">
      <div className="text-center mb-10">
        <div className="w-16 h-16 rounded-full border border-brand-accent/20 bg-brand-accent/5 flex items-center justify-center mx-auto mb-4 text-brand-accent text-2xl">✔</div>
        <h2 className="text-3xl font-bold text-brand-text mb-2">Order confirmed</h2>
        <p className="text-brand-muted">Thank you for shopping with GranX.</p>
        <p className="mt-2 text-sm font-semibold text-brand-text">Order number: <span className="text-brand-accent">{order.orderNumber}</span></p>
        <p className="mt-1 text-xs text-brand-muted">Status: {order.status.charAt(0).toUpperCase() + order.status.slice(1)}</p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8">
          <div className="rounded-xl border border-brand-border bg-brand-panel p-6 mb-8">
            <h3 className="font-semibold text-brand-text mb-4">Order items</h3>
            <div className="space-y-4">
              {order.items.map((item: any) => (
                <div key={item.id} className="flex gap-3 items-start border-b border-brand-border/50 pb-4 last:border-0">
                  <span className="w-10 text-xs text-brand-muted">{item.quantity}×</span>
                  <div className="flex-1">
                    <div className="font-medium text-brand-text line-clamp-1">{item.product_name}</div>
                    <div className="text-xs text-brand-muted">{item.variant_label}</div>
                  </div>
                  <span className="text-brand-text">{currency(item.line_total)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-brand-border bg-brand-panel p-6">
            <h3 className="font-semibold text-brand-text mb-4">Delivery address</h3>
            <p className="text-brand-muted">{order.recipient}</p>
            <p className="text-brand-muted">{order.address?.line1} {order.address?.line2 ?? ''}</p>
            <p className="text-brand-muted">{order.address?.city}, {order.address?.state} {order.address?.postal}</p>
            <p className="text-brand-muted">{order.phone}</p>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-brand-border bg-brand-panel p-6 sticky top-6">
            <h3 className="font-semibold text-brand-text mb-4">Order total</h3>
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm"><span className="text-brand-muted">Subtotal</span><span>{currency(order.subtotal)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-brand-muted">Shipping</span><span className="text-brand-text">Free</span></div>
              <div className="flex justify-between text-sm"><span className="text-brand-muted">Tax</span><span className="text-brand-text">$0.00</span></div>
            </div>
            <div className="border-t border-brand-border/50 pt-4 mb-6">
              <div className="flex justify-between text-lg font-bold text-brand-text"><span>Total</span><span>{currency(order.total)}</span></div>
            </div>
            <div className="rounded-xl border border-brand-border bg-black/30 p-4 mb-6">
              <h4 className="font-semibold text-brand-text mb-2">{PAYMENT_LABELS[order.paymentMethod]}</h4>
              <p className="text-xs text-brand-muted mb-3">{instructions[order.paymentMethod]}</p>
              {order.paymentMethod === 'bank' && (
                <div className="space-y-2 text-xs text-brand-muted">
                  <div>Account: GranX Store — Manual Bank Transfer</div>
                  <div>Reference: {order.orderNumber}</div>
                </div>
              )}
              {order.paymentMethod === 'wallet' && (
                <div className="space-y-2 text-xs text-brand-muted">
                  <div>E-Wallet: +1 555-9000</div>
                  <div>Reference: {order.orderNumber}</div>
                </div>
              )}
              <p className="mt-3 text-xs text-brand-accent">Your order will be processed once payment is verified.</p>
            </div>
            <div className="space-y-3">
              <Link to="/catalog" className="btn-secondary w-full text-center">Continue shopping</Link>
              <Link to="/account" className="btn-ghost w-full text-center">View my orders</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const PAYMENT_LABELS: Record<string, string> = {
  cod: 'Cash on Delivery',
  bank: 'Manual Bank Transfer',
  wallet: 'Manual E-Wallet Payment',
};
