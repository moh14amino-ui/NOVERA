import { ALGERIA_WILAYAS, ALL_PRODUCTS, OUTFITS } from '../data/catalog';
import type {
  CartItem,
  CollectionCategory,
  OrderItem,
  OrderRecord,
  OrderStatus,
  Product,
  ProductFormInput,
} from '../types';

const PRODUCTS_KEY = 'novera_local_products_v1';
const ORDERS_KEY = 'novera_local_orders_v1';
const SHIPPING_FEES_KEY = 'novera_local_shipping_fees_v1';
const SYNC_CHANNEL = 'novera_local_store_sync';
const PHONE_PATTERN = /^[0-9+\s-]+$/;
const SAFE_DATA_IMAGE_PATTERN =
  /^data:image\/(?:webp|jpeg|jpg|png|gif);base64,[A-Za-z0-9+/=\s]+$/i;
const MAX_DATA_IMAGE_LENGTH = 450_000;
const VALID_CATEGORIES = new Set<CollectionCategory>([
  'jackets',
  'hoodies',
  'shirts',
  'bottoms',
]);
const VALID_STATUSES = new Set<OrderStatus>([
  'pending',
  'confirmed',
  'shipping',
  'delivered',
  'cancelled',
]);
const VALID_WILAYAS = new Set<string>(ALGERIA_WILAYAS);

export interface ShippingFees {
  desk: number;
  home: number;
}

const DEFAULT_SHIPPING_FEES: ShippingFees = {
  desk: 400,
  home: 600,
};

interface StoredProduct {
  id: number;
  docId: string;
  name: string;
  sub: string;
  price: number;
  img: string;
  side?: string;
  back?: string;
  badge?: string;
  category: CollectionCategory;
  stock: number;
  isBestSeller: boolean;
  isNewArrival: boolean;
  updatedAt: string;
}

interface StoredOrder {
  id: string;
  orderRef: string;
  customerName: string;
  wilaya: string;
  phone: string;
  deliveryType: 'desk' | 'home';
  status: OrderStatus;
  items: OrderItem[];
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

const listeners = new Set<() => void>();
let channel: BroadcastChannel | null = null;
let orderCounter = 0;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!channel) {
    channel = new BroadcastChannel(SYNC_CHANNEL);
    channel.onmessage = () => {
      listeners.forEach((cb) => cb());
    };
  }
  return channel;
}

function notifyChange() {
  listeners.forEach((cb) => cb());
  try {
    getChannel()?.postMessage({ ts: Date.now() });
  } catch {
    // Ignore BroadcastChannel errors
  }
}

if (typeof window !== 'undefined') {
  getChannel();
  window.addEventListener('storage', (e) => {
    if (
      e.key === PRODUCTS_KEY ||
      e.key === ORDERS_KEY ||
      e.key === SHIPPING_FEES_KEY
    ) {
      listeners.forEach((cb) => cb());
    }
  });
}

function buildInitialProducts(): StoredProduct[] {
  const nowIso = new Date().toISOString();
  return ALL_PRODUCTS.map((product) => ({
    id: product.id,
    docId: `prod_${product.id}`,
    name: product.name,
    sub: product.sub,
    price: product.price,
    img: product.img,
    side: product.side,
    back: product.back,
    badge: product.badge,
    category: product.category,
    stock: product.isBestSeller ? 18 : product.isNewArrival ? 14 : 10,
    isBestSeller: Boolean(product.isBestSeller),
    isNewArrival: Boolean(product.isNewArrival),
    updatedAt: nowIso,
  }));
}

