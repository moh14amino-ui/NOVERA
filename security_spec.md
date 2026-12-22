# NOVERA Seller & Storefront Security Specification

## 1. Data Invariants
1. **Product Catalog (`/products/{productId}`)**: Publicly readable by shoppers (`get`, `list`). Creation, modification, and deletion are strictly limited to verified sellers (`isSeller()`). Every product document enforces valid category enum, bounded numeric `price` and `stock`, valid URL/asset `img`, server `request.time` timestamps, and `updatedBy == request.auth.uid`.
2. **Customer Orders (`/orders/{orderId}`)**: Contains PII (`customerName`, `phone`, `wilaya`). Anyone may `create` a new COD order **only** with `status == 'pending'`, strictly allowed keys, bounded `items` (1–20), matching `total == subtotal + deliveryFee`, valid `deliveryFee` (`400` for `desk`, `600` for `home`), and server timestamps. Only verified sellers (`isSeller()`) can `get`, `list`, `update`, or `delete` orders.
3. **Immutable Order Core**: Even when a seller updates an order, `orderRef`, `customerName`, `wilaya`, `phone`, `deliveryType`, `items`, `itemCount`, `subtotal`, `deliveryFee`, `total`, and `createdAt` remain immutable. Only `status`, `notes`, and `updatedAt` may change.
4. **Admin Roster (`/admins/{userId}`)**: Bootstrapped owner email (`moh14amino@gmail.com`) must satisfy `request.auth.token.email_verified == true`. Non-sellers cannot list or modify admin records.
5. **Default Deny**: Catch-all `match /{document=**} { allow read, write: if false; }` is placed at the root of `match /databases/{database}/documents`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Product Creation**: `POST /products/p99` without auth.
2. **Spoofed Admin Email (`email_verified: false`)**: `PATCH /orders/o1` with token email `moh14amino@gmail.com` and `email_verified: false`.
3. **Shadow Field Injection on Product**: `POST /products/p1` by seller including ghost field `isFeaturedHack: true`.
4. **Negative Stock Poisoning**: `PATCH /products/p1` by seller setting `stock: -5`.
5. **Invalid Product Image Scheme**: `POST /products/p2` with `img: "javascript:alert(1)"`.
6. **Public Order PII Scraping (`list`)**: `GET /orders` unauthenticated or by non-seller.
7. **Public Order PII Read (`get`)**: `GET /orders/o1` by authenticated non-seller customer.
8. **Order Status Spoofing on Create**: `POST /orders/o99` with `status: "delivered"` instead of `"pending"`.
9. **Order Total Tampering on Create**: `POST /orders/o100` with `subtotal: 17500, deliveryFee: 400, total: 100`.
10. **Unbounded Order Items Array**: `POST /orders/o101` with 50 items (> 20 max).
11. **Order ID Poisoning**: `POST /orders/bad$id%20with%20spaces` or > 128 chars.
12. **Client-Forged Timestamp**: `POST /orders/o102` with `createdAt` not equal to `request.time`.
