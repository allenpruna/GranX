import { useState, useCallback } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { Button } from '../components/Button';
import { Input, Field } from '../components/Input';

export default function AdminLogin() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, loading } = useAuth();
  const { notify } = useToast();
  const next = searchParams.get('next') || '/admin';
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = useCallback((key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  }, []);

  const handleSubmit = useCallback(async (evt: React.FormEvent) => {
    evt.preventDefault();
    const e: Record<string, string> = {};
    if (!form.email) e.email = 'Email is required';
    if (!form.password) e.password = 'Password is required';
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      const user = await login(form.email, form.password);
      if (user.role !== 'admin') {
        notify('This account is not authorized for the admin dashboard.', 'error');
        return;
      }
      navigate(next);
    } catch (err: any) {
      notify(err.message || 'Invalid admin credentials', 'error');
    }
  }, [login, navigate, next, form, notify]);

  return (
    <div className="max-w-md mx-auto px-4 py-16 lg:px-8 lg:py-24">
      <div className="rounded-2xl border border-brand-border bg-brand-panel p-8 md:p-12 shadow-panel">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-xl border border-brand-accent/30 bg-brand-black flex items-center justify-center text-xs font-bold text-brand-accent tracking-widest">GX</div>
          <span className="font-bold text-xl text-brand-text">Gran<span className="text-brand-accent">X</span></span>
        </div>
        <h2 className="mt-4 text-2xl font-bold text-brand-text mb-2">Admin login</h2>
        <p className="text-brand-muted mb-8">Administrator access only. Customer accounts cannot access this dashboard.</p>
        <form onSubmit={handleSubmit} className="space-y-5">
          <Field label="Email address" error={errors.email} required>
            <Input type="email" value={form.email} onChange={(e) => handleChange('email', e.target.value)} />
          </Field>
          <Field label="Password" error={errors.password} required>
            <Input type="password" value={form.password} onChange={(e) => handleChange('password', e.target.value)} />
          </Field>
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            Sign in as administrator
          </Button>
        </form>
        <p className="mt-8 text-center text-xs text-brand-muted">
          Customer? <Link to="/login" className="text-brand-accent hover:underline font-medium">Sign in to your account</Link>
        </p>
      </div>
    </div>
  );
}