function normalizeStoredProduct(raw: unknown): StoredProduct | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<StoredProduct>;
  const id = Number(item.id);
  const name = typeof item.name === 'string' ? item.name.trim().slice(0, 100) : '';
  const sub = typeof item.sub === 'string' ? item.sub.trim().slice(0, 240) : '';
  const img = typeof item.img === 'string' ? item.img.trim() : '';
  const category = VALID_CATEGORIES.has(item.category as CollectionCategory)
    ? (item.category as CollectionCategory)
    : 'shirts';

  if (!Number.isFinite(id) || id <= 0 || !name) return null;

  const fallback = ALL_PRODUCTS.find((p) => p.id === Math.round(id));
  const safeImg = isValidImageSource(img)
    ? img
    : fallback?.img || '';
  if (!safeImg) return null;

  const safeSide =
    typeof item.side === 'string' && isValidImageSource(item.side)
      ? item.side.trim()
      : undefined;
  const safeBack =
    typeof item.back === 'string' && isValidImageSource(item.back)
      ? item.back.trim()
      : undefined;

  return {
    id: Math.round(id),
    docId:
      typeof item.docId === 'string' && item.docId.trim()
        ? item.docId.trim().slice(0, 128)
        : `prod_${Math.round(id)}`,
    name,
    sub: sub || fallback?.sub || name,
    price:
      typeof item.price === 'number' && Number.isFinite(item.price)
        ? Math.max(0, Math.min(10000000, Math.round(item.price)))
        : 0,
    img: safeImg,
    ...(safeSide ? { side: safeSide } : {}),
    ...(safeBack ? { back: safeBack } : {}),
    ...(typeof item.badge === 'string' && item.badge.trim()
      ? { badge: item.badge.trim().slice(0, 40) }
      : {}),
    category,
    stock:
      typeof item.stock === 'number' && Number.isFinite(item.stock)
        ? Math.max(0, Math.min(100000, Math.round(item.stock)))
        : 0,
    isBestSeller: Boolean(item.isBestSeller),
    isNewArrival: Boolean(item.isNewArrival),
    updatedAt:
      typeof item.updatedAt === 'string' && item.updatedAt
        ? item.updatedAt
        : new Date().toISOString(),
  };
}

function readStoredProducts(): StoredProduct[] {
  if (typeof window === 'undefined') return buildInitialProducts();
  try {
    const raw = window.localStorage.getItem(PRODUCTS_KEY);
    if (raw === null) {
      const seed = buildInitialProducts();
      try {
        window.localStorage.setItem(PRODUCTS_KEY, JSON.stringify(seed));
      } catch {
        // Ignore storage write errors during initial read
      }
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return buildInitialProducts();
    return parsed
      .map(normalizeStoredProduct)
      .filter((entry): entry is StoredProduct => entry !== null);
  } catch {
    return buildInitialProducts();
  }
}

function persistStorageValue(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    throw new Error(
      'مساحة التخزين المحلية ممتلئة. يرجى تقليل حجم الصور أو حذف بعض العناصر.',
    );
  }
}

function writeStoredProducts(list: StoredProduct[]) {
  persistStorageValue(PRODUCTS_KEY, JSON.stringify(list));
  notifyChange();
}

function normalizeStoredOrderItem(raw: unknown): OrderItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<OrderItem>;
  const name =
    typeof candidate.name === 'string' ? candidate.name.trim().slice(0, 100) : '';
  const img = typeof candidate.img === 'string' ? candidate.img.trim() : '';
  if (!name) return null;

  return {
    productId:
      typeof candidate.productId === 'number' &&
      Number.isFinite(candidate.productId) &&
      candidate.productId > 0
        ? Math.round(candidate.productId)
        : 1,
    name,
    size:
      typeof candidate.size === 'string' && candidate.size.trim()
        ? candidate.size.trim().slice(0, 32)
        : 'M',
    qty:
      typeof candidate.qty === 'number' && Number.isFinite(candidate.qty)
        ? Math.max(1, Math.min(50, Math.round(candidate.qty)))
        : 1,
    price:
      typeof candidate.price === 'number' && Number.isFinite(candidate.price)
        ? Math.max(0, Math.min(10000000, Math.round(candidate.price)))
        : 0,
    img: isValidImageSource(img) ? img : '',
  };
}

