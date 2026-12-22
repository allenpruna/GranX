import { useState, useCallback } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { Button } from '../components/Button';
import { Input, Field } from '../components/Input';
import { EmptyState } from '../components/Common';

export default function Login() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, loading } = useAuth();
  const { notify } = useToast();
  const next = searchParams.get('next') || '/account';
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
      navigate(user.role === 'admin' && !next ? '/admin' : next);
    } catch (err: any) {
      notify(err.message || 'Invalid email or password', 'error');
    }
  }, [login, navigate, next, form, notify]);

  return (
    <div className="max-w-md mx-auto px-4 py-16 lg:px-8 lg:py-24">
      <div className="rounded-2xl border border-brand-border bg-brand-panel p-8 md:p-12 shadow-panel">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-xl border border-brand-accent/30 bg-brand-black flex items-center justify-center text-xs font-bold text-brand-accent tracking-widest">GX</div>
          <span className="font-bold text-xl text-brand-text">Gran<span className="text-brand-accent">X</span></span>
        </div>
        <h2 className="mt-4 text-2xl font-bold text-brand-text mb-8">Welcome back</h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <Field label="Email address" error={errors.email} required>
            <Input type="email" value={form.email} onChange={(e) => handleChange('email', e.target.value)} />
          </Field>
          <Field label="Password" error={errors.password} required>
            <Input type="password" value={form.password} onChange={(e) => handleChange('password', e.target.value)} />
          </Field>
          <div className="flex items-center justify-between">
            <label className="text-xs text-brand-muted cursor-pointer select-none">
              <input type="checkbox" className="rounded border-brand-border bg-brand-black text-brand-accent focus:ring-brand-accent" /> Remember me
            </label>
            <Link to="/register" className="text-xs text-brand-accent hover:underline">Create an account</Link>
          </div>
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            Sign in
          </Button>
        </form>
        <p className="mt-8 text-center text-xs text-brand-muted">
          New to GranX?{' '}
          <Link to="/register" className="text-brand-accent hover:underline font-medium">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
