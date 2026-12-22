import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import {
  createLocalProduct,
  getLocalOrders,
  getLocalProducts,
  getLocalShippingFees,
  isValidImageSource,
  submitLocalCodOrder,
  updateLocalOrder,
  updateLocalShippingFees,
} from './localStoreService.ts';

class MemoryStorage implements Storage {
  private store = new Map<string, string>();
  failSetKeys = new Set<string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? (this.store.get(key) ?? null) : null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    if (this.failSetKeys.has(key)) {
      throw new Error('QuotaExceededError');
    }
    this.store.set(key, value);
  }
}

const mockStorage = new MemoryStorage();

Object.defineProperty(globalThis, 'window', {
  value: {
    localStorage: mockStorage,
    addEventListener: () => {},
  },
  configurable: true,
});

beforeEach(() => {
  mockStorage.clear();
  mockStorage.failSetKeys.clear();
});

test('isValidImageSource blocks XSS SVG data URIs, javascript URIs, and traversal paths', () => {
  assert.equal(
    isValidImageSource('data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+'),
    false,
  );
  assert.equal(isValidImageSource('data:image/svg+xml,<svg></svg>'), false);
  assert.equal(isValidImageSource('javascript:alert(1)'), false);
  assert.equal(isValidImageSource('/assets/../etc/passwd'), false);
  assert.equal(isValidImageSource('ftp://example.com/photo.jpg'), false);
  assert.equal(isValidImageSource(''), false);

  assert.equal(isValidImageSource('/assets/images/jacket.jpg'), true);
  assert.equal(isValidImageSource('https://cdn.example.com/item.webp'), true);
  assert.equal(isValidImageSource('data:image/webp;base64,UklGRh4AAABXRUJQ'), true);
});

test('corrupted localStorage entries are normalized safely without crashing', () => {
  mockStorage.setItem(
    'novera_local_products_v1',
    JSON.stringify([
      null,
      { id: -5, name: 'Bad ID' },
      {
        id: 1,
        name: '  Trench Coat  ',
        sub: 'Classic',
        price: 12000,
        img: 'data:image/svg+xml;base64,PHN2Zz4=',
        category: 'unknown-category',
        stock: -10,
      },
    ]),
  );

  const products = getLocalProducts();
  assert.equal(products.length, 1);
  assert.equal(products[0]?.name, 'Trench Coat');
  assert.equal(products[0]?.category, 'shirts');
  assert.equal(products[0]?.stock, 0);
  // Unsafe SVG image fell back to default catalog product #1 image
  assert.ok(products[0]?.img.startsWith('/assets/'));

  mockStorage.setItem('novera_local_orders_v1', '{invalid json');
  assert.deepEqual(getLocalOrders(), []);
});

test('submitLocalCodOrder validates customer inputs, rejects tampered prices, and deducts stock', async () => {
  const initialProducts = getLocalProducts();
  const target = initialProducts.find((p) => p.id === 1);
  assert.ok(target);
  const startingStock = target.stock ?? 0;
  assert.ok(startingStock >= 2);

  await assert.rejects(
    () =>
      submitLocalCodOrder({
        customerName: 'Ali',
        wilaya: '99 - Fake Wilaya',
        phone: '0555123456',
        deliveryType: 'desk',
        items: [
          {
            id: 101,
            productId: target.id,
            name: target.name,
            sub: target.sub,
            size: 'M',
            price: 1,
            qty: 1,
            img: target.img,
          },
        ],
      }),
    /ولاية/,
  );

  await assert.rejects(
    () =>
      submitLocalCodOrder({
        customerName: 'Ali Ben',
        wilaya: '16 - Alger',
        phone: '--------',
        deliveryType: 'desk',
        items: [
          {
            id: 101,
            productId: target.id,
            name: target.name,
            sub: target.sub,
            size: 'M',
            price: 1,
            qty: 1,
            img: target.img,
          },
        ],
      }),
    /الهاتف/,
  );

  const saved = await submitLocalCodOrder({
    customerName: 'Ali Benali',
    wilaya: '16 - Alger',
    phone: '0555 12 34 56',
    deliveryType: 'home',
    items: [
      {
        id: 101,
        productId: target.id,
        name: target.name,
        sub: target.sub,
        size: 'L',
        price: 1, // Attempt client-side price tampering
        qty: 2,
        img: target.img,
      },
    ],
  });

  const expectedTotal = target.price * 2 + getLocalShippingFees().home;
  assert.equal(saved.total, expectedTotal);

  const updatedProduct = getLocalProducts().find((p) => p.id === target.id);
  assert.equal(updatedProduct?.stock, startingStock - 2);

  // Cancel restores stock; un-cancelling re-deducts stock
  await updateLocalOrder(saved.orderId, 'cancelled', 'Customer cancelled');
  const restoredProduct = getLocalProducts().find((p) => p.id === target.id);
  assert.equal(restoredProduct?.stock, startingStock);

  await updateLocalOrder(saved.orderId, 'confirmed', 'Re-confirmed');
  const redeductedProduct = getLocalProducts().find((p) => p.id === target.id);
  assert.equal(redeductedProduct?.stock, startingStock - 2);
});

