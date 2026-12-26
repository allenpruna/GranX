import { useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { Button } from './Button';
import { Input, Field } from './Input';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated?: () => void;
}

export function AuthModal({ open, onClose, onAuthenticated }: AuthModalProps) {
  const { login, register, loading: authLoading } = useAuth();
  const { notify } = useToast();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login form state
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Register form state
  const [regForm, setRegForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [regSubmitting, setRegSubmitting] = useState(false);

  const handleLoginChange = useCallback((key: string, value: string) => {
    setLoginForm((prev) => ({ ...prev, [key]: value }));
    setLoginErrors((prev) => ({ ...prev, [key]: '' }));
  }, []);

  const handleLoginSubmit = useCallback(async (evt: React.FormEvent) => {
    evt.preventDefault();
    const e: Record<string, string> = {};
    if (!loginForm.email) e.email = 'Email is required';
    if (!loginForm.password) e.password = 'Password is required';
    setLoginErrors(e);
    if (Object.keys(e).length) return;
    setLoginSubmitting(true);
    try {
      await login(loginForm.email, loginForm.password);
      onClose();
      onAuthenticated?.();
      notify('Welcome back.', 'success');
    } catch (err: any) {
      notify(err.message || 'Invalid email or password', 'error');
    } finally {
      setLoginSubmitting(false);
    }
  }, [login, loginForm, onClose, onAuthenticated, notify]);

  const handleRegChange = useCallback((key: string, value: string) => {
    setRegForm((prev) => ({ ...prev, [key]: value }));
    setRegErrors((prev) => ({ ...prev, [key]: '' }));
  }, []);

  const validateReg = useCallback(() => {
    const e: Record<string, string> = {};
    if (!regForm.name) e.name = 'Full name is required';
    if (!regForm.email) e.email = 'Email is required';
    if (!regForm.password) e.password = 'Password is required';
    if (regForm.password !== regForm.confirmPassword) e.confirmPassword = 'Passwords do not match';
    setRegErrors(e);
    return Object.keys(e).length === 0;
  }, [regForm]);

  const handleRegSubmit = useCallback(async (evt: React.FormEvent) => {
    evt.preventDefault();
    if (!validateReg()) return;
    setRegSubmitting(true);
    try {
      await register(regForm);
      onClose();
      onAuthenticated?.();
      notify('Account created. You are now signed in.', 'success');
    } catch (err: any) {
      notify(err.message || 'Unable to create account', 'error');
    } finally {
      setRegSubmitting(false);
    }
  }, [register, regForm, onClose, onAuthenticated, notify, validateReg]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      {/* Modal */}
      <div
        className="relative z-10 w-full max-w-md mx-auto"
        role="dialog"
        aria-modal="true"
      >
        <div className="rounded-2xl border border-brand-border bg-brand-panel p-8 md:p-12 shadow-panel relative">
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute right-4 top-4 p-2 text-brand-muted hover:text-brand-text transition-colors"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Logo */}
          <div className="flex items-center gap-2 mb-6">
            <img src="/images/logo.png" alt="GranX" className="h-6 w-auto" />
          </div>

          {/* Tabs */}
          <div className="flex gap-4 mb-8">
            <button
              onClick={() => setMode('login')}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${mode === 'login' ? 'border-brand-accent text-brand-accent' : 'border-transparent text-brand-muted hover:text-brand-text'}`}
            >
              Sign in
            </button>
            <button
              onClick={() => setMode('register')}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${mode === 'register' ? 'border-brand-accent text-brand-accent' : 'border-transparent text-brand-muted hover:text-brand-text'}`}
            >
              Create account
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <h2 className="text-2xl font-bold text-brand-text mb-2">Welcome back</h2>
              <p className="text-brand-muted text-sm mb-6">Sign in to your GranX account</p>
              <Field label="Email address" error={loginErrors.email} required>
                <Input type="email" value={loginForm.email} onChange={(e) => handleLoginChange('email', e.target.value)} />
              </Field>
              <Field label="Password" error={loginErrors.password} required>
                <Input type="password" value={loginForm.password} onChange={(e) => handleLoginChange('password', e.target.value)} />
              </Field>
              <div className="flex items-center justify-between">
                <LinkToRegister onClick={() => setMode('register')}>
                  Create an account →
                </LinkToRegister>
              </div>
              <Button type="submit" variant="primary" className="w-full" disabled={loginSubmitting || authLoading}>
                {loginSubmitting ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleRegSubmit} className="space-y-5">
              <h2 className="text-2xl font-bold text-brand-text mb-2">Create an account</h2>
              <p className="text-brand-muted text-sm mb-6">Join GranX today</p>
              <Field label="Full name" error={regErrors.name} required>
                <Input value={regForm.name} onChange={(e) => handleRegChange('name', e.target.value)} />
              </Field>
              <Field label="Email address" error={regErrors.email} required>
                <Input type="email" value={regForm.email} onChange={(e) => handleRegChange('email', e.target.value)} />
              </Field>
              <Field label="Password" error={regErrors.password} required>
                <Input type="password" value={regForm.password} onChange={(e) => handleRegChange('password', e.target.value)} />
              </Field>
              <Field label="Confirm password" error={regErrors.confirmPassword} required>
                <Input type="password" value={regForm.confirmPassword} onChange={(e) => handleRegChange('confirmPassword', e.target.value)} />
              </Field>
              <p className="text-xs text-brand-muted">Password must be at least 8 characters.</p>
              <div className="flex items-center justify-between">
                <LinkToLogin onClick={() => setMode('login')}>
                  Already have an account? Sign in →
                </LinkToLogin>
              </div>
              <Button type="submit" variant="primary" className="w-full" disabled={regSubmitting || authLoading}>
                {regSubmitting ? 'Creating account…' : 'Create account'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  , document.body);
}

function LinkToRegister({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <span onClick={onClick} className="text-xs text-brand-accent hover:underline cursor-pointer select-none">
      {children}
    </span>
  );
}

function LinkToLogin({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <span onClick={onClick} className="text-xs text-brand-accent hover:underline cursor-pointer select-none">
      {children}
    </span>
  );
}
