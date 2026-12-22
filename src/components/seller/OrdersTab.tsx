import {
  ChevronLeft,
  Loader2,
  MapPin,
  Package,
  Phone,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatDA } from '../../data/catalog';
import type { OrderRecord, OrderStatus } from '../../types';
import { ORDER_STATUS_LIST, ORDER_STATUS_META, formatOrderDate } from './sellerMeta';

interface OrdersTabProps {
  orders: OrderRecord[];
  loading: boolean;
  initialSelectedOrderId?: string | null;
  onClearInitialSelected?: () => void;
  onUpdateOrder: (orderId: string, status: OrderStatus, notes: string) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
}

export function OrdersTab({
  orders,
  loading,
  initialSelectedOrderId,
  onClearInitialSelected,
  onUpdateOrder,
  onDeleteOrder,
}: OrdersTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<OrderStatus>('pending');
  const [draftNotes, setDraftNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [modalError, setModalError] = useState('');

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId],
  );

  useEffect(() => {
    if (!initialSelectedOrderId) return;
    const target = orders.find((o) => o.id === initialSelectedOrderId);
    if (target) {
      setSelectedOrderId(target.id);
      setDraftStatus(target.status);
      setDraftNotes(target.notes || '');
      setConfirmDelete(false);
      setModalError('');
    }
    onClearInitialSelected?.();
  }, [initialSelectedOrderId, orders, onClearInitialSelected]);

  useEffect(() => {
    if (!selectedOrderId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setSelectedOrderId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedOrderId, saving]);

  const metrics = useMemo(() => {
    const total = orders.length;
    const pending = orders.filter((o) => o.status === 'pending').length;
    const active = orders.filter(
      (o) => o.status === 'confirmed' || o.status === 'shipping',
    ).length;
    const revenue = orders
      .filter((o) => o.status === 'delivered')
      .reduce((sum, o) => sum + o.total, 0);
    return { total, pending, active, revenue };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.orderRef.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.phone.toLowerCase().includes(q) ||
        order.wilaya.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const openOrder = (order: OrderRecord) => {
    setSelectedOrderId(order.id);
    setDraftStatus(order.status);
    setDraftNotes(order.notes || '');
    setConfirmDelete(false);
    setModalError('');
  };

  const handleSave = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    setModalError('');
    try {
      await onUpdateOrder(selectedOrder.id, draftStatus, draftNotes);
      setSelectedOrderId(null);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'تعذر تحديث الطلب.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    setModalError('');
    try {
      await onDeleteOrder(selectedOrder.id);
      setSelectedOrderId(null);
      setConfirmDelete(false);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'تعذر حذف الطلب.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-lg bg-white border border-[#E2DFD7] animate-pulse"
            />
          ))}
        </div>
        <div className="h-72 rounded-lg bg-white border border-[#E2DFD7] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Header Row */}
      <div className="flex flex-col gap-0.5">
        <h1 className="font-seller-serif text-[26px] sm:text-[32px] font-medium text-[#1C1C18] leading-tight">
          الطلبات
        </h1>
        <p className="text-xs sm:text-sm text-[#78746C]">متابعة وتأكيد طلبات العملاء</p>
      </div>

      {/* Orders KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_6px_20px_-4px_rgba(28,28,24,0.08),0_2px_6px_-1px_rgba(28,28,24,0.04)] p-4 sm:p-5 flex flex-col gap-1.5">
          <span className="text-[11px] font-medium tracking-wider text-[#8C8881]">
            إجمالي الطلبات
          </span>
          <span
            dir="ltr"
            className="font-seller-serif text-[28px] sm:text-[32px] font-medium text-[#1C1C18] leading-none text-right py-0.5"
          >
            {metrics.total}
          </span>
        </div>
        <div className="rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_6px_20px_-4px_rgba(28,28,24,0.08),0_2px_6px_-1px_rgba(28,28,24,0.04)] p-4 sm:p-5 flex flex-col gap-1.5">
          <span className="text-[11px] font-medium tracking-wider text-[#8C8881]">
            قيد المراجعة
          </span>
          <span
            dir="ltr"
            className="font-seller-serif text-[28px] sm:text-[32px] font-medium text-[#1C1C18] leading-none text-right py-0.5"
          >
            {metrics.pending}
          </span>
        </div>
        <div className="rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_6px_20px_-4px_rgba(28,28,24,0.08),0_2px_6px_-1px_rgba(28,28,24,0.04)] p-4 sm:p-5 flex flex-col gap-1.5">
          <span className="text-[11px] font-medium tracking-wider text-[#8C8881]">
            مؤكدة / توصيل
          </span>
          <span
            dir="ltr"
            className="font-seller-serif text-[28px] sm:text-[32px] font-medium text-[#1C1C18] leading-none text-right py-0.5"
          >
            {metrics.active}
          </span>
        </div>
        <div className="rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_6px_20px_-4px_rgba(28,28,24,0.08),0_2px_6px_-1px_rgba(28,28,24,0.04)] p-4 sm:p-5 flex flex-col gap-1.5">
          <span className="text-[11px] font-medium tracking-wider text-[#8C8881]">
            الإيرادات
          </span>
          <span
            dir="ltr"
            className="font-seller-serif text-[26px] sm:text-[30px] font-medium text-[#1C1C18] leading-none text-right py-0.5"
          >
            {metrics.revenue.toLocaleString('en-US')}
          </span>
          <span className="text-[11px] text-[#78746C]">دج</span>
        </div>
      </section>

      {/* Search & Status Filters */}
      <section className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#8C8881] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث برقم الطلب، الاسم، الهاتف، أو الولاية..."
            className="w-full rounded-xl bg-white border border-[#DCD8CF] pr-9 pl-3 py-2 text-sm font-seller-sans text-[#1C1C18] placeholder:text-[#8C8881] focus:border-[#1C1C18] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap border ${
              statusFilter === 'all'
                ? 'bg-[#1C1C18] text-white border-[#1C1C18] font-medium'
                : 'bg-white text-[#6B6A64] border-[#E7E4DC] hover:text-[#1C1C18]'
            }`}
          >
            الكل
          </button>
          {ORDER_STATUS_LIST.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap border ${
                statusFilter === st
                  ? 'bg-[#1C1C18] text-white border-[#1C1C18] font-medium'
                  : 'bg-white text-[#6B6A64] border-[#E7E4DC] hover:text-[#1C1C18]'
              }`}
            >
              {ORDER_STATUS_META[st].label}
            </button>
          ))}
        </div>
      </section>

      {/* Orders Table */}
      <section className="rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_6px_20px_-4px_rgba(28,28,24,0.08),0_2px_6px_-1px_rgba(28,28,24,0.04)] overflow-hidden">
        {orders.length === 0 ? (
          <div className="p-10 flex flex-col items-center text-center gap-3">
            <div className="w-12 h-12 rounded-full bg-[#F3F1EC] border border-[#E7E4DC] flex items-center justify-center text-[#78746C]">
              <Package className="w-5 h-5" />
            </div>
            <h2 className="font-seller-serif text-lg font-medium text-[#1C1C18]">
              لا توجد طلبات حالياً
            </h2>
          </div>
        ) : (
          <div className="w-full">
            <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto_auto] sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_110px_118px_24px] items-center gap-2 sm:gap-3 border-b border-[#E7E4DC] bg-[#EFECE5] px-3 sm:px-4 py-2.5 text-[11px] font-medium text-[#78746C]">
              <span>العميل</span>
              <span>الولاية</span>
              <span className="text-center">الإجمالي</span>
              <span className="text-center">الحالة</span>
              <span className="hidden sm:block" aria-hidden="true" />
            </div>
            <div className="divide-y divide-[#EFECE5] font-seller-sans">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#78746C]">
                  لا توجد طلبات مطابقة.
                </div>
              ) : (
                filtered.map((order) => {
                  const meta = ORDER_STATUS_META[order.status];
                  return (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => openOrder(order)}
                      className="w-full text-right grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto_auto] sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_110px_118px_24px] items-center gap-2 sm:gap-3 px-3 sm:px-4 py-3 hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 flex flex-col">
                        <span className="text-xs sm:text-sm text-[#1C1C18] font-medium truncate">
                          {order.customerName}
                        </span>
                        <span dir="ltr" className="text-[11px] text-[#78746C] text-right truncate">
                          {order.phone}
                        </span>
                      </div>

                      <div className="min-w-0 flex flex-col">
                        <span className="text-xs text-[#1C1C18] truncate">{order.wilaya}</span>
                        <span className="text-[11px] text-[#78746C] truncate">
                          {order.deliveryType === 'home' ? 'المنزل' : 'المكتب'}
                        </span>
                      </div>

                      <div
                        dir="ltr"
                        className="text-center text-[11px] sm:text-xs font-medium text-[#1C1C18] leading-tight whitespace-nowrap"
                      >
                        <span className="block sm:inline">
                          {order.total.toLocaleString('en-US')}
                        </span>{' '}
                        <span className="text-[10px] text-[#78746C]">DA</span>
                      </div>

                      <div className="flex justify-center">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] sm:text-[11px] font-medium whitespace-nowrap ${meta.borderClass} ${meta.textClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass}`} />
                          {meta.label}
                        </span>
                      </div>

                      <div className="hidden sm:flex justify-end">
                        <ChevronLeft className="w-4 h-4 text-[#78746C]" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </section>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`تفاصيل الطلب ${selectedOrder.orderRef}`}
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setSelectedOrderId(null);
          }}
        >
          <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-[#E7E4DC] p-6 flex flex-col gap-5 shadow-2xl font-seller-sans">
            <div className="flex items-start justify-between gap-4 border-b border-[#EFECE5] pb-4">
              <div className="flex flex-col gap-1">
                <span dir="ltr" className="text-xs text-[#78746C] text-right">
                  {selectedOrder.orderRef}
                </span>
                <h2 className="font-seller-serif text-xl font-medium text-[#1C1C18]">
                  {selectedOrder.customerName}
                </h2>
                <span dir="ltr" className="text-xs text-[#78746C] text-right">
                  {formatOrderDate(selectedOrder.createdAt)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                disabled={saving}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#78746C] hover:text-[#1C1C18] hover:bg-[#F3F1EC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Customer Contact */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#F7F6F2] border border-[#E7E4DC] p-4">
              <div className="flex items-center gap-2.5 text-sm text-[#1C1C18]">
                <Phone className="w-4 h-4 text-[#78746C] shrink-0" />
                <a
                  href={`tel:${selectedOrder.phone}`}
                  dir="ltr"
                  className="hover:underline"
                >
                  {selectedOrder.phone}
                </a>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-[#1C1C18]">
                <MapPin className="w-4 h-4 text-[#78746C] shrink-0" />
                <span>
                  {selectedOrder.wilaya} —{' '}
                  {selectedOrder.deliveryType === 'home' ? 'المنزل' : 'المكتب'}
                </span>
              </div>
            </div>

            {/* Order Items */}
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-medium text-[#78746C]">المنتجات المطلوبة</h3>
              <div className="rounded-xl border border-[#E7E4DC] divide-y divide-[#EFECE5] bg-[#F7F6F2]">
                {selectedOrder.items.map((item, idx) => (
                  <div
                    key={`${selectedOrder.id}-${item.productId}-${idx}`}
                    className="flex items-center gap-3 p-3"
                  >
                    <div className="w-10 h-12 rounded-lg overflow-hidden bg-white border border-[#E7E4DC] shrink-0 flex items-center justify-center">
                      {item.img ? (
                        <img
                          key={`${selectedOrder.id}-${item.img}`}
                          src={item.img}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Package className="w-4 h-4 text-[#8C8881]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p dir="ltr" className="text-sm text-[#1C1C18] font-medium truncate text-right">
                        {item.name}
                      </p>
                      <p className="text-xs text-[#78746C]">
                        المقاس: <span dir="ltr">{item.size}</span> · الكمية:{' '}
                        <span dir="ltr">{item.qty}</span>
                      </p>
                    </div>
                    <span dir="ltr" className="text-xs font-medium text-[#1C1C18] shrink-0">
                      {formatDA(item.price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="flex flex-col gap-2 border-t border-[#EFECE5] pt-4 text-sm">
              <div className="flex justify-between text-[#78746C]">
                <span>المجموع الفرعي</span>
                <span dir="ltr" className="text-[#1C1C18]">
                  {formatDA(selectedOrder.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#78746C]">
                <span>التوصيل</span>
                <span dir="ltr" className="text-[#1C1C18]">
                  {formatDA(selectedOrder.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-[#1C1C18] pt-1 border-t border-[#EFECE5]">
                <span>الإجمالي</span>
                <span dir="ltr">
                  {formatDA(selectedOrder.total)}
                </span>
              </div>
            </div>

            {/* Status & Notes */}
            <div className="flex flex-col gap-3 border-t border-[#ECEAE4] pt-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="order-status-select" className="text-xs text-[#6B6A64]">
                  حالة الطلب
                </label>
                <select
                  id="order-status-select"
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value as OrderStatus)}
                  className="w-full rounded-lg bg-[#F7F6F2] border border-[#D8D5CD] px-3 py-2.5 text-sm text-[#1C1C18] focus:border-[#1C1C18] focus:outline-none"
                >
                  {ORDER_STATUS_LIST.map((st) => (
                    <option key={st} value={st}>
                      {ORDER_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="order-notes" className="text-xs text-[#6B6A64]">
                  ملاحظات
                </label>
                <textarea
                  id="order-notes"
                  rows={2}
                  maxLength={500}
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  className="w-full rounded-lg bg-[#F7F6F2] border border-[#D8D5CD] px-3 py-2 text-sm text-[#1C1C18] focus:border-[#1C1C18] focus:outline-none resize-none"
                />
              </div>

              {modalError && (
                <p
                  role="alert"
                  className="rounded-lg bg-[#FEE2E2] border border-[#DC2626]/30 px-3 py-2 text-xs text-[#B91C1C]"
                >
                  {modalError}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEAE4] pt-4">
              {confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDelete}
                    className="rounded-lg bg-[#DC2626] text-white px-3 py-2 text-xs font-semibold hover:bg-[#B91C1C] cursor-pointer disabled:opacity-50"
                  >
                    تأكيد الحذف
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg border border-[#D8D5CD] px-3 py-2 text-xs text-[#6B6A64] hover:text-[#1C1C18] cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DC2626]/35 px-3 py-2 text-xs text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف الطلب</span>
                </button>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1C1C18] text-white px-5 py-2 text-sm font-semibold hover:bg-[#33332E] cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>حفظ الحالة</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
