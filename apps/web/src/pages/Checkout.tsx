import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api, currency } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { useToast } from '../lib/toast';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { EmptyState } from '../components/Common';

interface AddressOption {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postal: string;
  country: string;
  isDefault: boolean;
}

const PAYMENT_METHODS: Array<{ id: string; label: string; hint: string }> = [
  { id: 'cod', label: 'Cash on Delivery', hint: 'Pay cash when your order is delivered.' },
  { id: 'bank', label: 'Manual Bank Transfer', hint: 'Transfer funds to the account shown at confirmation. Include your order number.' },
  { id: 'wallet', label: 'Manual E-Wallet Payment', hint: 'Send payment to the e-wallet shown at confirmation. Include your order number.' },
];

export default function Checkout() {
  const { user } = useAuth();
  const { cart, clearCart } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState<AddressOption[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [form, setForm] = useState({
    recipient: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postal: '',
    country: 'US',
    saveAddress: false,
  });
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!cart?.items?.length) {
      navigate('/cart');
      return;
    }
    api.get('/account/addresses').then((data: any) => {
      const list = data.addresses || [];
      setAddresses(list);
      const def = list.find((a: AddressOption) => a.isDefault);
      if (def) {
        setSelectedAddressId(def.id);
        setForm({ recipient: def.recipient, phone: def.phone, line1: def.line1, line2: def.line2 ?? '', city: def.city, state: def.state, postal: def.postal, country: def.country, saveAddress: false });
      }
    }).catch(() => {});
  }, [cart, navigate]);

  const handleChange = useCallback((key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  }, []);

  const validate = useCallback(() => {
    const e: Record<string, string> = {};
    if (!form.recipient) e.recipient = 'Recipient name is required';
    if (!form.phone) e.phone = 'Phone number is required';
    if (!form.line1) e.line1 = 'Address line 1 is required';
    if (!form.city) e.city = 'City is required';
    if (!form.state) e.state = 'State/Province is required';
    if (!form.postal) e.postal = 'Postal code is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [form]);

  const handleSubmit = useCallback(async (evt: React.FormEvent) => {
    evt.preventDefault();
    if (!validate()) return;
    if (!cart?.items.length) return;
    setLoading(true);
    try {
      const data: any = await api.post('/orders', {
        paymentMethod,
        recipient: form.recipient,
        phone: form.phone,
        line1: form.line1,
        line2: form.line2 || undefined,
        city: form.city,
        state: form.state,
        postal: form.postal,
        country: form.country,
        saveAddress: form.saveAddress,
      });
      const order = data.order;
      clearCart();
      navigate(`/order/confirmation/${order.orderNumber}`);
    } catch (err: any) {
      notify(err.message || 'Unable to place order', 'error');
    } finally {
      setLoading(false);
    }
  }, [cart, form, paymentMethod, validate, notify, navigate, clearCart]);

  if (!cart || !user) return null;
  if (cart.items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <EmptyState title="Your cart is empty" description="Add products before checking out." action={<Link to="/catalog" className="btn-primary">Start shopping</Link>} />
      </div>
    );
  }

  const subtotal = cart.items.reduce((sum, item) => sum + item.lineTotal, 0);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 lg:px-8">
      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8">
          <h2 className="text-2xl font-bold text-brand-text mb-2">Checkout</h2>
          <p className="text-brand-muted mb-8">Review your delivery and payment details before placing your order.</p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="rounded-xl border border-brand-border bg-brand-panel p-5">
              <h3 className="font-semibold text-brand-text mb-4">Delivery details</h3>
              {addresses.length > 0 && (
                <div className="mb-4">
                  <label className="label">Saved address</label>
                  <select value={selectedAddressId ?? ''} onChange={(e) => {
                    const addr = addresses.find((a) => a.id === e.target.value);
                    if (addr) {
                      setSelectedAddressId(addr.id);
                      setForm({ recipient: addr.recipient, phone: addr.phone, line1: addr.line1, line2: addr.line2 ?? '', city: addr.city, state: addr.state, postal: addr.postal, country: addr.country, saveAddress: false });
                    }
                  }} className="input w-full">
                    <option value="">Enter address manually</option>
                    {addresses.map((a) => (
                      <option key={a.id} value={a.id}>{a.label} — {a.line1}, {a.city}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Recipient name" error={errors.recipient} value={form.recipient} onChange={(e) => handleChange('recipient', e.target.value)} />
                <Input label="Phone" error={errors.phone} value={form.phone} onChange={(e) => handleChange('phone', e.target.value)} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Address line 1" error={errors.line1} value={form.line1} onChange={(e) => handleChange('line1', e.target.value)} />
                <Input label="Address line 2 (optional)" value={form.line2} onChange={(e) => handleChange('line2', e.target.value)} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input label="City" error={errors.city} value={form.city} onChange={(e) => handleChange('city', e.target.value)} />
                <Input label="State/Province" error={errors.state} value={form.state} onChange={(e) => handleChange('state', e.target.value)} />
                <Input label="Postal code" error={errors.postal} value={form.postal} onChange={(e) => handleChange('postal', e.target.value)} />
              </div>
              <Input label="Country" value={form.country} onChange={(e) => handleChange('country', e.target.value)} />
              <div className="flex items-start gap-2 mt-3">
                <input id="saveAddress" type="checkbox" checked={form.saveAddress} onChange={(e) => handleChange('saveAddress', String(e.target.checked))} className="rounded border-brand-border bg-brand-black text-brand-accent focus:ring-brand-accent" />
                <label htmlFor="saveAddress" className="text-sm text-brand-muted cursor-pointer select-none">Save this address to my account</label>
              </div>
            </div>

            <div className="rounded-xl border border-brand-border bg-brand-panel p-5">
              <h3 className="font-semibold text-brand-text mb-4">Payment method</h3>
              <p className="text-xs text-brand-muted mb-4">GranX uses manual payment verification. Orders are confirmed after payment is received (except Cash on Delivery).</p>
              <div className="space-y-3">
                {PAYMENT_METHODS.map((method) => (
                  <label key={method.id} className="flex items-center gap-3 rounded-lg border border-brand-border bg-white/5 p-3 cursor-pointer transition-colors hover:border-brand-accent/60">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.id}
                      checked={paymentMethod === method.id}
                      onChange={() => setPaymentMethod(method.id)}
                      className="rounded border-brand-border bg-brand-black text-brand-accent focus:ring-brand-accent"
                    />
                    <div>
                      <div className="font-medium text-brand-text">{method.label}</div>
                      <div className="text-xs text-brand-muted">{method.hint}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </form>
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-brand-border bg-brand-panel p-6 sticky top-6">
            <h3 className="font-semibold text-brand-text mb-5">Order summary</h3>
            <div className="space-y-3 mb-6">
              {cart.items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm mb-2">
                  <span className="text-brand-muted line-clamp-1">{item.productName}</span>
                  <span className="text-brand-text">{currency(item.lineTotal)}</span>
                </div>
              ))}
              <div className="flex justify-between text-sm text-brand-muted">
                <span>Shipping</span>
                <span>Free</span>
              </div>
            </div>
            <div className="border-t border-brand-border/50 pt-5 mb-6">
              <div className="flex justify-between text-base font-bold text-brand-text">
                <span>Total</span>
                <span>{currency(subtotal)}</span>
              </div>
            </div>
            <button onClick={handleSubmit} disabled={loading} className="btn-primary w-full">
              {loading ? 'Placing order…' : 'Place order'}
            </button>
            <p className="mt-4 text-xs text-brand-muted">You’ll receive an order confirmation with payment instructions.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
