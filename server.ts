import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const TELEGRAM_BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const TELEGRAM_CHAT_ID = (process.env.TELEGRAM_CHAT_ID || '').trim();
const TELEGRAM_API_BASE = 'https://api.telegram.org';

interface OrderItemSummary {
  name: string;
  size: string;
  qty: number;
  price: number;
}

interface OrderSummaryRecord {
  id: string;
  orderRef: string;
  customerName: string;
  wilaya: string;
  phone: string;
  deliveryType: 'desk' | 'home';
  status: 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled';
  items: OrderItemSummary[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
}

interface LowStockItem {
  name: string;
  category: string;
  stock: number;
}

interface ServerSnapshotState {
  orders: OrderSummaryRecord[];
  productCount: number;
  lowCount: number;
  outCount: number;
  lowStockItems: LowStockItem[];
  lastUpdatedAt: string | null;
}

const state: ServerSnapshotState = {
  orders: [],
  productCount: 14,
  lowCount: 0,
  outCount: 0,
  lowStockItems: [],
  lastUpdatedAt: null,
};

const STATUS_AR: Record<OrderSummaryRecord['status'], string> = {
  pending: 'قيد المراجعة',
  confirmed: 'مؤكد',
  shipping: 'قيد التوصيل',
  delivered: 'تم التسليم',
  cancelled: 'ملغى',
};

const rateHits = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(req: Request, maxPerMinute = 40): boolean {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = rateHits.get(ip);
  if (!entry || now > entry.resetAt) {
    rateHits.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= maxPerMinute) {
    return false;
  }
  entry.count += 1;
  return true;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function cleanString(value: unknown, maxLen: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLen) : '';
}

function cleanInt(value: unknown, min = 0, max = 10_000_000): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeOrderPayload(raw: unknown): OrderSummaryRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = cleanString(r.id, 128);
  const customerName = cleanString(r.customerName, 100);
  if (!id || !customerName) return null;

  const validStatuses = new Set([
    'pending',
    'confirmed',
    'shipping',
    'delivered',
    'cancelled',
  ]);
  const status = validStatuses.has(String(r.status))
    ? (String(r.status) as OrderSummaryRecord['status'])
    : 'pending';

  const rawItems = Array.isArray(r.items) ? r.items.slice(0, 20) : [];
  const items: OrderItemSummary[] = [];
  for (const it of rawItems) {
    if (!it || typeof it !== 'object') continue;
    const item = it as Record<string, unknown>;
    const name = cleanString(item.name, 100);
    if (!name) continue;
    items.push({
      name,
      size: cleanString(item.size, 32) || 'M',
      qty: cleanInt(item.qty, 1, 50),
      price: cleanInt(item.price, 0, 10_000_000),
    });
  }

  return {
    id,
    orderRef: cleanString(r.orderRef, 24) || `#NV-${id.slice(-4)}`,
    customerName,
    wilaya: cleanString(r.wilaya, 80),
    phone: cleanString(r.phone, 20),
    deliveryType: r.deliveryType === 'home' ? 'home' : 'desk',
    status,
    items,
    subtotal: cleanInt(r.subtotal, 0, 100_000_000),
    deliveryFee: cleanInt(r.deliveryFee, 0, 100_000),
    total: cleanInt(r.total, 0, 100_000_000),
    createdAt: cleanString(r.createdAt, 64) || new Date().toISOString(),
  };
}

