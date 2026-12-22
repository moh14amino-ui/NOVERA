import { ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import type { RoutePath } from '../types';
import { BrandWordmark, CartBagIcon } from './BrandElements';

interface SubpageHeaderProps {
  onBack: () => void;
  onNavigate: (route: RoutePath) => void;
  onOpenCart?: () => void;
  isCartPage?: boolean;
}

export function SubpageHeader({
  onBack,
  onNavigate,
  onOpenCart,
  isCartPage = false,
}: SubpageHeaderProps) {
  const { totalQty } = useCart();

  return (
    <header className="sticky top-0 z-30 bg-dark-surface/85 backdrop-blur-md border-b border-dark-outline-variant px-page-margin md:px-6 lg:px-8 py-gutter-md flex items-center justify-between">
      <button
        type="button"
        onClick={onBack}
        aria-label="العودة للرئيسية"
        className="inline-flex items-center justify-center w-10 h-10 rounded-full text-dark-on-surface hover:opacity-75 transition-opacity cursor-pointer"
      >
        <ArrowRight className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={() => onNavigate('/')}
        aria-label="NOVERA"
        className="cursor-pointer focus-visible:outline-none"
      >
        <BrandWordmark
          letterSpacing="0.24em"
          className="text-title-md font-bold uppercase text-dark-on-surface select-none"
        />
      </button>

      {isCartPage ? (
        <div
          className="relative inline-flex items-center justify-center w-10 h-10 rounded-full text-dark-on-surface"
          aria-label="عدد القطع في السلة"
        >
          <CartBagIcon />
          {totalQty > 0 && (
            <span
              role="status"
              className="absolute -top-0.5 -left-0.5 inline-flex items-center justify-center min-w-4 h-4 px-gutter-xs rounded-full bg-dark-primary text-dark-on-primary font-mono text-[10px] font-bold tabular-nums"
            >
              {totalQty}
            </span>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={onOpenCart}
          aria-label="فتح حقيبة التسوق"
          className="relative inline-flex items-center justify-center w-10 h-10 rounded-full text-dark-on-surface hover:opacity-75 transition-opacity cursor-pointer"
        >
          <CartBagIcon />
          {totalQty > 0 && (
            <span
              role="status"
              className="absolute -top-0.5 -left-0.5 inline-flex items-center justify-center min-w-4 h-4 px-gutter-xs rounded-full bg-dark-primary text-dark-on-primary font-mono text-[10px] font-bold tabular-nums"
            >
              {totalQty}
            </span>
          )}
        </button>
      )}
    </header>
  );
}
