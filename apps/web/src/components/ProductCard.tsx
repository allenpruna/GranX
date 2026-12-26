import { Fragment } from 'react';
import { currency } from '../lib/api';

export interface ProductCardProps {
  product: {
    id: string;
    name: string;
    brand: string;
    description: string;
    imageUrl: string;
    isNew: boolean;
    minPrice: number | null;
    maxPrice: number | null;
    stock: number;
    status: string;
    variantCount: number;
    basePrice?: number | null;
    discountPrice?: number | null;
    variants: Array<{ id: string; storage: string; color: string; price: number; stock: number; active: boolean }>;
  };
  onAdd?: (variantId: string) => void;
  compact?: boolean;
}

export function ProductCard({ product, onAdd, compact = false }: ProductCardProps) {
  const firstVariant = product.variants[0];
  const available = product.status === 'active' && product.stock > 0 && firstVariant?.stock > 0;
  const base = product.basePrice ?? null;
  const discount = product.discountPrice ?? null;
  const hasDiscount = base != null && discount != null && discount < base;
  const price = hasDiscount && discount != null ? discount : (firstVariant?.price ?? product.minPrice ?? 0);
  const original = base != null && base > price ? base : null;

  return (
    <article className="card group cursor-pointer flex flex-col">
      <div className="relative h-64 flex-none overflow-hidden bg-brand-black/30">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
        {!available && (
          <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/60 backdrop-blur-sm text-sm font-medium text-white">
            Out of stock
          </div>
        )}
        <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/60 px-2 py-1 text-xs text-brand-text">
          {product.brand}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-xs font-medium text-brand-muted uppercase tracking-wider">{product.brand}</span>
          {product.isNew && (
            <span className="px-2 py-0.5 rounded text-[10px] font-bold text-brand-accent border border-brand-accent/20 bg-brand-accent/10">
              New
            </span>
          )}
        </div>
        <h3 className="font-semibold text-brand-text leading-snug line-clamp-2">{product.name}</h3>
        <p className="mt-1 text-xs text-brand-muted line-clamp-2">{product.description}</p>
        <div className="mt-3 flex flex-wrap items-baseline gap-2">
          <span className="font-bold text-brand-text">{currency(price)}</span>
          {original && <span className="text-sm text-brand-muted line-through">{currency(original)}</span>}
          {!compact && (
            <span className="ml-auto text-xs text-brand-muted">{product.variantCount} configs</span>
          )}
        </div>
        {!compact && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {[...new Set(product.variants.map((v) => v.storage))].slice(0, 3).map((s) => (
              <span key={s} className="px-2 py-1 rounded border border-brand-border/50 text-[10px] text-brand-muted bg-white/5">
                {s}
              </span>
            ))}
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-brand-muted">{available ? 'In stock' : 'Unavailable'}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (onAdd && firstVariant) onAdd(firstVariant.id);
            }}
            disabled={!available || !firstVariant}
            className="btn-primary disabled:opacity-40 w-full sm:w-auto"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <article className="card">
      <div className="h-64 bg-brand-panel rounded-xl mb-4" />
      <div className="h-4 w-24 bg-brand-panel rounded mb-1" />
      <div className="h-5 w-full bg-brand-panel rounded mb-1" />
      <div className="h-3 w-3/4 bg-brand-panel rounded mb-3" />
      <div className="flex gap-2">
        <div className="h-8 w-1/3 bg-brand-panel rounded" />
        <div className="h-8 w-1/3 bg-brand-panel rounded" />
        <div className="h-8 ml-auto bg-brand-panel rounded" />
      </div>
    </article>
  );
}
