import { ExternalLink, LogOut, Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { InventoryTab } from '../components/seller/InventoryTab';
import { OrdersTab } from '../components/seller/OrdersTab';
import { OverviewTab } from '../components/seller/OverviewTab';
import { ProductFormModal } from '../components/seller/ProductFormModal';
import { useCatalog } from '../context/CatalogContext';
import {
  createLocalProduct,
  deleteLocalOrder,
  deleteLocalProduct,
  getLocalOrders,
  getLocalShippingFees,
  restoreDefaultLocalProducts,
  subscribeLocalStore,
  syncSellerSnapshotToServer,
  updateLocalOrder,
  updateLocalProduct,
  updateLocalShippingFees,
  type ShippingFees,
} from '../services/localStoreService';
import type { OrderRecord, OrderStatus, Product, ProductFormInput } from '../types';

type SellerTab = 'dashboard' | 'products' | 'orders';

const TABS: { key: SellerTab; label: string }[] = [
  { key: 'dashboard', label: 'لوحة التحكم' },
  { key: 'products', label: 'المنتجات' },
  { key: 'orders', label: 'الطلبات' },
];

interface SellerDashboardPageProps {
  sellerEmail?: string | null;
  onSignOut?: () => void;
}

export function SellerDashboardPage({
  sellerEmail,
  onSignOut,
}: SellerDashboardPageProps) {
  const { products } = useCatalog();

  const [activeTab, setActiveTab] = useState<SellerTab>('dashboard');
  const [orders, setOrders] = useState<OrderRecord[]>(() => getLocalOrders());
  const [shippingFees, setShippingFees] = useState<ShippingFees>(() =>
    getLocalShippingFees(),
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [importing, setImporting] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const prevHtmlBg = document.documentElement.style.backgroundColor;
    const prevBodyBg = document.body.style.backgroundColor;
    const prevBodyColor = document.body.style.color;
    document.documentElement.style.backgroundColor = '#F7F6F2';
    document.body.style.backgroundColor = '#F7F6F2';
    document.body.style.color = '#1C1C18';
    return () => {
      document.documentElement.style.backgroundColor = prevHtmlBg;
      document.body.style.backgroundColor = prevBodyBg;
      document.body.style.color = prevBodyColor;
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    const syncStore = () => {
      setOrders(getLocalOrders());
      setShippingFees(getLocalShippingFees());
    };
    syncStore();
    return subscribeLocalStore(syncStore);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      syncSellerSnapshotToServer(products, orders);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [products, orders]);

  const handleSaveProduct = async (input: ProductFormInput, docId?: string) => {
    if (docId) {
      await updateLocalProduct(docId, input);
      showToast('ok', 'تم تحديث المنتج.');
    } else {
      await createLocalProduct(input);
      showToast('ok', 'تم رفع المنتج الجديد.');
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!product.docId) return;
    try {
      await deleteLocalProduct(product.docId);
      showToast('ok', `تم حذف ${product.name}.`);
    } catch {
      showToast('err', 'تعذر حذف المنتج.');
    }
  };

  const handleImportDefaults = async () => {
    setImporting(true);
    try {
      const count = await restoreDefaultLocalProducts();
      if (count > 0) {
        showToast('ok', `تمت استعادة ${count} منتجات.`);
      } else {
        showToast('ok', 'جميع المنتجات موجودة.');
      }
    } catch {
      showToast('err', 'تعذر استعادة المنتجات.');
    } finally {
      setImporting(false);
    }
  };

  const handleUpdateOrder = async (
    orderId: string,
    status: OrderStatus,
    notes: string,
  ) => {
    try {
      await updateLocalOrder(orderId, status, notes);
      showToast('ok', 'تم تحديث حالة الطلب.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تحديث الطلب.';
      showToast('err', msg);
      throw err;
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteLocalOrder(orderId);
      showToast('ok', 'تم حذف الطلب.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر حذف الطلب.';
      showToast('err', msg);
      throw err;
    }
  };

  const handleSaveShippingFees = (nextFees: ShippingFees) => {
    try {
      const saved = updateLocalShippingFees(nextFees);
      setShippingFees(saved);
      showToast('ok', 'تم حفظ رسوم التوصيل.');
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'تعذر حفظ رسوم التوصيل.',
      );
    }
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const handleSelectOrderFromOverview = (orderId: string) => {
    setSelectedOrderId(orderId);
    setActiveTab('orders');
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#1C1C18] font-seller-sans flex flex-col">
      {/* Compact Editorial Top Bar */}
      <header className="sticky top-0 z-30 bg-[#F7F6F2]/95 backdrop-blur-md border-b border-[#E7E4DC]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <a
              href="/#/"
              dir="ltr"
              aria-label="الانتقال إلى متجر NOVERA"
              style={{ fontFamily: "'Cinzel', serif", letterSpacing: '0.2em' }}
              className="text-base sm:text-lg font-bold text-[#1C1C18] hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              NOVERA
            </a>
            <a
              href="/#/"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#6B6A64] hover:text-[#1C1C18] transition-colors whitespace-nowrap"
            >
              <span>المتجر</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1C18] text-white px-4 py-2 text-xs font-medium hover:bg-[#33332E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة منتج</span>
            </button>

            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                title={sellerEmail ? `تسجيل الخروج (${sellerEmail})` : 'تسجيل الخروج'}
                aria-label="تسجيل الخروج"
                className="w-8 h-8 rounded-full border border-[#E7E4DC] bg-white text-[#6B6A64] hover:text-[#1C1C18] hover:border-[#C9C6C0] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 3-Tab Segmented Division (Dashboard | Products | Orders) */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-3">
          <nav
            aria-label="تبويبات لوحة البائع"
            className="grid grid-cols-3 gap-1 rounded-2xl bg-[#EFECE5] p-1"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`rounded-xl py-2 px-3 text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#1C1C18] font-medium shadow-xs'
                      : 'text-[#6B6A64] hover:text-[#1C1C18]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {toast && (
          <div
            role="status"
            className={`mb-5 rounded-xl border px-4 py-2.5 text-xs ${
              toast.type === 'ok'
                ? 'border-[#16A34A]/30 bg-[#DCFCE7] text-[#15803D]'
                : 'border-[#DC2626]/30 bg-[#FEE2E2] text-[#B91C1C]'
            }`}
          >
            {toast.text}
          </div>
        )}

        {activeTab === 'dashboard' && (
          <OverviewTab
            products={products}
            orders={orders}
            shippingFees={shippingFees}
            onSaveShippingFees={handleSaveShippingFees}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onSelectOrder={handleSelectOrderFromOverview}
            onEditProduct={openEditModal}
          />
        )}

        {activeTab === 'products' && (
          <InventoryTab
            products={products}
            loading={false}
            importing={importing}
            onImportDefaults={handleImportDefaults}
            onEditProduct={openEditModal}
            onDeleteProduct={handleDeleteProduct}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersTab
            orders={orders}
            loading={false}
            initialSelectedOrderId={selectedOrderId}
            onClearInitialSelected={() => setSelectedOrderId(null)}
            onUpdateOrder={handleUpdateOrder}
            onDeleteOrder={handleDeleteOrder}
          />
        )}
      </main>

      <ProductFormModal
        key={
          modalOpen
            ? `modal-${editingProduct?.docId || editingProduct?.id || 'new'}`
            : 'modal-closed'
        }
        open={modalOpen}
        editingProduct={editingProduct}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveProduct}
      />
    </div>
  );
}