function normalizeStoredOrder(raw: unknown): StoredOrder | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<StoredOrder>;
  const id = typeof item.id === 'string' ? item.id.trim().slice(0, 128) : '';
  const customerName =
    typeof item.customerName === 'string'
      ? item.customerName.trim().slice(0, 100)
      : '';
  if (!id || !customerName) return null;

  const status: OrderStatus = VALID_STATUSES.has(item.status as OrderStatus)
    ? (item.status as OrderStatus)
    : 'pending';
  const items = Array.isArray(item.items)
    ? item.items
        .map(normalizeStoredOrderItem)
        .filter((entry): entry is OrderItem => entry !== null)
    : [];

  return {
    id,
    orderRef:
      typeof item.orderRef === 'string' && item.orderRef.trim()
        ? item.orderRef.trim().slice(0, 24)
        : `#NV-${id.slice(-4)}`,
    customerName,
    wilaya:
      typeof item.wilaya === 'string' ? item.wilaya.trim().slice(0, 80) : '',
    phone: typeof item.phone === 'string' ? item.phone.trim().slice(0, 20) : '',
    deliveryType: item.deliveryType === 'home' ? 'home' : 'desk',
    status,
    items,
    itemCount:
      typeof item.itemCount === 'number' && Number.isFinite(item.itemCount)
        ? Math.max(0, Math.round(item.itemCount))
        : items.reduce((s, it) => s + it.qty, 0),
    subtotal:
      typeof item.subtotal === 'number' && Number.isFinite(item.subtotal)
        ? Math.max(0, Math.round(item.subtotal))
        : 0,
    deliveryFee:
      typeof item.deliveryFee === 'number' && Number.isFinite(item.deliveryFee)
        ? Math.max(0, Math.round(item.deliveryFee))
        : DEFAULT_SHIPPING_FEES.desk,
    total:
      typeof item.total === 'number' && Number.isFinite(item.total)
        ? Math.max(0, Math.round(item.total))
        : 0,
    notes: typeof item.notes === 'string' ? item.notes.slice(0, 500) : '',
    createdAt:
      typeof item.createdAt === 'string' && item.createdAt
        ? item.createdAt
        : new Date().toISOString(),
    updatedAt:
      typeof item.updatedAt === 'string' && item.updatedAt
        ? item.updatedAt
        : new Date().toISOString(),
  };
}

function readStoredOrders(): StoredOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeStoredOrder)
      .filter((entry): entry is StoredOrder => entry !== null);
  } catch {
    return [];
  }
}

function writeStoredOrders(list: StoredOrder[]) {
  persistStorageValue(ORDERS_KEY, JSON.stringify(list));
  notifyChange();
}

function toProduct(item: StoredProduct): Product {
  const fallback = ALL_PRODUCTS.find((p) => p.id === item.id);
  return {
    id: item.id,
    docId: item.docId,
    name: item.name,
    sub: item.sub,
    price: item.price,
    img: item.img,
    side: item.side,
    back: item.back,
    badge: item.badge,
    category: item.category,
    imgClassName: fallback?.imgClassName,
    isBestSeller: item.isBestSeller,
    isNewArrival: item.isNewArrival,
    stock: item.stock,
    updatedAt: item.updatedAt ? new Date(item.updatedAt) : null,
  };
}

function toOrder(item: StoredOrder): OrderRecord {
  return {
    id: item.id,
    orderRef: item.orderRef,
    customerName: item.customerName,
    wilaya: item.wilaya,
    phone: item.phone,
    deliveryType: item.deliveryType,
    status: item.status,
    items: item.items,
    itemCount: item.itemCount,
    subtotal: item.subtotal,
    deliveryFee: item.deliveryFee,
    total: item.total,
    notes: item.notes || '',
    createdAt: item.createdAt ? new Date(item.createdAt) : null,
    updatedAt: item.updatedAt ? new Date(item.updatedAt) : null,
  };
}

