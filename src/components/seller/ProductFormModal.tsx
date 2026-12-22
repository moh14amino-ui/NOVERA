import { Loader2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { isValidImageSource } from '../../services/localStoreService';
import type { CollectionCategory, Product, ProductFormInput } from '../../types';
import { CATEGORY_LABELS } from './sellerMeta';

interface ProductFormModalProps {
  open: boolean;
  editingProduct: Product | null;
  onClose: () => void;
  onSave: (input: ProductFormInput, docId?: string) => Promise<void>;
}

type ImageSlotKey = 'img' | 'side' | 'back';

const CATEGORIES: CollectionCategory[] = ['jackets', 'hoodies', 'shirts', 'bottoms'];

const IMAGE_SLOTS: { key: ImageSlotKey; label: string; required?: boolean }[] = [
  { key: 'img', label: 'الصورة الأساسية *', required: true },
  { key: 'side', label: 'صورة الجانب' },
  { key: 'back', label: 'صورة الخلف' },
];

const EMPTY_FORM: ProductFormInput = {
  name: '',
  sub: '',
  price: 0,
  img: '',
  side: '',
  back: '',
  badge: '',
  category: 'shirts',
  stock: 10,
  isBestSeller: false,
  isNewArrival: true,
};

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

function compressImageFile(file: File): Promise<string> {
  if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
    return Promise.reject(
      new Error('يرجى اختيار صورة بصيغة مدعومة (JPG, PNG, WebP).'),
    );
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return Promise.reject(new Error('حجم الصورة كبير جداً (الحد الأقصى 15 ميجابايت).'));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('صيغة الصورة غير مدعومة.'));
      img.onload = () => {
        const maxSide = 680;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذر معالجة الصورة.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const webp = canvas.toDataURL('image/webp', 0.8);
        const result = webp.startsWith('data:image/webp')
          ? webp
          : canvas.toDataURL('image/jpeg', 0.8);
        if (!isValidImageSource(result)) {
          reject(new Error('حجم الصورة بعد الضغط ما زال كبيراً. اختر صورة أصغر.'));
          return;
        }
        resolve(result);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function buildFormState(product: Product | null): ProductFormInput {
  if (!product) return { ...EMPTY_FORM };
  return {
    name: product.name,
    sub: product.sub,
    price: product.price,
    img: product.img,
    side: product.side || '',
    back: product.back || '',
    badge: product.badge || '',
    category: product.category,
    stock: product.stock ?? 0,
    isBestSeller: Boolean(product.isBestSeller),
    isNewArrival: Boolean(product.isNewArrival),
  };
}

export function ProductFormModal({
  open,
  editingProduct,
  onClose,
  onSave,
}: ProductFormModalProps) {
  const inputRefs = useRef<Record<ImageSlotKey, HTMLInputElement | null>>({
    img: null,
    side: null,
    back: null,
  });

  const [form, setForm] = useState<ProductFormInput>(() => buildFormState(editingProduct));
  const [priceText, setPriceText] = useState(() =>
    editingProduct ? String(editingProduct.price) : '',
  );
  const [stockText, setStockText] = useState(() =>
    editingProduct ? String(editingProduct.stock ?? 0) : '10',
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingProduct) {
      setForm({
        name: editingProduct.name,
        sub: editingProduct.sub,
        price: editingProduct.price,
        img: editingProduct.img,
        side: editingProduct.side || '',
        back: editingProduct.back || '',
        badge: editingProduct.badge || '',
        category: editingProduct.category,
        stock: editingProduct.stock ?? 0,
        isBestSeller: Boolean(editingProduct.isBestSeller),
        isNewArrival: Boolean(editingProduct.isNewArrival),
      });
      setPriceText(String(editingProduct.price));
      setStockText(String(editingProduct.stock ?? 0));
    } else {
      setForm(EMPTY_FORM);
      setPriceText('');
      setStockText('10');
    }
    setError('');
  }, [open, editingProduct]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  const handleSlotFileChange = async (
    slot: ImageSlotKey,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    try {
      const compressed = await compressImageFile(file);
      setForm((prev) => ({ ...prev, [slot]: compressed }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل الصورة.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedPrice = Number(priceText);
    const parsedStock = Number(stockText);

    if (!form.name.trim()) {
      setError('اسم المنتج مطلوب.');
      return;
    }
    if (!form.sub.trim()) {
      setError('الوصف مطلوب.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice > 10000000) {
      setError('أدخل سعراً صحيحاً.');
      return;
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0 || parsedStock > 100000) {
      setError('أدخل كمية مخزون صحيحة.');
      return;
    }
    if (!isValidImageSource(form.img)) {
      setError('الصورة الأساسية مطلوبة.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          ...form,
          price: Math.round(parsedPrice),
          stock: Math.round(parsedStock),
        },
        editingProduct?.docId,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر الحفظ.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingProduct ? 'تعديل المنتج' : 'إضافة منتج'}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-[#E7E4DC] p-5 sm:p-6 flex flex-col gap-5 shadow-2xl font-seller-sans">
        <div className="flex items-center justify-between border-b border-[#EFECE5] pb-3.5">
          <h2 className="font-seller-serif text-xl font-medium text-[#1C1C18]">
            {editingProduct ? 'تعديل المنتج' : 'إضافة منتج'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[#6B6A64] hover:text-[#1C1C18] hover:bg-[#F3F1EC] cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {/* 3 Device Upload Image Slots */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {IMAGE_SLOTS.map((slot) => {
              const value = (form[slot.key] || '').trim();
              const hasImage = isValidImageSource(value);
              return (
                <div key={slot.key} className="flex flex-col gap-1.5">
                  <span className="text-[11px] text-[#6B6A64] text-center truncate">
                    {slot.label}
                  </span>
                  <div className="relative aspect-[3/4] rounded-lg bg-[#F7F6F2] border border-dashed border-[#C9C6C0] overflow-hidden">
                    <input
                      ref={(el) => {
                        inputRefs.current[slot.key] = el;
                      }}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                      onChange={(e) => handleSlotFileChange(slot.key, e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => inputRefs.current[slot.key]?.click()}
                      className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#6B6A64] hover:text-[#1C1C18] transition-colors cursor-pointer"
                    >
                      {hasImage ? (
                        <img
                          key={value}
                          src={value}
                          alt={slot.label}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <>
                          <Upload className="w-4 h-4" />
                          <span className="text-[10px]">رفع صورة</span>
                        </>
                      )}
                    </button>

                    {hasImage && !slot.required && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, [slot.key]: '' }))}
                        aria-label={`إزالة ${slot.label}`}
                        className="absolute top-1 left-1 w-6 h-6 rounded-full bg-white/90 border border-[#D8D5CD] text-[#1C1C18] inline-flex items-center justify-center hover:bg-white cursor-pointer shadow-sm"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2 flex flex-col gap-1">
              <label htmlFor="prod-name" className="text-xs text-[#6B6A64]">
                الاسم *
              </label>
              <input
                id="prod-name"
                type="text"
                dir="ltr"
                maxLength={100}
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full rounded-lg bg-[#F7F6F2] border border-[#D8D5CD] px-3 py-2 text-sm text-[#1C1C18] focus:border-[#1C1C18] focus:outline-none text-right"
              />
            </div>

            <div className="sm:col-span-2 flex flex-col gap-1">
              <label htmlFor="prod-sub" className="text-xs text-[#6B6A64]">
                الوصف *
              </label>
              <input
                id="prod-sub"
                type="text"
                maxLength={240}
                value={form.sub}
                onChange={(e) => setForm((prev) => ({ ...prev, sub: e.target.value }))}
                className="w-full rounded-lg bg-[#F7F6F2] border border-[#D8D5CD] px-3 py-2 text-sm text-[#1C1C18] focus:border-[#1C1C18] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="prod-price" className="text-xs text-[#6B6A64]">
                السعر (DA) *
              </label>
              <input
                id="prod-price"
                type="number"
                min={0}
                max={10000000}
                step={100}
                dir="ltr"
                value={priceText}
                onChange={(e) => setPriceText(e.target.value)}
                className="w-full rounded-xl bg-[#F7F6F2] border border-[#DCD8CF] px-3 py-2 font-seller-sans text-sm text-[#1C1C18] focus:border-[#1C1C18] focus:outline-none text-right"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="prod-stock" className="text-xs text-[#6B6A64]">
                المخزون *
              </label>
              <input
                id="prod-stock"
                type="number"
                min={0}
                max={100000}
                step={1}
                dir="ltr"
                value={stockText}
                onChange={(e) => setStockText(e.target.value)}
                className="w-full rounded-xl bg-[#F7F6F2] border border-[#DCD8CF] px-3 py-2 font-seller-sans text-sm text-[#1C1C18] focus:border-[#1C1C18] focus:outline-none text-right"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="prod-category" className="text-xs text-[#6B6A64]">
                القسم *
              </label>
              <select
                id="prod-category"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    category: e.target.value as CollectionCategory,
                  }))
                }
                className="w-full rounded-lg bg-[#F7F6F2] border border-[#D8D5CD] px-3 py-2 text-sm text-[#1C1C18] focus:border-[#1C1C18] focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="prod-badge" className="text-xs text-[#6B6A64]">
                الشارة
              </label>
              <input
                id="prod-badge"
                type="text"
                maxLength={40}
                value={form.badge || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, badge: e.target.value }))}
                className="w-full rounded-lg bg-[#F7F6F2] border border-[#D8D5CD] px-3 py-2 text-sm text-[#1C1C18] focus:border-[#1C1C18] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[#1C1C18] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isBestSeller}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, isBestSeller: e.target.checked }))
                }
                className="w-4 h-4 accent-[#1C1C18] rounded"
              />
              <span>الأكثر مبيعاً</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-[#1C1C18] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isNewArrival}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, isNewArrival: e.target.checked }))
                }
                className="w-4 h-4 accent-[#1C1C18] rounded"
              />
              <span>وصل حديثاً</span>
            </label>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-[#FEE2E2] border border-[#DC2626]/30 px-3 py-2 text-xs text-[#B91C1C]"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-[#ECEAE4] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-[#D8D5CD] px-4 py-2 text-xs text-[#6B6A64] hover:text-[#1C1C18] cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1C1C18] text-white px-5 py-2 text-xs font-semibold hover:bg-[#33332E] cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{editingProduct ? 'حفظ' : 'رفع المنتج'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