function formatDA(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} DA`;
}

function buildOrderAlertHtml(order: OrderSummaryRecord): string {
  const deliveryLabel = order.deliveryType === 'home' ? 'المنزل' : 'المكتب';
  const itemsLines =
    order.items.length > 0
      ? order.items
          .map(
            (it) =>
              `• ${escapeHtml(it.name)} (${escapeHtml(it.size)}) × ${it.qty} — <code>${formatDA(it.price * it.qty)}</code>`,
          )
          .join('\n')
      : '• لا توجد تفاصيل';

  return [
    `🔔 <b>طلب جديد في NOVERA</b>  <code>${escapeHtml(order.orderRef)}</code>`,
    '',
    `👤 <b>العميل:</b> ${escapeHtml(order.customerName)}`,
    `📞 <b>الهاتف:</b> <code>${escapeHtml(order.phone)}</code>`,
    `📍 <b>الولاية:</b> ${escapeHtml(order.wilaya)} (${deliveryLabel})`,
    '',
    `🛍️ <b>المنتجات:</b>`,
    itemsLines,
    '',
    `🚚 <b>التوصيل:</b> <code>${formatDA(order.deliveryFee)}</code>`,
    `💰 <b>الإجمالي:</b> <b>${formatDA(order.total)}</b>`,
  ].join('\n');
}

function buildDashboardSummaryHtml(): string {
  const totalOrders = state.orders.length;
  const pendingCount = state.orders.filter((o) => o.status === 'pending').length;
  const activeCount = state.orders.filter(
    (o) => o.status === 'confirmed' || o.status === 'shipping',
  ).length;
  const deliveredOrders = state.orders.filter((o) => o.status === 'delivered');
  const revenue = deliveredOrders.reduce((sum, o) => sum + o.total, 0);
  const avgOrder =
    deliveredOrders.length > 0 ? Math.round(revenue / deliveredOrders.length) : 0;

  return [
    '📊 <b>ملخص لوحة البائع — NOVERA</b>',
    '',
    `📦 <b>المنتجات:</b> ${state.productCount} (${state.lowCount} منخفض · ${state.outCount} نافذ)`,
    `🧾 <b>إجمالي الطلبات:</b> ${totalOrders}`,
    `⏳ <b>قيد المراجعة:</b> ${pendingCount}`,
    `🚚 <b>مؤكدة / قيد التوصيل:</b> ${activeCount}`,
    `✅ <b>تم التسليم:</b> ${deliveredOrders.length}`,
    '',
    `💰 <b>الإيرادات (المسلمة):</b> <b>${formatDA(revenue)}</b>`,
    `📈 <b>متوسط الطلب:</b> <code>${formatDA(avgOrder)}</code>`,
  ].join('\n');
}

function buildRecentOrdersHtml(): string {
  if (state.orders.length === 0) {
    return '📦 <b>أحدث الطلبات</b>\n\nلا توجد طلبات مسجلة حالياً.';
  }
  const latest = state.orders.slice(0, 5);
  const lines = latest.map(
    (o, i) =>
      `${i + 1}. <code>${escapeHtml(o.orderRef)}</code> — <b>${escapeHtml(o.customerName)}</b>\n` +
      `   📍 ${escapeHtml(o.wilaya)} · 📞 <code>${escapeHtml(o.phone)}</code>\n` +
      `   💰 ${formatDA(o.total)} · الحالة: <b>${STATUS_AR[o.status]}</b>`,
  );
  return `📦 <b>أحدث ${latest.length} طلبات</b>\n\n${lines.join('\n\n')}`;
}

function buildLowStockHtml(): string {
  if (state.lowStockItems.length === 0) {
    return '✅ <b>المخزون</b>\n\nجميع المنتجات متوفرة بمخزون كافٍ.';
  }
  const lines = state.lowStockItems.slice(0, 10).map((p) => {
    const icon = p.stock <= 0 ? '🔴' : '🟡';
    return `${icon} <b>${escapeHtml(p.name)}</b> — المتبقي: <code>${p.stock}</code>`;
  });
  return `⚠️ <b>تنبيه نقص المخزون</b>\n\n${lines.join('\n')}`;
}

function buildHelpHtml(): string {
  return [
    '👋 <b>بوت إشعارات وملخصات NOVERA</b>',
    '',
    'الأوامر المتاحة:',
    '• /summary — ملخص لوحة البائع',
    '• /orders — أحدث 5 طلبات',
    '• /low — المنتجات قريبة النفاد',
    '• /help — عرض هذه القائمة',
    '',
    '🔔 تصل إشعارات الطلبات الجديدة تلقائياً وفورياً هنا.',
  ].join('\n');
}

const REPLY_KEYBOARD = {
  keyboard: [[{ text: '📊 الملخص' }, { text: '📦 الطلبات' }, { text: '⚠️ المخزون' }]],
  resize_keyboard: true,
  is_persistent: true,
};

async function telegramRequest(
  method: string,
  payload: Record<string, unknown>,
): Promise<unknown> {
  if (!TELEGRAM_BOT_TOKEN) return null;
  const response = await fetch(`${TELEGRAM_API_BASE}/bot${TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Telegram ${method} failed (${response.status}): ${body}`);
  }
  return response.json();
}

async function sendTelegramHtml(
  text: string,
  chatId: string = TELEGRAM_CHAT_ID,
  withKeyboard = true,
): Promise<boolean> {
  if (!TELEGRAM_BOT_TOKEN || !chatId) return false;
  try {
    await telegramRequest('sendMessage', {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      ...(withKeyboard ? { reply_markup: REPLY_KEYBOARD } : {}),
    });
    return true;
  } catch (err) {
    console.error('[Telegram]', err instanceof Error ? err.message : err);
    return false;
  }
}

async function handleTelegramMessage(message: Record<string, unknown>): Promise<void> {
  const chat = message.chat as Record<string, unknown> | undefined;
  const chatId = chat?.id !== undefined ? String(chat.id) : '';
  const text = typeof message.text === 'string' ? message.text.trim() : '';
  if (!chatId || !text) return;

  // Only answer the configured seller chat ID to protect customer PII and revenue data
  if (!TELEGRAM_CHAT_ID || chatId !== TELEGRAM_CHAT_ID) {
    return;
  }

  const normalized = text.split('@')[0].trim().toLowerCase();

  if (normalized === '/start' || normalized === '/help' || normalized === 'مساعدة') {
    await sendTelegramHtml(buildHelpHtml(), chatId);
    return;
  }

  if (
    normalized === '/summary' ||
    normalized === '/ملخص' ||
    text === '📊 الملخص' ||
    normalized === 'ملخص'
  ) {
    await sendTelegramHtml(buildDashboardSummaryHtml(), chatId);
    return;
  }

  if (
    normalized === '/orders' ||
    normalized === '/الطلبات' ||
    text === '📦 الطلبات' ||
    normalized === 'الطلبات'
  ) {
    await sendTelegramHtml(buildRecentOrdersHtml(), chatId);
    return;
  }

  if (
    normalized === '/low' ||
    normalized === '/نقص' ||
    text === '⚠️ المخزون' ||
    normalized === 'المخزون'
  ) {
    await sendTelegramHtml(buildLowStockHtml(), chatId);
    return;
  }

  await sendTelegramHtml(buildHelpHtml(), chatId);
}

let pollingActive = false;

async function startTelegramPolling(): Promise<void> {
  if (!TELEGRAM_BOT_TOKEN || pollingActive) return;
  pollingActive = true;

  try {
    await telegramRequest('setMyCommands', {
      commands: [
        { command: 'summary', description: 'ملخص لوحة البائع' },
        { command: 'orders', description: 'أحدث 5 طلبات' },
        { command: 'low', description: 'تنبيه نقص المخزون' },
        { command: 'help', description: 'عرض الأوامر' },
      ],
    });
  } catch (err) {
    console.warn('[Telegram] setMyCommands skipped:', err instanceof Error ? err.message : err);
  }

  let offset = 0;

  while (pollingActive) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30_000);
      const res = await fetch(`${TELEGRAM_API_BASE}/bot${TELEGRAM_BOT_TOKEN}/getUpdates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offset,
          timeout: 20,
          allowed_updates: ['message'],
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.status === 409) {
        // Another instance or webhook is active; pause briefly before retrying
        await new Promise((r) => setTimeout(r, 8000));
        continue;
      }

      if (!res.ok) {
        await new Promise((r) => setTimeout(r, 4000));
        continue;
      }

      const data = (await res.json()) as {
        ok?: boolean;
        result?: Array<{ update_id: number; message?: Record<string, unknown> }>;
      };

      if (data.ok && Array.isArray(data.result)) {
        for (const update of data.result) {
          offset = Math.max(offset, update.update_id + 1);
          if (update.message) {
            await handleTelegramMessage(update.message);
          }
        }
      }
    } catch {
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '128kb' }));

  // Instant notification when a new customer order is placed
  app.post('/api/orders/notify', async (req: Request, res: Response) => {
    if (!checkRateLimit(req, 30)) {
      res.status(429).json({ ok: false, error: 'Too many requests' });
      return;
    }

    const order = sanitizeOrderPayload(req.body);
    if (!order) {
      res.status(400).json({ ok: false, error: 'Invalid order payload' });
      return;
    }

    const existingIdx = state.orders.findIndex((o) => o.id === order.id);
    if (existingIdx >= 0) {
      state.orders[existingIdx] = order;
    } else {
      state.orders = [order, ...state.orders].slice(0, 200);
    }
    state.lastUpdatedAt = new Date().toISOString();

    const sent = await sendTelegramHtml(buildOrderAlertHtml(order));
    res.json({ ok: true, notified: sent });
  });

  // Sync Seller Dashboard snapshot for accurate /summary, /orders, /low replies
  app.post('/api/seller/sync', (req: Request, res: Response) => {
    if (!checkRateLimit(req, 60)) {
      res.status(429).json({ ok: false, error: 'Too many requests' });
      return;
    }

    const body = req.body as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ ok: false });
      return;
    }

    if (Array.isArray(body.orders)) {
      const cleanedOrders = body.orders
        .slice(0, 200)
        .map(sanitizeOrderPayload)
        .filter((o): o is OrderSummaryRecord => o !== null);
      state.orders = cleanedOrders;
    }

    if (body.productCount !== undefined) {
      state.productCount = cleanInt(body.productCount, 0, 10_000);
    }
    if (body.lowCount !== undefined) {
      state.lowCount = cleanInt(body.lowCount, 0, 10_000);
    }
    if (body.outCount !== undefined) {
      state.outCount = cleanInt(body.outCount, 0, 10_000);
    }

    if (Array.isArray(body.lowStockItems)) {
      const items: LowStockItem[] = [];
      for (const raw of body.lowStockItems.slice(0, 25)) {
        if (!raw || typeof raw !== 'object') continue;
        const item = raw as Record<string, unknown>;
        const name = cleanString(item.name, 100);
        if (!name) continue;
        items.push({
          name,
          category: cleanString(item.category, 40),
          stock: cleanInt(item.stock, 0, 100_000),
        });
      }
      state.lowStockItems = items;
    }

    state.lastUpdatedAt = new Date().toISOString();
    res.json({ ok: true });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'mpa',
    });
    app.use((req, _res, next) => {
      const urlPath = (req.url || '').split('?')[0];
      if (urlPath === '/seller' || urlPath === '/seller/') {
        req.url = '/seller.html';
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(['/seller', '/seller/', '/seller.html'], (_req, res) => {
      const sellerFolderHtml = path.resolve(distDir, 'seller', 'index.html');
      const sellerRootHtml = path.resolve(distDir, 'seller.html');
      res.sendFile(fs.existsSync(sellerFolderHtml) ? sellerFolderHtml : sellerRootHtml);
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NOVERA server listening on http://0.0.0.0:${PORT}`);
    if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
      void startTelegramPolling();
    } else {
      console.warn(
        '[Telegram] TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured; bot disabled.',
      );
    }
  });
}

void createApp();
