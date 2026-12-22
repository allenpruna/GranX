import { Children, ReactNode, useCallback, useState } from 'react';
import { AuthProvider } from '../lib/auth';
import { CartProvider } from '../lib/cart';
import { ToastProvider, useToast } from '../lib/toast';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <CartProvider>
        <ToastProvider>{children}</ToastProvider>
      </CartProvider>
    </AuthProvider>
  );
}

export function ToastContainer() {
  const { toasts, notify, dismiss } = useToast();
  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-panel transition-all ${
            t.type === 'success'
              ? 'border-brand-accent/30 bg-brand-panel/90 text-brand-text backdrop-blur'
              : t.type === 'error'
              ? 'border-rose-500/30 bg-rose-900/60 text-white backdrop-blur'
              : 'border-brand-border bg-brand-panel text-brand-text backdrop-blur'
          }`}
          style={{ animation: 'fadeIn 0.3s ease-out both' }}
        >
          <span className={t.type === 'success' ? 'text-brand-accent' : t.type === 'error' ? 'text-rose-400' : 'text-brand-accent'}>
            {t.type === 'success' ? '✔' : t.type === 'error' ? '✖' : 'ℹ'}
          </span>
          <p className="leading-relaxed">{t.message}</p>
          <button
            onClick={() => dismiss(t.id)}
            className="ml-auto opacity-50 hover:opacity-100 p-1"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
