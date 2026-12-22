import { forwardRef, ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'primary', size = 'md', disabled, loading, children, ...props }, ref) => {
    const base = 'btn font-glacial transition-all duration-200 rounded-xl disabled:opacity-60 disabled:pointer-events-none focus:outline-none focus:ring-2 focus-ring-brand-accent/60';
    const variants: Record<string, string> = {
      primary: 'bg-brand-accent text-brand-black shadow-neon hover:shadow-neon-hover hover:-translate-y-[1px] active:scale-95',
      secondary:
        'border border-brand-border bg-transparent text-brand-text hover:bg-brand-panel hover:border-brand-accent/60 hover:shadow-neon active:scale-95',
      ghost: 'px-3 py-2 text-sm text-brand-muted hover:text-brand-text hover:bg-white/5 rounded-lg transition-colors',
      danger:
        'border border-rose-500/30 bg-transparent text-rose-400 hover:bg-rose-900/40 hover:border-rose-500 active:scale-95',
    };
    const sizes: Record<string, string> = {
      sm: 'px-3 py-2 text-xs',
      md: 'px-5 py-2.5 text-sm',
      lg: 'px-7 py-3.5 text-base',
    };
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      >
        {loading ? <span className="flex items-center gap-2">Loading…</span> : children}
      </button>
    );
  }
);
Button.displayName = 'Button';
