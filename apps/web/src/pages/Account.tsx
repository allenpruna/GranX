import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api, currency } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { Button } from '../components/Button';
import { Input, Field } from '../components/Input';

function OrderRow({ order, onDetail }: { order: any; onDetail: (id: string) => void }) {
  return (
    <tr key={order.id} className="group hover:bg-white/5">
      <td className="px-4 py-3 font-medium text-brand-text">{order.orderNumber}</td>
      <td className="px-4 py-3 text-brand-muted">{new Date(order.createdAt).toLocaleDateString()}</td>
      <td className="px-4 py-3">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${order.status === 'delivered' ? 'bg-brand-accent/10 text-brand-accent border border-brand-accent/20' : 'bg-white/5 text-brand-muted border border-brand-border/50'}`}>
          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
        </span>
      </td>
      <td className="px-4 py-3 text-brand-text">{currency(order.total)}</td>
      <td className="px-4 py-3 text-right">
        <button onClick={() => onDetail(order.id)} className="text-xs text-brand-accent hover:underline">Details</button>
      </td>
    </tr>
  );
}

function OrderDetailSection({ order, onClose }: { order: any; onClose: () => void }) {
  return (
    <div className="rounded-xl border border-brand-border bg-brand-panel p-6 mt-4">
      <h4 className="font-semibold text-brand-text mb-3">Order {order.orderNumber}</h4>
      <div className="space-y-3">
        {order.items.map((item: any) => (
          <div key={item.id} className="flex justify-between text-sm border-b border-brand-border/50 pb-2 last:border-0">
            <span>{item.product_name}</span>
            <span className="text-brand-muted text-xs">{item.variant_label}</span>
            <span className="text-brand-text">{item.quantity} × {currency(item.unit_price)} = {currency(item.line_total)}</span>
          </div>
        ))}
        <div className="mt-3 flex justify-between text-sm font-medium text-brand-text border-t border-brand-border/50 pt-2">
          <span>Total</span>
          <span>{currency(order.total)}</span>
        </div>
      </div>
      <button onClick={onClose} className="mt-4 text-xs text-brand-muted hover:underline">Close</button>
    </div>
  );
}

export default function Account() {
  const { user, logout } = useAuth();
  const { notify } = useToast();
  const [tab, setTab] = useState<'profile' | 'password' | 'addresses' | 'orders'>('profile');
  const [profile, setProfile] = useState({ name: '', phone: '' });
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [addresses, setAddresses] = useState<any[]>([]);
  const [addrForm, setAddrForm] = useState({ label: 'Home', recipient: '', phone: '', line1: '', line2: '', city: '', state: '', postal: '', country: 'US', isDefault: false });
  const [addrErrors, setAddrErrors] = useState<Record<string, string>>({});
  const [editingAddress, setEditingAddress] = useState<string | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [orderDetail, setOrderDetail] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/account/addresses').then((d: any) => setAddresses(d.addresses || [])).catch(() => {});
    api.get('/account/orders').then((d: any) => setOrders(d.orders || [])).catch(() => {});
  }, []);

  const handleLogout = async () => {
    await logout();
  };

  const handleProfileChange = useCallback((k: string, v: string) => {
    setProfile((p) => ({ ...p, [k]: v }));
    setProfileErrors((e) => ({ ...e, [k]: '' }));
  }, []);

  const handleProfileSubmit = useCallback(async (evt: React.FormEvent) => {
    evt.preventDefault();
    const e: Record<string, string> = {};
    if (!profile.name) e.name = 'Name is required';
    if (!profile.phone) e.phone = 'Phone is required';
    setProfileErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await api.patch('/account/profile', profile);
      notify('Profile updated.', 'success');
    } catch (err: any) { notify(err.message || 'Unable to update profile', 'error'); }
    finally { setLoading(false); }
  }, [profile, notify]);

  const handlePasswordChange = useCallback((k: string, v: string) => {
    setPassword((p) => ({ ...p, [k]: v }));
    setPasswordErrors((e) => ({ ...e, [k]: '' }));
  }, []);

  const handlePasswordSubmit = useCallback(async (evt: React.FormEvent) => {
    evt.preventDefault();
    const e: Record<string, string> = {};
    if (!password.currentPassword) e.currentPassword = 'Current password is required';
    if (!password.newPassword || password.newPassword.length < 8) e.newPassword = 'New password must be at least 8 characters';
    setPasswordErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await api.put('/account/password', password);
      notify('Password changed.', 'success');
      setPassword({ currentPassword: '', newPassword: '' });
    } catch (err: any) { notify(err.message || 'Unable to change password', 'error'); }
    finally { setLoading(false); }
  }, [password, notify]);

  const handleAddrChange = useCallback((k: string, v: string | boolean) => {
    setAddrForm((a) => ({ ...a, [k]: v }));
    setAddrErrors((e) => ({ ...e, [k]: '' }));
  }, []);

  const handleAddrSubmit = useCallback(async (evt: React.FormEvent) => {
    evt.preventDefault();
    const e: Record<string, string> = {};
    if (!addrForm.recipient) e.recipient = 'Recipient is required';
    if (!addrForm.phone) e.phone = 'Phone is required';
    if (!addrForm.line1) e.line1 = 'Address line 1 is required';
    if (!addrForm.city) e.city = 'City is required';
    if (!addrForm.state) e.state = 'State is required';
    if (!addrForm.postal) e.postal = 'Postal code is required';
    setAddrErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      if (editingAddress) {
        await api.patch(`/account/addresses/${editingAddress}`, addrForm);
        notify('Address updated.', 'success');
        setEditingAddress(null);
      } else {
        await api.post('/account/addresses', addrForm);
        notify('Address added.', 'success');
      }
      setAddrForm({ label: 'Home', recipient: '', phone: '', line1: '', line2: '', city: '', state: '', postal: '', country: 'US', isDefault: false });
      const d: any = await api.get('/account/addresses');
      setAddresses(d.addresses || []);
    } catch (err: any) { notify(err.message || 'Unable to save address', 'error'); }
    finally { setLoading(false); }
  }, [addrForm, editingAddress, notify]);

  const handleSetDefault = useCallback(async (id: string) => {
    setLoading(true);
    try {
      await api.patch(`/account/addresses/${id}`, { isDefault: true });
      const d: any = await api.get('/account/addresses');
      setAddresses(d.addresses || []);
      notify('Default address updated.', 'success');
    } catch (err: any) { notify(err.message || 'Unable to update default address', 'error'); }
    finally { setLoading(false); }
  }, [notify]);

  const handleDeleteAddress = useCallback(async (id: string) => {
    if (!window.confirm('Remove this address?')) return;
    setLoading(true);
    try {
      await api.del(`/account/addresses/${id}`);
      const d: any = await api.get('/account/addresses');
      setAddresses(d.addresses || []);
      notify('Address removed.', 'success');
    } catch (err: any) { notify(err.message || 'Unable to remove address', 'error'); }
    finally { setLoading(false); }
  }, [notify]);

  const handleOrderDetail = useCallback(async (id: string) => {
    setOrderDetail(null);
    try {
      const d: any = await api.get(`/account/orders/${id}`);
      setOrderDetail(d.order);
    } catch (err: any) { notify(err.message || 'Unable to load order details', 'error'); }
  }, [notify]);

  const orderDetailClose = useCallback(() => setOrderDetail(null), []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-bold text-brand-text">Account</h2>
          <p className="text-brand-muted">Manage your GranX account, addresses, and orders.</p>
        </div>
        <button onClick={handleLogout} className="text-sm text-brand-muted hover:text-rose-400 flex items-center gap-1">
          Sign out <span>→</span>
        </button>
      </div>

      <div className="flex gap-2 mb-6 border-b border-brand-border pb-2 overflow-x-auto">
        {(['profile', 'password', 'addresses', 'orders'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-2 text-sm font-medium transition-colors border-b-2 ${tab === t ? 'border-brand-accent text-brand-accent' : 'border-transparent text-brand-muted hover:text-brand-text'}`}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="rounded-xl border border-brand-border bg-brand-panel p-6">
          <h3 className="font-semibold text-brand-text mb-4">Profile information</h3>
          <form onSubmit={handleProfileSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Full name" error={profileErrors.name} required>
              <Input value={profile.name} onChange={(e) => handleProfileChange('name', e.target.value)} />
            </Field>
            <Field label="Phone" error={profileErrors.phone} required>
              <Input value={profile.phone} onChange={(e) => handleProfileChange('phone', e.target.value)} />
            </Field>
            <div className="md:col-span-2">
              <p className="text-xs text-brand-muted">Email: {user?.email}</p>
            </div>
            <Button type="submit" variant="primary" disabled={loading}>
              Save changes
            </Button>
          </form>
        </div>
      )}

      {tab === 'password' && (
        <div className="rounded-xl border border-brand-border bg-brand-panel p-6">
          <h3 className="font-semibold text-brand-text mb-4">Change password</h3>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <Field label="Current password" error={passwordErrors.currentPassword} required>
              <Input type="password" value={password.currentPassword} onChange={(e) => handlePasswordChange('currentPassword', e.target.value)} />
            </Field>
            <Field label="New password" error={passwordErrors.newPassword} required>
              <Input type="password" value={password.newPassword} onChange={(e) => handlePasswordChange('newPassword', e.target.value)} />
            </Field>
            <Button type="submit" variant="primary" disabled={loading}>
              Change password
            </Button>
          </form>
        </div>
      )}

      {tab === 'addresses' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-brand-border bg-brand-panel p-6">
            <h3 className="font-semibold text-brand-text mb-4">{editingAddress ? 'Edit address' : 'Add delivery address'}</h3>
            <form onSubmit={handleAddrSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Label" required>
                <Input value={addrForm.label} onChange={(e) => handleAddrChange('label', e.target.value)} />
              </Field>
              <Field label="Recipient" error={addrErrors.recipient} required>
                <Input value={addrForm.recipient} onChange={(e) => handleAddrChange('recipient', e.target.value)} />
              </Field>
              <Field label="Phone" error={addrErrors.phone} required>
                <Input value={addrForm.phone} onChange={(e) => handleAddrChange('phone', e.target.value)} />
              </Field>
              <Field label="Address line 1" error={addrErrors.line1} required>
                <Input value={addrForm.line1} onChange={(e) => handleAddrChange('line1', e.target.value)} />
              </Field>
              <Field label="Address line 2">
                <Input value={addrForm.line2} onChange={(e) => handleAddrChange('line2', e.target.value)} />
              </Field>
              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="City" error={addrErrors.city} required>
                  <Input value={addrForm.city} onChange={(e) => handleAddrChange('city', e.target.value)} />
                </Field>
                <Field label="State" error={addrErrors.state} required>
                  <Input value={addrForm.state} onChange={(e) => handleAddrChange('state', e.target.value)} />
                </Field>
                <Field label="Postal code" error={addrErrors.postal} required>
                  <Input value={addrForm.postal} onChange={(e) => handleAddrChange('postal', e.target.value)} />
                </Field>
              </div>
              <Field label="Country">
                <Input value={addrForm.country} onChange={(e) => handleAddrChange('country', e.target.value)} />
              </Field>
              <div className="flex items-start gap-2 md:col-span-2">
                <input id="isDefault" type="checkbox" checked={addrForm.isDefault} onChange={(e) => handleAddrChange('isDefault', e.target.checked)} className="rounded border-brand-border bg-brand-black text-brand-accent focus:ring-brand-accent" />
                <label htmlFor="isDefault" className="text-sm text-brand-muted cursor-pointer select-none">Set as default address</label>
              </div>
              <div className="md:col-span-2 flex gap-3">
                <Button type="submit" variant="primary" disabled={loading}>{editingAddress ? 'Update address' : 'Add address'}</Button>
                {editingAddress && (
                  <button type="button" onClick={() => { setEditingAddress(null); setAddrForm({ label: 'Home', recipient: '', phone: '', line1: '', line2: '', city: '', state: '', postal: '', country: 'US', isDefault: false }); }} className="btn-ghost">Cancel</button>
                )}
              </div>
            </form>
          </div>
          <div>
            <h3 className="font-semibold text-brand-text mb-4">Saved addresses</h3>
            <div className="space-y-3">
              {addresses.length === 0 ? (
                <p className="text-brand-muted">No saved addresses.</p>
              ) : (
                addresses.map((a) => (
                  <div key={a.id} className="rounded-xl border border-brand-border bg-brand-black/30 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <div className="font-medium text-brand-text">{a.label}</div>
                      <div className="text-sm text-brand-muted">{a.recipient} · {a.phone}</div>
                      <div className="text-sm text-brand-muted">{a.line1} {a.line2 ?? ''}</div>
                      <div className="text-sm text-brand-muted">{a.city}, {a.state} {a.postal}, {a.country}</div>
                      {a.isDefault && <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-brand-accent border border-brand-accent/20 bg-brand-accent/10 px-2 py-0.5 rounded">Default</span>}
                    </div>
                    <div className="flex gap-2">
                      {editingAddress === a.id ? null : (
                        <>
                          <button onClick={() => { setEditingAddress(a.id); setAddrForm({ label: a.label, recipient: a.recipient, phone: a.phone, line1: a.line1, line2: a.line2 ?? '', city: a.city, state: a.state, postal: a.postal, country: a.country, isDefault: a.isDefault }); }} className="text-xs text-brand-accent hover:underline">Edit</button>
                          <button onClick={() => handleSetDefault(a.id)} disabled={a.isDefault} className="text-xs text-brand-muted hover:text-brand-text">{a.isDefault ? 'Default' : 'Set default'}</button>
                          <button onClick={() => handleDeleteAddress(a.id)} className="text-xs text-rose-400 hover:underline">Delete</button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-6">
          <h3 className="font-semibold text-brand-text mb-4">Order history</h3>
          {orders.length === 0 ? (
            <p className="text-brand-muted">No orders yet.</p>
          ) : (
            <div className="rounded-xl border border-brand-border bg-brand-panel overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-brand-border/50 text-brand-muted text-xs uppercase">
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/50">
                  {orders.map((o) => <OrderRow key={o.id} order={o} onDetail={handleOrderDetail} />)}
                </tbody>
              </table>
            </div>
          )}
          {orderDetail && <OrderDetailSection order={orderDetail} onClose={orderDetailClose} />}
        </div>
      )}
    </div>
  );
}
