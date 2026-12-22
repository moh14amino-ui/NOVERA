import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getLocalProducts, subscribeLocalStore } from '../services/localStoreService';
import type { Product } from '../types';

interface CatalogContextValue {
  products: Product[];
  bestSellers: Product[];
  newArrivals: Product[];
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(() => getLocalProducts());

  useEffect(() => {
    const sync = () => {
      setProducts(getLocalProducts());
    };
    sync();
    return subscribeLocalStore(sync);
  }, []);

  const bestSellers = useMemo(() => {
    const filtered = products.filter((p) => p.isBestSeller);
    return filtered.length > 0 ? filtered : products.slice(0, 3);
  }, [products]);

  const newArrivals = useMemo(() => {
    const filtered = products.filter((p) => p.isNewArrival);
    return filtered.length > 0 ? filtered : products.slice(0, 3);
  }, [products]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      products,
      bestSellers,
      newArrivals,
    }),
    [products, bestSellers, newArrivals],
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog must be used within CatalogProvider');
  }
  return ctx;
}
