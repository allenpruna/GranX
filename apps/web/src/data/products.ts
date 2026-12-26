export interface Product {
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
}

export const staticProducts: Product[] = [
  {
    id: 'g1',
    name: 'GranXInfinite',
    brand: 'GranX',
    description: 'Flagship smartphone with a fluid edge-to-edge display, all-day battery, and a pro-grade camera system.',
    imageUrl: '/images/products/GranXInfinite.png',
    isNew: true,
    minPrice: 999,
    maxPrice: 999,
    stock: 25,
    status: 'active',
    variantCount: 1,
    basePrice: 999,
    discountPrice: null,
    variants: [{ id: 'vg1', storage: '256 GB', color: 'Titanium Black', price: 999, stock: 25, active: true }],
  },
  {
    id: 'g2',
    name: 'GranXPhone',
    brand: 'GranX',
    description: 'Everyday smartphone with a bright display, long battery life, and clean software.',
    imageUrl: '/images/products/GranXPhone.png',
    isNew: false,
    minPrice: 699,
    maxPrice: 699,
    stock: 40,
    status: 'active',
    variantCount: 1,
    basePrice: 699,
    discountPrice: null,
    variants: [{ id: 'vg2', storage: '128 GB', color: 'Ocean Blue', price: 699, stock: 40, active: true }],
  },
  {
    id: 'g3',
    name: 'GranpadX',
    brand: 'GranX',
    description: 'Versatile tablet for work, streaming, and creativity, with a vivid display and all-day battery.',
    imageUrl: '/images/products/GranpadX.png',
    isNew: false,
    minPrice: 749,
    maxPrice: 749,
    stock: 30,
    status: 'active',
    variantCount: 1,
    basePrice: 749,
    discountPrice: null,
    variants: [{ id: 'vg3', storage: '128 GB', color: 'Graphite', price: 749, stock: 30, active: true }],
  },
  {
    id: 'g4',
    name: 'GranXFold',
    brand: 'GranX',
    description: 'Foldable smartphone with a compact closed size and a large inner display for multitasking.',
    imageUrl: '/images/products/GranXFold.png',
    isNew: true,
    minPrice: 1799,
    maxPrice: 1799,
    stock: 10,
    status: 'active',
    variantCount: 1,
    basePrice: 1799,
    discountPrice: null,
    variants: [{ id: 'vg4', storage: '512 GB', color: 'Titanium', price: 1799, stock: 10, active: true }],
  },
];
