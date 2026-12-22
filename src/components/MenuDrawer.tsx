import { ChevronLeft, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useCatalog } from '../context/CatalogContext';
import { formatDA } from '../data/catalog';
import {
  getLocalShippingFees,
  subscribeLocalStore,
  type ShippingFees,
} from '../services/localStoreService';
import type { Product, RoutePath } from '../types';
import { SafeImage } from './BrandElements';

interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: RoutePath) => void;
  onSelectProduct: (product: Product) => void;
}

const MENU_LINKS: { label: string; route: RoutePath }[] = [
  { label: 'التشكيلة الكاملة', route: '/collection/all' },
  { label: 'الإطلالات المنسقة', route: '/outfit' },
  { label: 'وصل حديثاً', route: '/new-arrivals' },
  { label: 'الأكثر مبيعاً', route: '/best-sellers' },
  { label: 'سلة التسوق', route: '/cart' },
];

export function MenuDrawer({ open, onClose, onNavigate, onSelectProduct }: MenuDrawerProps) {
  const { products } = useCatalog();
  const [query, setQuery] = useState('');
  const [shippingFees, setShippingFees] = useState<ShippingFees>(() =>
    getLocalShippingFees(),
  );

  useEffect(() => {
    const sync = () => setShippingFees(getLocalShippingFees());
    sync();
    return subscribeLocalStore(sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sub.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    ).slice(0, 4);
  }, [query, products]);

  if (!open) return null;

  const handleLink = (route: RoutePath) => {
    onClose();
    setQuery('');
    onNavigate(route);
  };

  return (
    <div className="fixed inset-0 z-50 bg-dark-surface/75 flex" role="dialog" aria-modal="true" aria-label="قائمة الجوال">
      <nav className="w-4/5 max-w-xs bg-dark-surface-container text-dark-on-surface border-l border-dark-outline-variant min-h-screen p-gutter-xl flex flex-col justify-between shadow-xl animate-enter">
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between border-b border-dark-outline-variant pb-gutter-md">
            <span
              dir="ltr"
              style={{ fontFamily: "'Cinzel', serif", letterSpacing: '0.2em' }}
              className="text-label-lg text-dark-on-surface"
            >
              NOVERA
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق القائمة"
              className="w-9 h-9 rounded-full inline-flex items-center justify-center text-dark-on-surface hover:bg-dark-surface-container-low transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <div className="rounded-full bg-dark-surface/75 border border-white/15 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
              <Search className="w-4 h-4 text-dark-on-surface-variant shrink-0" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث عن جاكيت، هودي، بنطال..."
                aria-label="ابحث في NOVERA"
                className="w-full bg-transparent border-0 p-0 text-body-sm text-dark-on-surface placeholder:text-dark-on-surface-variant focus:outline-none focus:ring-0"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="مسح البحث"
                  className="text-dark-on-surface-variant hover:text-dark-on-surface cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {query.trim().length > 0 && (
              <div className="flex flex-col gap-gutter-xs rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-sm">
                {matches.length === 0 ? (
                  <p className="text-body-sm text-dark-on-surface-variant text-center py-2">
                    لا توجد نتائج مطابقة.
                  </p>
                ) : (
                  matches.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        setQuery('');
                        onSelectProduct(item);
                      }}
                      className="flex items-center gap-gutter-sm p-1.5 rounded-sm hover:bg-dark-surface-container transition-colors text-right cursor-pointer"
                    >
                      <div className="w-10 h-12 rounded-sm overflow-hidden shrink-0 bg-dark-surface">
                        <SafeImage src={item.img} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p dir="ltr" className="text-body-sm font-semibold text-dark-on-surface truncate text-right">
                          {item.name}
                        </p>
                        <p dir="ltr" className="font-mono text-[11px] tabular-nums text-dark-on-surface-variant text-right">
                          {formatDA(item.price)}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <ul className="flex flex-col gap-gutter-md">
            {MENU_LINKS.map((link) => (
              <li key={link.route}>
                <button
                  type="button"
                  onClick={() => handleLink(link.route)}
                  className="w-full text-title-md flex items-center justify-between py-gutter-xs text-dark-on-surface hover:text-hover-neutral transition-colors cursor-pointer"
                >
                  <span>{link.label}</span>
                  <ChevronLeft className="w-4 h-4 text-dark-on-surface-variant" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-dark-outline-variant pt-gutter-md">
          <p className="text-body-sm text-dark-on-surface-variant">
            التوصيل: {shippingFees.desk} DA للمكتب · {shippingFees.home} DA للمنزل (58 ولاية)
          </p>
        </div>
      </nav>
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
    </div>
  );
}