test('submitLocalCodOrder prevents overselling across multiple sizes of the same product', async () => {
  await createLocalProduct({
    name: 'Limited Capsule Jacket',
    sub: 'Only 3 units',
    price: 9500,
    img: 'https://cdn.example.com/capsule.webp',
    category: 'jackets',
    stock: 3,
    isBestSeller: false,
    isNewArrival: true,
  });

  const created = getLocalProducts().find((p) => p.name === 'Limited Capsule Jacket');
  assert.ok(created);

  await assert.rejects(
    () =>
      submitLocalCodOrder({
        customerName: 'Karim Mansouri',
        wilaya: '31 - Oran',
        phone: '0661223344',
        deliveryType: 'desk',
        items: [
          {
            id: 201,
            productId: created.id,
            name: created.name,
            sub: created.sub,
            size: 'M',
            price: 9500,
            qty: 2,
            img: created.img,
          },
          {
            id: 202,
            productId: created.id,
            name: created.name,
            sub: created.sub,
            size: 'L',
            price: 9500,
            qty: 2,
            img: created.img,
          },
        ],
      }),
    /غير متوفرة|نفد المخزون/,
  );

  const unchanged = getLocalProducts().find((p) => p.id === created.id);
  assert.equal(unchanged?.stock, 3);
});

test('submitLocalCodOrder rolls back stock deduction if saving order fails', async () => {
  const initialProducts = getLocalProducts();
  const target = initialProducts.find((p) => p.id === 2);
  assert.ok(target);
  const startingStock = target.stock ?? 0;

  mockStorage.failSetKeys.add('novera_local_orders_v1');

  await assert.rejects(
    () =>
      submitLocalCodOrder({
        customerName: 'Yasmine Khelifi',
        wilaya: '25 - Constantine',
        phone: '0770112233',
        deliveryType: 'desk',
        items: [
          {
            id: 301,
            productId: target.id,
            name: target.name,
            sub: target.sub,
            size: 'M',
            price: target.price,
            qty: 1,
            img: target.img,
          },
        ],
      }),
    /مساحة التخزين/,
  );

  const afterRollback = getLocalProducts().find((p) => p.id === target.id);
  assert.equal(afterRollback?.stock, startingStock);
});

test('updateLocalShippingFees clamps values and applies to subsequent orders', async () => {
  const updated = updateLocalShippingFees({ desk: 550, home: 90000 });
  assert.equal(updated.desk, 550);
  assert.equal(updated.home, 50000);

  const target = getLocalProducts().find((p) => p.id === 1);
  assert.ok(target);
  const order = await submitLocalCodOrder({
    customerName: 'Sami Hadj',
    wilaya: '09 - Blida',
    phone: '0550112233',
    deliveryType: 'desk',
    items: [
      {
        id: 401,
        productId: target.id,
        name: target.name,
        sub: target.sub,
        size: 'M',
        price: target.price,
        qty: 1,
        img: target.img,
      },
    ],
  });

  assert.equal(order.total, target.price + 550);
});
