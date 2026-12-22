import { Database, Search, SquarePen, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatDA } from '../../data/catalog';
import type { CollectionCategory, Product } from '../../types';
import { CATEGORY_LABELS, LOW_STOCK_THRESHOLD } from './sellerMeta';

interface InventoryTabProps {
  products: Product[];
  loading: boolean;
  importing: boolean;
  onImportDefaults: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => Promise<void>;
}

type StockFilter = 'all' | 'in_stock' | 'low' | 'out';

export function InventoryTab({
  products,
  loading,
  importing,
  onImportDefaults,
  onEditProduct,
  onDeleteProduct,
}: InventoryTabProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CollectionCategory>('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      const qty = p.stock ?? 0;
      if (stockFilter === 'out' && qty > 0) return false;
      if (stockFilter === 'low' && (qty <= 0 || qty > LOW_STOCK_THRESHOLD)) return false;
      if (stockFilter === 'in_stock' && qty <= LOW_STOCK_THRESHOLD) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        CATEGORY_LABELS[p.category].toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter, stockFilter]);

  const handleConfirmDelete = async (product: Product) => {
    if (!product.docId) return;
    setDeletingId(product.docId);
    try {
      await onDeleteProduct(product);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-3">
        <div className="h-12 rounded-lg bg-white border border-[#E2DFD7] animate-pulse" />
        <div className="h-72 rounded-lg bg-white border border-[#E2DFD7] animate-pulse" />
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <section className="rounded-xl bg-white border border-[#E2DFD7] p-10 flex flex-col items-center text-center gap-4">
        <div className="w-12 h-12 rounded-full bg-[#F3F1EC] border border-[#E2DFD7] flex items-center justify-center text-[#6B6A64]">
          <Database className="w-5 h-5" />
        </div>
        <h2 className="text-base font-semibold text-[#1C1C18]">المخزن فارغ</h2>
        <button
          type="button"
          onClick={onImportDefaults}
          disabled={importing}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1C1C18] text-white px-5 py-2.5 text-sm font-semibold hover:bg-[#33332E] transition-colors cursor-pointer disabled:opacity-60"
        >
          <span>{importing ? 'جارٍ الاستيراد...' : 'استيراد المنتجات الافتراضية'}</span>
        </button>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Compact Top Header + Search */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col shrink-0">
            <h1 className="font-seller-serif text-[22px] sm:text-[26px] font-medium text-[#1C1C18] leading-tight">
              جميع المنتجات
            </h1>
            <span className="text-xs text-[#78746C] font-seller-sans">
              {filtered.length} منتج
            </span>
          </div>

          <div className="relative flex-1 max-w-xs sm:max-w-sm">
            <Search className="w-3.5 h-3.5 text-[#8C8881] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث في المنتجات..."
              className="w-full rounded-xl bg-white border border-[#DCD8CF] pr-8 pl-3 py-2 text-xs sm:text-sm font-seller-sans text-[#1C1C18] placeholder:text-[#8C8881] focus:border-[#1C1C18] focus:outline-none"
            />
          </div>
        </div>

        {/* Compact Filter Selectors */}
        <div className="flex items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'all' | CollectionCategory)
            }
            aria-label="تصفية حسب القسم"
            className="flex-1 sm:flex-none rounded-lg bg-white border border-[#D8D5CD] px-2.5 py-1.5 text-xs text-[#1C1C18] focus:border-[#1C1C18] focus:outline-none"
          >
            <option value="all">جميع الأقسام</option>
            {(Object.keys(CATEGORY_LABELS) as CollectionCategory[]).map((key) => (
              <option key={key} value={key}>
                {CATEGORY_LABELS[key]}
              </option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as StockFilter)}
            aria-label="تصفية حسب حالة المخزون"
            className="flex-1 sm:flex-none rounded-lg bg-white border border-[#D8D5CD] px-2.5 py-1.5 text-xs text-[#1C1C18] focus:border-[#1C1C18] focus:outline-none"
          >
            <option value="all">كل الحالات</option>
            <option value="in_stock">متوفر</option>
            <option value="low">مخزون منخفض</option>
            <option value="out">نفد المخزون</option>
          </select>
        </div>
      </section>

      {/* Mobile-First Light Inventory List */}
      <section className="flex flex-col rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_6px_20px_-4px_rgba(28,28,24,0.08),0_2px_6px_-1px_rgba(28,28,24,0.04)] overflow-hidden">
        {/* Column Header Bar */}
        <div className="grid grid-cols-[44px_minmax(0,1fr)_64px_48px_54px] sm:grid-cols-[52px_minmax(0,1fr)_96px_72px_72px] md:grid-cols-[56px_minmax(0,1fr)_120px_88px_84px] items-center gap-2 sm:gap-3 bg-[#EFECE5] border-b border-[#E7E4DC] px-2.5 sm:px-4 py-2.5 text-[11px] font-medium text-[#78746C]">
          <span className="text-center">الصورة</span>
          <span>الاسم</span>
          <span className="text-center">السعر</span>
          <span className="text-center">المخزون</span>
          <span aria-hidden="true" />
        </div>

        {/* Rows */}
        <div className="divide-y divide-[#EFECE5]">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#78746C]">
              لا توجد نتائج مطابقة.
            </div>
          ) : (
            filtered.map((product) => {
              const qty = product.stock ?? 0;
              const keyId = product.docId || String(product.id);
              const isConfirming = confirmDeleteId === product.docId;
              const isDeleting = deletingId === product.docId;

              return (
                <div
                  key={keyId}
                  className="grid grid-cols-[44px_minmax(0,1fr)_64px_48px_54px] sm:grid-cols-[52px_minmax(0,1fr)_96px_72px_72px] md:grid-cols-[56px_minmax(0,1fr)_120px_88px_84px] items-center gap-2 sm:gap-3 px-2.5 sm:px-4 py-3 hover:bg-[#FAF9F6] transition-colors"
                >
                  {/* Thumbnail */}
                  <div className="w-[44px] h-[56px] sm:w-[52px] sm:h-[64px] rounded-lg bg-[#F3F1EC] border border-[#E7E4DC] overflow-hidden shrink-0">
                    <img
                      key={product.img}
                      src={product.img}
                      alt={product.name}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Name & Category Only */}
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <p
                      dir="ltr"
                      className="text-xs sm:text-sm font-medium text-[#1C1C18] leading-snug line-clamp-2 text-right"
                    >
                      {product.name}
                    </p>
                    <span className="text-[11px] sm:text-xs text-[#78746C] truncate">
                      {CATEGORY_LABELS[product.category]}
                    </span>
                  </div>

                  {/* Price */}
                  <div
                    dir="ltr"
                    className="text-center font-seller-sans text-xs sm:text-sm font-medium text-[#1C1C18] leading-tight"
                  >
                    <span className="block">{product.price.toLocaleString('en-US')}</span>
                    <span className="text-[10px] text-[#78746C] sm:hidden">DA</span>
                    <span className="hidden sm:inline text-[#78746C] ml-1">
                      {formatDA(product.price).replace(/.*DA/, 'DA')}
                    </span>
                  </div>

                  {/* Plain Stock Number (Green / Red, no circle) */}
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => onEditProduct(product)}
                      className={`font-seller-sans text-sm font-semibold cursor-pointer hover:opacity-75 transition-opacity ${
                        qty > 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                      }`}
                    >
                      {qty}
                    </button>
                  </div>

                  {/* Edit & Delete Actions */}
                  {isConfirming ? (
                    <div className="flex flex-col sm:flex-row items-center justify-end gap-1">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleConfirmDelete(product)}
                        className="w-full sm:w-auto rounded bg-[#DC2626] text-white px-1.5 py-1 text-[10px] font-semibold hover:bg-[#B91C1C] cursor-pointer disabled:opacity-50"
                      >
                        حذف
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setConfirmDeleteId(null)}
                        className="w-full sm:w-auto rounded border border-[#D8D5CD] px-1.5 py-1 text-[10px] text-[#6B6A64] hover:text-[#1C1C18] cursor-pointer"
                      >
                        لا
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-end gap-1 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => onEditProduct(product)}
                        aria-label={`تعديل ${product.name}`}
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-md inline-flex items-center justify-center text-[#474742] hover:text-[#1C1C18] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
                      >
                        <SquarePen className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(product.docId || null)}
                        aria-label={`حذف ${product.name}`}
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-md inline-flex items-center justify-center text-[#6B6A64] hover:text-[#DC2626] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