export function isValidImageSource(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:')) {
    return (
      trimmed.length <= MAX_DATA_IMAGE_LENGTH &&
      SAFE_DATA_IMAGE_PATTERN.test(trimmed)
    );
  }
  if (trimmed.length > 2048) return false;
  if (trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getLocalProducts(): Product[] {
  return readStoredProducts().map(toProduct);
}

export function getLocalOrders(): OrderRecord[] {
  return readStoredOrders().map(toOrder);
}

export function getLocalShippingFees(): ShippingFees {
  if (typeof window === 'undefined') return { ...DEFAULT_SHIPPING_FEES };
  try {
    const raw = window.localStorage.getItem(SHIPPING_FEES_KEY);
    if (!raw) return { ...DEFAULT_SHIPPING_FEES };
    const parsed = JSON.parse(raw) as Partial<ShippingFees>;
    return {
      desk:
        typeof parsed.desk === 'number' && Number.isFinite(parsed.desk)
          ? Math.max(0, Math.min(50000, Math.round(parsed.desk)))
          : DEFAULT_SHIPPING_FEES.desk,
      home:
        typeof parsed.home === 'number' && Number.isFinite(parsed.home)
          ? Math.max(0, Math.min(50000, Math.round(parsed.home)))
          : DEFAULT_SHIPPING_FEES.home,
    };
  } catch {
    return { ...DEFAULT_SHIPPING_FEES };
  }
}

export function updateLocalShippingFees(fees: ShippingFees): ShippingFees {
  const clean: ShippingFees = {
    desk: Math.max(0, Math.min(50000, Math.round(Number(fees.desk) || 0))),
    home: Math.max(0, Math.min(50000, Math.round(Number(fees.home) || 0))),
  };
  if (typeof window !== 'undefined') {
    persistStorageValue(SHIPPING_FEES_KEY, JSON.stringify(clean));
    notifyChange();
  }
  return clean;
}

export function subscribeLocalStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function sanitizeProductInput(input: ProductFormInput) {
  const name = input.name.trim().slice(0, 100);
  const sub = input.sub.trim().slice(0, 240);
  const img = input.img.trim();
  const side = (input.side || '').trim();
  const back = (input.back || '').trim();
  const badge = (input.badge || '').trim().slice(0, 40);
  const price = Math.max(0, Math.min(10000000, Math.round(Number(input.price) || 0)));
  const stock = Math.max(0, Math.min(100000, Math.round(Number(input.stock) || 0)));
  const category: CollectionCategory = VALID_CATEGORIES.has(input.category)
    ? input.category
    : 'shirts';

  if (!name) throw new Error('اسم المنتج مطلوب.');
  if (!sub) throw new Error('الوصف القصير مطلوب.');
  if (!isValidImageSource(img)) {
    throw new Error('يرجى إدخال صورة صالحة (PNG / JPG / WebP) أو رابط آمن.');
  }
  if (side && !isValidImageSource(side)) {
    throw new Error('صورة الجانب غير صالحة أو تتجاوز الحد المسموح.');
  }
  if (back && !isValidImageSource(back)) {
    throw new Error('صورة الخلف غير صالحة أو تتجاوز الحد المسموح.');
  }

  return {
    name,
    sub,
    price,
    img,
    side: side || undefined,
    back: back || undefined,
    badge: badge || undefined,
    category,
    stock,
    isBestSeller: Boolean(input.isBestSeller),
    isNewArrival: Boolean(input.isNewArrival),
  };
}

export async function createLocalProduct(input: ProductFormInput): Promise<void> {
  const clean = sanitizeProductInput(input);
  const list = readStoredProducts();
  let numericId = Date.now();
  while (list.some((p) => p.id === numericId)) {
    numericId += 1;
  }
  const newProduct: StoredProduct = {
    id: numericId,
    docId: `prod_${numericId}`,
    ...clean,
    updatedAt: new Date().toISOString(),
  };
  writeStoredProducts([newProduct, ...list]);
}

export async function updateLocalProduct(
  docId: string,
  input: ProductFormInput,
): Promise<void> {
  const clean = sanitizeProductInput(input);
  const list = readStoredProducts();
  const next = list.map((p) =>
    p.docId === docId
      ? {
          ...p,
          ...clean,
          updatedAt: new Date().toISOString(),
        }
      : p,
  );
  writeStoredProducts(next);
}

export async function deleteLocalProduct(docId: string): Promise<void> {
  const list = readStoredProducts();
  writeStoredProducts(list.filter((p) => p.docId !== docId));
}

export async function restoreDefaultLocalProducts(): Promise<number> {
  const existing = readStoredProducts();
  const existingIds = new Set(existing.map((p) => p.id));
  const missing = buildInitialProducts().filter((p) => !existingIds.has(p.id));
  if (missing.length === 0) return 0;
  writeStoredProducts([...existing, ...missing]);
  return missing.length;
}

export interface SubmitLocalOrderInput {
  customerName: string;
  wilaya: string;
  phone: string;
  deliveryType: 'desk' | 'home';
  items: CartItem[];
}

function findMatchingCatalogProduct(
  products: StoredProduct[],
  productId: number | undefined,
  name: string,
): StoredProduct | undefined {
  if (productId) {
    const byId = products.find((p) => p.id === productId);
    if (byId) return byId;
  }
  const normalizedName = name.trim().toLowerCase();
  return products.find((p) => p.name.trim().toLowerCase() === normalizedName);
}

function findMatchingOutfitOrPiecePrice(name: string): number | null {
  const normalized = name.trim().toLowerCase();
  for (const outfit of OUTFITS) {
    if (outfit.name.trim().toLowerCase() === normalized) {
      return outfit.price;
    }
    for (const piece of outfit.pieces) {
      if (piece.name.trim().toLowerCase() === normalized) {
        return piece.price;
      }
    }
  }
  return null;
}

export async function submitLocalCodOrder(
  input: SubmitLocalOrderInput,
): Promise<{ orderId: string; orderRef: string; total: number }> {
  const customerName = input.customerName.trim().slice(0, 100);
  const wilaya = input.wilaya.trim().slice(0, 80);
  const phone = input.phone.trim().slice(0, 20);
  const deliveryType: 'desk' | 'home' = input.deliveryType === 'home' ? 'home' : 'desk';
  const phoneDigits = phone.replace(/\D/g, '');

  if (customerName.length < 2) throw new Error('الاسم الكامل قصير جداً.');
  if (!VALID_WILAYAS.has(wilaya)) throw new Error('يرجى اختيار ولاية صحيحة.');
  if (phoneDigits.length < 8 || !PHONE_PATTERN.test(phone)) {
    throw new Error('رقم الهاتف غير صالح.');
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error('سلة التسوق فارغة.');
  }

  const storedProducts = readStoredProducts();
  const nextProducts = storedProducts.map((p) => ({ ...p }));
  const orderItems: OrderItem[] = [];

  for (const rawItem of input.items.slice(0, 20)) {
    const rawName = (rawItem.name || '').trim().slice(0, 100);
    if (!rawName) continue;
    const qty = Math.max(1, Math.min(50, Math.round(Number(rawItem.qty) || 1)));
    const size = (rawItem.size || 'M').trim().slice(0, 32) || 'M';
    const matchedProduct = findMatchingCatalogProduct(
      nextProducts,
      rawItem.productId,
      rawName,
    );

    if (matchedProduct) {
      if (matchedProduct.stock < qty) {
        throw new Error(
          matchedProduct.stock <= 0
            ? `نفد المخزون للمنتج: ${matchedProduct.name}.`
            : `الكمية المطلوبة من ${matchedProduct.name} غير متوفرة (المتبقي: ${matchedProduct.stock}).`,
        );
      }
      matchedProduct.stock -= qty;
      matchedProduct.updatedAt = new Date().toISOString();

      orderItems.push({
        productId: matchedProduct.id,
        name: matchedProduct.name,
        size,
        qty,
        price: matchedProduct.price,
        img: matchedProduct.img,
      });
      continue;
    }

    const outfitPrice = findMatchingOutfitOrPiecePrice(rawName);
    const safePrice =
      outfitPrice !== null
        ? outfitPrice
        : Math.max(0, Math.min(10000000, Math.round(Number(rawItem.price) || 0)));
    const safeImg = isValidImageSource(rawItem.img || '') ? rawItem.img.trim() : '';

    if (!safeImg) {
      throw new Error(`تعذر التحقق من بيانات المنتج: ${rawName}.`);
    }

    orderItems.push({
      productId: Math.max(1, Math.round(Number(rawItem.productId || rawItem.id) || 1)),
      name: rawName,
      size,
      qty,
      price: safePrice,
      img: safeImg,
    });
  }

  if (orderItems.length === 0) throw new Error('سلة التسوق فارغة.');

  const itemCount = orderItems.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shippingFees = getLocalShippingFees();
  const deliveryFee =
    deliveryType === 'home' ? shippingFees.home : shippingFees.desk;
  const total = subtotal + deliveryFee;

  const stamp = Date.now();
  orderCounter = (orderCounter + 1) % 1000;
  const suffix =
    Math.random().toString(36).slice(2, 6).toUpperCase() +
    String(orderCounter).padStart(2, '0');
  const orderId = `ord_${stamp}_${suffix}`;
  const orderRef = `#NV-${String(stamp).slice(-4)}${suffix.slice(0, 2)}`;
  const nowIso = new Date().toISOString();

  const newOrder: StoredOrder = {
    id: orderId,
    orderRef,
    customerName,
    wilaya,
    phone,
    deliveryType,
    status: 'pending',
    items: orderItems,
    itemCount,
    subtotal,
    deliveryFee,
    total,
    notes: '',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const existingOrders = readStoredOrders();
  writeStoredProducts(nextProducts);
  try {
    writeStoredOrders([newOrder, ...existingOrders]);
  } catch (err) {
    // Roll back stock deduction if saving the order fails
    writeStoredProducts(storedProducts);
    throw err;
  }

  notifyNewOrderToServer(newOrder);

  return { orderId, orderRef, total };
}

function notifyNewOrderToServer(order: StoredOrder): void {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  try {
    void fetch('/api/orders/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify(order),
    }).catch(() => {
      // Ignore network errors when running in offline/static mode
    });
  } catch {
    // Ignore
  }
}

export function syncSellerSnapshotToServer(
  products: Product[],
  orders: OrderRecord[],
): void {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  try {
    const lowStockItems = products
      .filter((p) => (p.stock ?? 0) < 10)
      .sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0))
      .slice(0, 20)
      .map((p) => ({
        name: p.name,
        category: p.category,
        stock: p.stock ?? 0,
      }));

    const lowCount = products.filter((p) => {
      const qty = p.stock ?? 0;
      return qty > 0 && qty < 10;
    }).length;
    const outCount = products.filter((p) => (p.stock ?? 0) <= 0).length;

    const payload = {
      productCount: products.length,
      lowCount,
      outCount,
      lowStockItems,
      orders: orders.slice(0, 200).map((o) => ({
        id: o.id,
        orderRef: o.orderRef,
        customerName: o.customerName,
        wilaya: o.wilaya,
        phone: o.phone,
        deliveryType: o.deliveryType,
        status: o.status,
        items: o.items,
        subtotal: o.subtotal,
        deliveryFee: o.deliveryFee,
        total: o.total,
        createdAt: o.createdAt ? o.createdAt.toISOString() : new Date().toISOString(),
      })),
    };

    void fetch('/api/seller/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify(payload),
    }).catch(() => {
      // Ignore network errors when running in static mode
    });
  } catch {
    // Ignore
  }
}

