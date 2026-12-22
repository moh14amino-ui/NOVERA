import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_CART } from '../data/catalog';
import { isValidImageSource } from '../services/localStoreService';
import type { CartItem } from '../types';

const CART_STORAGE_KEY = 'novera_cart_v1';
const MAX_ITEM_QTY = 50;
let cartLineCounter = 0;

function nextCartLineId(): number {
  cartLineCounter = (cartLineCounter + 1) % 1000;
  return Date.now() * 1000 + cartLineCounter;
}

interface CartContextValue {
  items: CartItem[];
  totalQty: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, 'id' | 'qty'>) => void;
  incrementQty: (id: number) => void;
  decrementQty: (id: number) => void;
  removeItem: (id: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function sanitizeCartItems(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [...DEFAULT_CART];
  const seenIds = new Set<number>();
  const clean: CartItem[] = [];

  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const candidate = entry as Partial<CartItem>;
    const name = typeof candidate.name === 'string' ? candidate.name.trim().slice(0, 100) : '';
    const img = typeof candidate.img === 'string' ? candidate.img.trim() : '';
    const price = Number(candidate.price);
    const qty = Number(candidate.qty);

    if (!name || !isValidImageSource(img) || !Number.isFinite(price) || price < 0) {
      continue;
    }

    let id =
      typeof candidate.id === 'number' && Number.isFinite(candidate.id) && candidate.id > 0
        ? Math.round(candidate.id)
        : nextCartLineId();
    while (seenIds.has(id)) {
      id += 1;
    }
    seenIds.add(id);

    const productId =
      typeof candidate.productId === 'number' &&
      Number.isFinite(candidate.productId) &&
      candidate.productId > 0
        ? Math.round(candidate.productId)
        : undefined;

    clean.push({
      id,
      ...(productId ? { productId } : {}),
      name,
      sub: typeof candidate.sub === 'string' ? candidate.sub.trim().slice(0, 240) : '',
      size: typeof candidate.size === 'string' && candidate.size.trim() ? candidate.size.trim().slice(0, 32) : 'M',
      price: Math.min(10000000, Math.round(price)),
      qty: Number.isFinite(qty) ? Math.max(1, Math.min(MAX_ITEM_QTY, Math.round(qty))) : 1,
      img,
    });
  }

  return clean;
}

function loadInitialCart(): CartItem[] {
  if (typeof window === 'undefined') return [...DEFAULT_CART];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === null) {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(DEFAULT_CART));
      return [...DEFAULT_CART];
    }
    const parsed = JSON.parse(raw);
    return sanitizeCartItems(parsed);
  } catch {
    return [...DEFAULT_CART];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors in restricted contexts
    }
  }, [items]);

  const addItem = useCallback((incoming: Omit<CartItem, 'id' | 'qty'>) => {
    if (!isValidImageSource(incoming.img) || !incoming.name.trim()) return;
    const normalizedSize = (incoming.size || 'M').trim().slice(0, 32) || 'M';
    setItems((prev) => {
      const idx = prev.findIndex((item) => {
        const sameTarget =
          incoming.productId && item.productId
            ? item.productId === incoming.productId
            : item.name === incoming.name.trim();
        return sameTarget && (item.size || 'M') === normalizedSize;
      });
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          qty: Math.min(MAX_ITEM_QTY, (next[idx].qty || 1) + 1),
        };
        return next;
      }
      return [
        ...prev,
        {
          ...incoming,
          name: incoming.name.trim().slice(0, 100),
          sub: incoming.sub.trim().slice(0, 240),
          size: normalizedSize,
          price: Math.max(0, Math.min(10000000, Math.round(Number(incoming.price) || 0))),
          id: nextCartLineId(),
          qty: 1,
        },
      ];
    });
  }, []);

  const incrementQty = useCallback((id: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, qty: Math.min(MAX_ITEM_QTY, (item.qty || 1) + 1) }
          : item,
      ),
    );
  }, []);

  const decrementQty = useCallback((id: number) => {
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (!target) return prev;
      if ((target.qty || 1) <= 1) {
        return prev.filter((item) => item.id !== id);
      }
      return prev.map((item) =>
        item.id === id ? { ...item, qty: (item.qty || 1) - 1 } : item,
      );
    });
  }, []);

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalQty = useMemo(
    () => items.reduce((sum, item) => sum + (item.qty || 1), 0),
    [items],
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * (item.qty || 1), 0),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalQty,
      subtotal,
      addItem,
      incrementQty,
      decrementQty,
      removeItem,
      clearCart,
    }),
    [items, totalQty, subtotal, addItem, incrementQty, decrementQty, removeItem, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
