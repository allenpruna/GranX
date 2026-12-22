import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from './api';
import { useAuth } from './auth';

export interface CartVariant {
  id: string;
  productId: string;
  storage: string;
  ram: string | null;
  color: string;
  price: number;
  stock: number;
  sku: string | null;
  active: boolean;
}

export interface CartItem {
  id: string;
  variantId: string;
  productId: string;
  productName: string;
  brand: string;
  imageUrl: string;
  variant: CartVariant;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  available: boolean;
  maxQuantity: number;
}

export interface Cart {
  cartId: string;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
}

interface CartState {
  cart: Cart | null;
  loading: boolean;
  refresh: () => Promise<void>;
  addItem: (variantId: string, quantity?: number) => Promise<Cart | null>;
  updateItem: (itemId: string, quantity: number) => Promise<Cart | null>;
  removeItem: (itemId: string) => Promise<Cart | null>;
  clearCart: () => Promise<Cart | null>;
}

const CartContext = createContext<CartState | null>(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [state, setState] = useState<{ cart: Cart | null; loading: boolean }>({ cart: null, loading: false });

  const refresh = useCallback(async () => {
    if (!user) { setState({ cart: null, loading: false }); return; }
    setState((s) => ({ ...s, loading: true }));
    try {
      const data: any = await api.get('/cart');
      setState({ cart: data, loading: false });
    } catch {
      setState((s) => ({ ...s, loading: false }));
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addItem = useCallback(async (variantId: string, quantity = 1) => {
    if (!user) return null;
    setState((s) => ({ ...s, loading: true }));
    try {
      const data: any = await api.post('/cart/items', { variantId, quantity });
      setState({ cart: data, loading: false });
      return data;
    } catch (error: any) {
      setState((s) => ({ ...s, loading: false }));
      throw error;
    }
  }, [user]);

  const updateItem = useCallback(async (itemId: string, quantity: number) => {
    if (!user) return null;
    setState((s) => ({ ...s, loading: true }));
    try {
      const data: any = await api.patch(`/cart/items/${itemId}`, { quantity });
      setState({ cart: data, loading: false });
      return data;
    } catch (error: any) {
      setState((s) => ({ ...s, loading: false }));
      throw error;
    }
  }, [user]);

  const removeItem = useCallback(async (itemId: string) => {
    if (!user) return null;
    setState((s) => ({ ...s, loading: true }));
    try {
      const data: any = await api.del(`/cart/items/${itemId}`);
      setState({ cart: data, loading: false });
      return data;
    } catch (error: any) {
      setState((s) => ({ ...s, loading: false }));
      throw error;
    }
  }, [user]);

  const clearCart = useCallback(async () => {
    if (!user) return null;
    setState((s) => ({ ...s, loading: true }));
    try {
      const data: any = await api.del('/cart');
      setState({ cart: data, loading: false });
      return data;
    } catch (error: any) {
      setState((s) => ({ ...s, loading: false }));
      throw error;
    }
  }, [user]);

  return (
    <CartContext.Provider value={{ ...state, refresh, addItem, updateItem, removeItem, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}
