import { ChangeEvent, InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  required?: boolean;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, required, error, ...props }, ref) => (
    <div className="mb-4">
      {label && (
        <label className="label block text-sm font-medium text-brand-text mb-1">
          {label}{required && <span className="ml-1 text-rose-400">*</span>}
        </label>
      )}
      <input
        ref={ref}
        className={`input ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}
    </div>
  )
);
Input.displayName = 'Input';

export interface FieldProps {
  label: string;
  error?: string;
  required?: boolean;
}

export function Field({ label, error, required, children }: FieldProps & { children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <label className="label">{label}{required ? <span className="ml-1 text-rose-400">*</span> : null}</label>
      {children}
      {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}
    </div>
  );
}
