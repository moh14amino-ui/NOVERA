import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { OrderRecord, Product } from '../../types';
import { CATEGORY_LABELS, LOW_STOCK_THRESHOLD } from './sellerMeta';
import type { ShippingFees } from '../../services/localStoreService';

interface OverviewTabProps {
  products: Product[];
  orders: OrderRecord[];
  shippingFees: ShippingFees;
  onSaveShippingFees: (fees: ShippingFees) => void;
  onNavigateTab: (tab: 'orders' | 'products') => void;
  onSelectOrder: (orderId: string) => void;
  onEditProduct: (product: Product) => void;
}

export function OverviewTab({
  products,
  orders,
  shippingFees,
  onSaveShippingFees,
  onNavigateTab,
  onSelectOrder,
  onEditProduct,
}: OverviewTabProps) {
  const [deskText, setDeskText] = useState(String(shippingFees.desk));
  const [homeText, setHomeText] = useState(String(shippingFees.home));

  useEffect(() => {
    setDeskText(String(shippingFees.desk));
    setHomeText(String(shippingFees.home));
  }, [shippingFees.desk, shippingFees.home]);

  const stats = useMemo(() => {
    const lowCount = products.filter((p) => {
      const qty = p.stock ?? 0;
      return qty > 0 && qty <= LOW_STOCK_THRESHOLD;
    }).length;
    const outCount = products.filter((p) => (p.stock ?? 0) <= 0).length;

    const deliveredOrders = orders.filter((o) => o.status === 'delivered');
    const revenue = deliveredOrders.reduce((sum, o) => sum + o.total, 0);
    const avgOrder =
      deliveredOrders.length > 0 ? Math.round(revenue / deliveredOrders.length) : 0;

    return {
      productCount: products.length,
      lowCount,
      outCount,
      orderCount: orders.length,
      revenue,
      avgOrder,
    };
  }, [products, orders]);

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);

  const lowStockProducts = useMemo(
    () =>
      products
        .filter((p) => (p.stock ?? 0) <= LOW_STOCK_THRESHOLD)
        .sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0))
        .slice(0, 8),
    [products],
  );

  const handleFeesSubmit = (e: FormEvent) => {
    e.preventDefault();
    const desk = Math.max(0, Math.min(50000, Math.round(Number(deskText) || 0)));
    const home = Math.max(0, Math.min(50000, Math.round(Number(homeText) || 0)));
    onSaveShippingFees({ desk, home });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 4 KPI Cards (2x2 on mobile, 4-col on desktop) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_6px_20px_-4px_rgba(28,28,24,0.08),0_2px_6px_-1px_rgba(28,28,24,0.04)] p-4 sm:p-5 flex flex-col gap-1.5">
          <span className="text-[11px] font-medium tracking-wider text-[#8C8881]">
            المنتجات
          </span>
          <span
            dir="ltr"
            className="font-seller-serif text-[28px] sm:text-[34px] font-medium text-[#1C1C18] leading-none text-right py-0.5"
          >
            {stats.productCount}
          </span>
          <span className="text-xs text-[#78746C] font-seller-sans">
            {stats.lowCount} منخفض · {stats.outCount} نافذ
          </span>
        </div>

        <div className="rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_6px_20px_-4px_rgba(28,28,24,0.08),0_2px_6px_-1px_rgba(28,28,24,0.04)] p-4 sm:p-5 flex flex-col gap-1.5">
          <span className="text-[11px] font-medium tracking-wider text-[#8C8881]">
            الطلبات
          </span>
          <span
            dir="ltr"
            className="font-seller-serif text-[28px] sm:text-[34px] font-medium text-[#1C1C18] leading-none text-right py-0.5"
          >
            {stats.orderCount}
          </span>
          <span className="text-xs text-[#78746C]">إجمالي الطلبات</span>
        </div>

        <div className="rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_6px_20px_-4px_rgba(28,28,24,0.08),0_2px_6px_-1px_rgba(28,28,24,0.04)] p-4 sm:p-5 flex flex-col gap-1.5">
          <span className="text-[11px] font-medium tracking-wider text-[#8C8881]">
            الإيرادات
          </span>
          <span
            dir="ltr"
            className="font-seller-serif text-[28px] sm:text-[34px] font-medium text-[#1C1C18] leading-none text-right py-0.5"
          >
            {stats.revenue.toLocaleString('en-US')}
          </span>
          <span className="text-xs text-[#78746C]">دج</span>
        </div>

        <div className="rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_6px_20px_-4px_rgba(28,28,24,0.08),0_2px_6px_-1px_rgba(28,28,24,0.04)] p-4 sm:p-5 flex flex-col gap-1.5">
          <span className="text-[11px] font-medium tracking-wider text-[#8C8881]">
            متوسط الطلب
          </span>
          <span
            dir="ltr"
            className="font-seller-serif text-[28px] sm:text-[34px] font-medium text-[#1C1C18] leading-none text-right py-0.5"
          >
            {stats.avgOrder.toLocaleString('en-US')}
          </span>
          <span className="text-xs text-[#78746C]">دج</span>
        </div>
      </section>

      {/* Recent Orders */}
      <section className="rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_6px_20px_-4px_rgba(28,28,24,0.08),0_2px_6px_-1px_rgba(28,28,24,0.04)] p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <h2 className="font-seller-serif text-lg sm:text-xl font-medium text-[#1C1C18]">
              أحدث الطلبات
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="text-xs sm:text-sm font-medium text-[#6B6A64] hover:text-[#1C1C18] transition-colors cursor-pointer whitespace-nowrap"
          >
            عرض الكل
          </button>
        </div>

        <div className="w-full">
          <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] items-center gap-2 sm:gap-4 rounded-lg bg-[#EFECE5] px-3 py-2.5 text-[11px] font-medium text-[#78746C]">
            <span>العميل</span>
            <span>الولاية</span>
            <span className="text-left">الإجمالي</span>
          </div>
          <div className="divide-y divide-[#EFECE5] text-xs sm:text-sm font-seller-sans">
            {recentOrders.length === 0 ? (
              <div className="py-7 text-center text-xs text-[#8C8881]">
                لا توجد طلبات حالياً
              </div>
            ) : (
              recentOrders.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onSelectOrder(order.id)}
                  className="w-full text-right grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] items-center gap-2 sm:gap-4 px-3 py-3 hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex flex-col">
                    <span className="font-medium text-[#1C1C18] truncate">
                      {order.customerName}
                    </span>
                    <span dir="ltr" className="text-[11px] text-[#78746C] text-right truncate">
                      {order.phone}
                    </span>
                  </div>
                  <span className="text-xs text-[#474742] truncate">
                    {order.wilaya}
                  </span>
                  <span
                    dir="ltr"
                    className="font-medium text-[#1C1C18] text-left whitespace-nowrap"
                  >
                    {order.total.toLocaleString('en-US')}{' '}
                    <span className="text-[10px] text-[#78746C]">DA</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Low Stock & Shipping Fees Grid on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Low Stock Card */}
        <section className="rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_6px_20px_-4px_rgba(28,28,24,0.08),0_2px_6px_-1px_rgba(28,28,24,0.04)] p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <h2 className="font-seller-serif text-lg sm:text-xl font-medium text-[#1C1C18]">
                نقص المخزون
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-xs sm:text-sm font-medium text-[#6B6A64] hover:text-[#1C1C18] transition-colors cursor-pointer whitespace-nowrap"
            >
              إدارة
            </button>
          </div>

          <div className="w-full">
            <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,0.9fr)_48px] items-center gap-2 sm:gap-3 rounded-lg bg-[#EFECE5] px-3 py-2.5 text-[11px] font-medium text-[#78746C]">
              <span>المنتج</span>
              <span>الفئة</span>
              <span className="text-center">المخزون</span>
            </div>
            <div className="divide-y divide-[#EFECE5] text-xs sm:text-sm font-seller-sans">
              {lowStockProducts.length === 0 ? (
                <div className="py-7 text-center text-xs text-[#8C8881]">
                  جميع المنتجات متوفرة
                </div>
              ) : (
                lowStockProducts.map((product) => {
                  const qty = product.stock ?? 0;
                  return (
                    <button
                      key={product.docId || product.id}
                      type="button"
                      onClick={() => onEditProduct(product)}
                      className="w-full text-right grid grid-cols-[minmax(0,1.35fr)_minmax(0,0.9fr)_48px] items-center gap-2 sm:gap-3 px-3 py-3 hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                    >
                      <span
                        dir="ltr"
                        className="min-w-0 font-medium text-[#1C1C18] text-right truncate"
                      >
                        {product.name}
                      </span>
                      <span className="min-w-0 text-xs text-[#6B6A64] truncate">
                        {CATEGORY_LABELS[product.category]}
                      </span>
                      <span
                        className={`text-center font-semibold tabular-nums ${
                          qty <= 0 ? 'text-[#DC2626]' : 'text-[#B45309]'
                        }`}
                      >
                        {qty}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* Shipping Fees Card */}
        <section className="rounded-2xl bg-white border border-[#E7E4DC] shadow-[0_6px_20px_-4px_rgba(28,28,24,0.08),0_2px_6px_-1px_rgba(28,28,24,0.04)] p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-seller-serif text-lg sm:text-xl font-medium text-[#1C1C18]">
              رسوم التوصيل
            </h2>
            <p className="text-xs text-[#78746C]">
              تضاف لكل طلب (دج)
            </p>
          </div>

          <form onSubmit={handleFeesSubmit} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="fee-desk" className="text-xs text-[#474742]">
                المكتب (bureau)
              </label>
              <input
                id="fee-desk"
                type="number"
                min={0}
                max={50000}
                step={50}
                dir="ltr"
                value={deskText}
                onChange={(e) => setDeskText(e.target.value)}
                className="w-full rounded-xl bg-white border border-[#DCD8CF] px-3.5 py-2.5 font-seller-sans text-sm text-[#1C1C18] focus:border-[#1C1C18] focus:outline-none text-right"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="fee-home" className="text-xs text-[#474742]">
                المنزل (à domicile)
              </label>
              <input
                id="fee-home"
                type="number"
                min={0}
                max={50000}
                step={50}
                dir="ltr"
                value={homeText}
                onChange={(e) => setHomeText(e.target.value)}
                className="w-full rounded-xl bg-white border border-[#DCD8CF] px-3.5 py-2.5 font-seller-sans text-sm text-[#1C1C18] focus:border-[#1C1C18] focus:outline-none text-right"
              />
            </div>

            <div className="pt-1">
              <button
                type="submit"
                className="rounded-full bg-[#1C1C18] text-white px-6 py-2.5 text-xs font-semibold hover:bg-[#33332E] transition-colors cursor-pointer"
              >
                حفظ الرسوم
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