export async function updateLocalOrder(
  orderId: string,
  status: OrderStatus,
  notes: string,
): Promise<void> {
  if (!VALID_STATUSES.has(status)) {
    throw new Error('حالة الطلب غير صالحة.');
  }

  const list = readStoredOrders();
  const existing = list.find((o) => o.id === orderId);
  if (!existing) {
    throw new Error('الطلب غير موجود.');
  }

  const wasCancelled = existing.status === 'cancelled';
  const willBeCancelled = status === 'cancelled';

  if (wasCancelled !== willBeCancelled) {
    const products = readStoredProducts();
    const nextProducts = products.map((p) => ({ ...p }));
    const nowIso = new Date().toISOString();

    for (const item of existing.items) {
      const target = findMatchingCatalogProduct(nextProducts, item.productId, item.name);
      if (!target) continue;
      if (willBeCancelled) {
        target.stock = Math.min(100000, target.stock + item.qty);
      } else {
        if (target.stock < item.qty) {
          throw new Error(
            `لا يوجد مخزون كافٍ لإعادة تفعيل الطلب للمنتج ${target.name}.`,
          );
        }
        target.stock -= item.qty;
      }
      target.updatedAt = nowIso;
    }

    writeStoredProducts(nextProducts);
  }

  const next = list.map((order) =>
    order.id === orderId
      ? {
          ...order,
          status,
          notes: notes.trim().slice(0, 500),
          updatedAt: new Date().toISOString(),
        }
      : order,
  );
  writeStoredOrders(next);
}

export async function deleteLocalOrder(orderId: string): Promise<void> {
  const list = readStoredOrders();
  writeStoredOrders(list.filter((order) => order.id !== orderId));
}
