import { useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { Button } from '../components/Button';
import { Input, Field } from '../components/Input';

export default function Register() {
  const navigate = useNavigate();
  const { register, loading } = useAuth();
  const { notify } = useToast();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = useCallback((key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  }, []);

  const validate = useCallback(() => {
    const e: Record<string, string> = {};
    if (!form.name) e.name = 'Full name is required';
    if (!form.email) e.email = 'Email is required';
    if (!form.password) e.password = 'Password is required';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [form]);

  const handleSubmit = useCallback(async (evt: React.FormEvent) => {
    evt.preventDefault();
    if (!validate()) return;
    try {
      await register(form);
      notify('Account created. You are now signed in.', 'success');
      navigate('/account');
    } catch (err: any) {
      notify(err.message || 'Unable to create account', 'error');
    }
  }, [register, navigate, form, notify]);

  return (
    <div className="max-w-md mx-auto px-4 py-16 lg:px-8 lg:py-24">
      <div className="rounded-2xl border border-brand-border bg-brand-panel p-8 md:p-12 shadow-panel">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-xl border border-brand-accent/30 bg-brand-black flex items-center justify-center text-xs font-bold text-brand-accent tracking-widest">GX</div>
          <span className="font-bold text-xl text-brand-text">Gran<span className="text-brand-accent">X</span></span>
        </div>
        <h2 className="mt-4 text-2xl font-bold text-brand-text mb-8">Create an account</h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <Field label="Full name" error={errors.name} required>
            <Input value={form.name} onChange={(e) => handleChange('name', e.target.value)} />
          </Field>
          <Field label="Email address" error={errors.email} required>
            <Input type="email" value={form.email} onChange={(e) => handleChange('email', e.target.value)} />
          </Field>
          <Field label="Password" error={errors.password} required>
            <Input type="password" value={form.password} onChange={(e) => handleChange('password', e.target.value)} />
          </Field>
          <Field label="Confirm password" error={errors.confirmPassword} required>
            <Input type="password" value={form.confirmPassword} onChange={(e) => handleChange('confirmPassword', e.target.value)} />
          </Field>
          <p className="text-xs text-brand-muted">Password must be at least 8 characters.</p>
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            Create account
          </Button>
        </form>
        <p className="mt-8 text-center text-xs text-brand-muted">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-accent hover:underline font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
