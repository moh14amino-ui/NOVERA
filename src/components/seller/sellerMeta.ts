import type { CollectionCategory, OrderStatus } from '../../types';

export const CATEGORY_LABELS: Record<CollectionCategory, string> = {
  jackets: 'الجاكيتات',
  hoodies: 'الهوديز والكنزات',
  shirts: 'القمصان والتيشيرتات',
  bottoms: 'البناطيل',
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; dotClass: string; textClass: string; borderClass: string }
> = {
  pending: {
    label: 'قيد المراجعة',
    dotClass: 'bg-[#D97706]',
    textClass: 'text-[#B45309]',
    borderClass: 'border-[#D97706]/30 bg-[#FEF3C7]',
  },
  confirmed: {
    label: 'مؤكد',
    dotClass: 'bg-[#16A34A]',
    textClass: 'text-[#15803D]',
    borderClass: 'border-[#16A34A]/30 bg-[#DCFCE7]',
  },
  shipping: {
    label: 'قيد التوصيل',
    dotClass: 'bg-[#4B677B]',
    textClass: 'text-[#334E68]',
    borderClass: 'border-[#4B677B]/30 bg-[#E0ECF4]',
  },
  delivered: {
    label: 'تم التسليم',
    dotClass: 'bg-[#16A34A]',
    textClass: 'text-[#15803D]',
    borderClass: 'border-[#16A34A]/30 bg-[#DCFCE7]',
  },
  cancelled: {
    label: 'ملغى',
    dotClass: 'bg-[#DC2626]',
    textClass: 'text-[#B91C1C]',
    borderClass: 'border-[#DC2626]/30 bg-[#FEE2E2]',
  },
};

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'pending',
  'confirmed',
  'shipping',
  'delivered',
  'cancelled',
];

export const LOW_STOCK_THRESHOLD = 9;

export function formatOrderDate(date: Date | null): string {
  if (!date) return 'الآن';
  try {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const mins = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${mins}`;
  } catch {
    return date.toLocaleDateString();
  }
}
