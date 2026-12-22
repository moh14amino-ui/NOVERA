import { Check, Loader2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { SafeImage } from '../components/BrandElements';
import { useCart } from '../context/CartContext';
import { ALGERIA_WILAYAS, formatDA } from '../data/catalog';
import {
  getLocalShippingFees,
  submitLocalCodOrder,
  subscribeLocalStore,
  type ShippingFees,
} from '../services/localStoreService';
import type { RoutePath } from '../types';

interface CartPageProps {
  onNavigate: (route: RoutePath) => void;
}

export function CartPage({ onNavigate }: CartPageProps) {
  const { items, totalQty, subtotal, incrementQty, decrementQty, removeItem, clearCart } =
    useCart();

  const [customerName, setCustomerName] = useState('');
  const [wilaya, setWilaya] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryType, setDeliveryType] = useState<'desk' | 'home'>('desk');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [shippingFees, setShippingFees] = useState<ShippingFees>(() =>
    getLocalShippingFees(),
  );
  const [confirmation, setConfirmation] = useState<{
    message: string;
  } | null>(null);

  useEffect(() => {
    const syncFees = () => setShippingFees(getLocalShippingFees());
    syncFees();
    return subscribeLocalStore(syncFees);
  }, []);

  const deliveryFee =
    subtotal === 0
      ? 0
      : deliveryType === 'home'
        ? shippingFees.home
        : shippingFees.desk;
  const deliveryLabel =
    deliveryType === 'home'
      ? `المنزل (${shippingFees.home} DA)`
      : `المكتب (${shippingFees.desk} DA)`;
  const total = subtotal + deliveryFee;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = customerName.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName || !wilaya || !trimmedPhone) {
      setFormError('يرجى ملء الاسم الكامل واختيار الولاية وإدخال رقم الهاتف.');
      return;
    }

    const phoneDigits = trimmedPhone.replace(/\D/g, '');
    if (phoneDigits.length < 8 || !/^[0-9+\s-]+$/.test(trimmedPhone)) {
      setFormError('يرجى إدخال رقم هاتف صحيح (مثال: 0555123456).');
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const saved = await submitLocalCodOrder({
        customerName: trimmedName,
        wilaya,
        phone: trimmedPhone,
        deliveryType,
        items,
      });
      setConfirmation({
        message: `شكراً ${trimmedName} — ولاية ${wilaya}، التوصيل إلى ${deliveryLabel}. الإجمالي: ${formatDA(saved.total)}.`,
      });
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'تعذر تسجيل الطلب حالياً. حاول مجدداً.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseConfirmation = () => {
    setConfirmation(null);
    clearCart();
    setCustomerName('');
    setWilaya('');
    setPhone('');
  };

  return (
    <main className="flex-1 flex flex-col gap-gutter-xl px-page-margin md:px-6 lg:px-8 py-gutter-xl pb-section">
      {/* Page Intro */}
      <section className="flex items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span dir="ltr" className="text-label-sm tracking-wider text-dark-on-surface-variant uppercase">
            NOVERA BAG
          </span>
          <h1 className="text-display-lg-mobile text-dark-on-surface">سلة التسوق</h1>
        </div>
        <span className="text-body-sm text-dark-on-surface-variant tabular-nums">
          {totalQty === 1 ? 'منتج واحد' : `${totalQty} منتجات`}
        </span>
      </section>

      {items.length === 0 ? (
        <section className="rounded bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
          <div className="w-12 h-12 rounded-full bg-dark-surface-container border border-dark-outline-variant flex items-center justify-center text-dark-on-surface-variant">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="text-title-md text-dark-on-surface">سلتك فارغة حالياً</h2>
            <p className="text-body-sm text-dark-on-surface-variant text-pretty">
              اكتشف قطع NOVERA الجديدة وأضف إطلالتك المفضلة إلى السلة.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/collection/all')}
            className="inline-flex items-center justify-center rounded-full bg-dark-primary text-dark-on-primary px-gutter-xl py-gutter-md text-label-lg hover:bg-hover-neutral transition-colors cursor-pointer"
          >
            تصفح التشكيلة
          </button>
        </section>
      ) : (
        <div className="flex flex-col gap-gutter-xl lg:grid lg:grid-cols-[1.25fr_0.85fr] lg:items-start lg:gap-8">
          {/* Cart Items List */}
          <section aria-label="المنتجات المضافة" className="flex flex-col gap-gutter-md">
            {items.map((item) => (
              <article
                key={item.id}
                className="rounded bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex gap-gutter-md items-stretch"
              >
                <div className="w-24 shrink-0 rounded-sm bg-dark-surface-container-low overflow-hidden aspect-[3/4]">
                  <SafeImage
                    src={item.img}
                    alt={item.name}
                    className="w-full h-full object-cover object-center"
                  />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-gutter-sm">
                  <div className="flex items-start justify-between gap-gutter-xs">
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <h2 dir="ltr" className="text-body-md font-semibold text-dark-on-surface text-right truncate">
                        {item.name}
                      </h2>
                      <p className="text-body-sm text-dark-on-surface-variant line-clamp-1">
                        {item.sub}
                      </p>
                      <span
                        dir="ltr"
                        className="inline-flex w-fit items-center rounded-sm bg-dark-surface-container-low border border-dark-outline-variant px-gutter-sm py-0.5 font-mono text-label-sm text-dark-on-surface-variant"
                      >
                        Size: {item.size}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`إزالة ${item.name}`}
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container-low shrink-0 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                    <div className="inline-flex items-center rounded-full border border-dark-outline-variant bg-dark-surface-container-low">
                      <button
                        type="button"
                        onClick={() => decrementQty(item.id)}
                        aria-label="إنقاص الكمية"
                        className="w-7 h-7 rounded-full inline-flex items-center justify-center text-dark-on-surface hover:bg-dark-surface-container transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span dir="ltr" className="px-gutter-sm font-mono text-mono-sm tabular-nums text-dark-on-surface">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => incrementQty(item.id)}
                        aria-label="زيادة الكمية"
                        className="w-7 h-7 rounded-full inline-flex items-center justify-center text-dark-on-surface hover:bg-dark-surface-container transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span dir="ltr" className="font-mono text-mono-sm tabular-nums text-dark-on-surface">
                      {formatDA(item.price * item.qty)}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </section>

          {/* Order Summary & COD Checkout Form */}
          <section aria-label="ملخص الطلب وبيانات التوصيل" className="flex flex-col gap-gutter-lg lg:sticky lg:top-24">
            <div className="rounded bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <h2 className="text-title-md text-dark-on-surface">ملخص الطلب</h2>
              <div className="flex flex-col gap-gutter-sm border-b border-dark-outline-variant pb-gutter-md">
                <div className="flex items-center justify-between">
                  <span className="text-body-md text-dark-on-surface-variant">المجموع الفرعي</span>
                  <span dir="ltr" className="font-mono text-mono-sm tabular-nums text-dark-on-surface">
                    {formatDA(subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-body-md text-dark-on-surface-variant">التوصيل</span>
                  <span dir="ltr" className="font-mono text-mono-sm tabular-nums text-dark-on-surface">
                    {formatDA(deliveryFee)}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-title-md text-dark-on-surface">الإجمالي</span>
                <span dir="ltr" className="font-mono text-title-md tabular-nums text-dark-on-surface">
                  {formatDA(total)}
                </span>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="rounded bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
              noValidate
            >
              <h2 className="text-title-md text-dark-on-surface">بياناتك</h2>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="customer-name" className="text-body-sm text-dark-on-surface-variant">
                  الاسم الكامل
                </label>
                <input
                  id="customer-name"
                  type="text"
                  autoComplete="name"
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setFormError('');
                  }}
                  placeholder="الاسم واللقب"
                  className="w-full rounded-sm bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md py-gutter-md text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant focus:border-dark-primary focus:outline-none focus:ring-0"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="wilaya-select" className="text-body-sm text-dark-on-surface-variant">
                  الولاية
                </label>
                <select
                  id="wilaya-select"
                  value={wilaya}
                  onChange={(e) => {
                    setWilaya(e.target.value);
                    setFormError('');
                  }}
                  className="w-full rounded-sm bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md py-gutter-md text-body-md text-dark-on-surface focus:border-dark-primary focus:outline-none focus:ring-0"
                >
                  <option value="">اختر الولاية</option>
                  {ALGERIA_WILAYAS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="customer-phone" className="text-body-sm text-dark-on-surface-variant">
                  رقم الهاتف
                </label>
                <input
                  id="customer-phone"
                  type="tel"
                  dir="ltr"
                  autoComplete="tel"
                  maxLength={20}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setFormError('');
                  }}
                  placeholder="0555123456"
                  className="w-full rounded-sm bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md py-gutter-md font-mono text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant focus:border-dark-primary focus:outline-none focus:ring-0 text-right"
                />
              </div>

              <fieldset className="flex flex-col gap-gutter-sm">
                <legend className="text-body-sm text-dark-on-surface-variant pb-gutter-xs">
                  التوصيل
                </legend>
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <label
                    className={`cursor-pointer rounded-sm bg-dark-surface-container-low border px-gutter-sm py-gutter-md flex items-center justify-between gap-gutter-xs transition-colors ${
                      deliveryType === 'desk'
                        ? 'border-dark-primary'
                        : 'border-dark-outline-variant'
                    }`}
                  >
                    <span className="flex items-center gap-gutter-xs min-w-0">
                      <input
                        type="radio"
                        name="delivery-type"
                        value="desk"
                        checked={deliveryType === 'desk'}
                        onChange={() => setDeliveryType('desk')}
                        className="accent-white shrink-0"
                      />
                      <span className="text-body-sm text-dark-on-surface leading-tight">
                        المكتب <span className="text-dark-on-surface-variant">(bureau)</span>
                      </span>
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono text-[11px] tabular-nums text-dark-on-surface-variant whitespace-nowrap shrink-0"
                    >
                      {shippingFees.desk} DA
                    </span>
                  </label>

                  <label
                    className={`cursor-pointer rounded-sm bg-dark-surface-container-low border px-gutter-sm py-gutter-md flex items-center justify-between gap-gutter-xs transition-colors ${
                      deliveryType === 'home'
                        ? 'border-dark-primary'
                        : 'border-dark-outline-variant'
                    }`}
                  >
                    <span className="flex items-center gap-gutter-xs min-w-0">
                      <input
                        type="radio"
                        name="delivery-type"
                        value="home"
                        checked={deliveryType === 'home'}
                        onChange={() => setDeliveryType('home')}
                        className="accent-white shrink-0"
                      />
                      <span className="text-body-sm text-dark-on-surface leading-tight">
                        المنزل <span className="text-dark-on-surface-variant">(domicile)</span>
                      </span>
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono text-[11px] tabular-nums text-dark-on-surface-variant whitespace-nowrap shrink-0"
                    >
                      {shippingFees.home} DA
                    </span>
                  </label>
                </div>
              </fieldset>

              {formError && (
                <p role="alert" className="text-body-sm text-dark-error">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-dark-primary text-dark-on-primary py-gutter-md text-label-lg tracking-normal hover:bg-hover-neutral active:scale-95 transition-transform cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'جارٍ إرسال الطلب...' : 'إتمام الطلب'}</span>
              </button>
              <p className="text-body-sm text-dark-on-surface-variant text-center">
                الدفع عند الاستلام متوفر في جميع الولايات
              </p>
            </form>
          </section>
        </div>
      )}

      {/* Order Confirmation Modal */}
      {confirmation && (
        <div
          className="fixed inset-0 z-50 bg-dark-surface/80 backdrop-blur-sm flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد الطلب"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseConfirmation();
          }}
        >
          <div className="w-full max-w-sm rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-xl flex flex-col items-center text-center gap-gutter-md shadow-2xl animate-enter">
            <div className="w-12 h-12 rounded-full bg-dark-primary text-dark-on-primary flex items-center justify-center">
              <Check className="w-5 h-5" />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="text-title-md text-dark-on-surface">تم تأكيد طلبك بنجاح</h2>
              <p className="text-body-sm text-dark-on-surface-variant text-pretty">
                {confirmation.message}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCloseConfirmation}
              className="w-full rounded-full bg-dark-primary text-dark-on-primary py-gutter-md text-label-lg hover:bg-hover-neutral transition-colors cursor-pointer"
            >
              حسناً
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
