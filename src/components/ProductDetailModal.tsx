import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '../context/CartContext';
import { SIZE_OPTIONS, formatDA } from '../data/catalog';
import type { Product, SizeOption } from '../types';
import { SafeImage } from './BrandElements';
import { prefetchProductImages } from '../utils/imagePrefetch';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductDetailModal({ product, onClose }: ProductDetailModalProps) {
  const { addItem } = useCart();
  const [selectedSize, setSelectedSize] = useState<SizeOption>('M');
  const [activeSlide, setActiveSlide] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef({ active: false, startX: 0, startScroll: 0 });
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!product) return;
    setSelectedSize('M');
    setActiveSlide(0);
    setAddedFeedback(false);
    prefetchProductImages(product);
    if (trackRef.current) {
      trackRef.current.scrollLeft = 0;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [product, onClose]);

  if (!product) return null;

  const isOutOfStock = typeof product.stock === 'number' && product.stock <= 0;

  const slides = [
    {
      label: '',
      src: product.img,
      alt: `${product.name} - أمام`,
      imgClass: 'w-full h-full object-cover object-center',
    },
    {
      label: 'جانب',
      src: product.side || product.img,
      alt: `${product.name} - جانب`,
      imgClass: product.side
        ? 'w-full h-full object-cover object-center'
        : 'w-full h-full object-cover object-[72%_48%] scale-125',
    },
    {
      label: 'خلف',
      src: product.back || product.img,
      alt: `${product.name} - خلف`,
      imgClass: product.back
        ? 'w-full h-full object-cover object-center'
        : 'w-full h-full object-cover object-[28%_40%] scale-125',
    },
  ];

  const goToSlide = (idx: number) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, idx));
    setActiveSlide(clamped);
    if (trackRef.current) {
      const w = trackRef.current.clientWidth || 1;
      trackRef.current.scrollTo({ left: clamped * w, behavior: 'smooth' });
    }
  };

  const handleScroll = () => {
    if (!trackRef.current) return;
    const w = trackRef.current.clientWidth || 1;
    const idx = Math.round(trackRef.current.scrollLeft / w);
    setActiveSlide(Math.max(0, Math.min(slides.length - 1, idx)));
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!trackRef.current) return;
    dragState.current = {
      active: true,
      startX: e.pageX,
      startScroll: trackRef.current.scrollLeft,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragState.current.active || !trackRef.current) return;
    trackRef.current.scrollLeft = dragState.current.startScroll - (e.pageX - dragState.current.startX);
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    const delta = e.pageX - dragState.current.startX;
    dragState.current.active = false;
    if (Math.abs(delta) > 35) {
      goToSlide(delta < 0 ? activeSlide + 1 : activeSlide - 1);
    } else {
      goToSlide(activeSlide);
    }
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addItem({
      productId: product.id,
      name: product.name,
      sub: product.sub,
      size: selectedSize,
      price: product.price,
      img: product.img,
    });
    setAddedFeedback(true);
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setAddedFeedback(false);
      closeTimerRef.current = null;
      onClose();
    }, 680);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-dark-surface/80 backdrop-blur-sm flex items-end md:items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md md:max-w-3xl rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-xl md:p-8 flex flex-col md:grid md:grid-cols-2 md:gap-8 gap-gutter-md shadow-2xl animate-enter">
        <div className="flex md:hidden items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <h2 dir="ltr" className="text-title-md text-dark-on-surface text-right truncate">
              {product.name}
            </h2>
            <p className="text-body-sm text-dark-on-surface-variant">{product.sub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق التفاصيل"
            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-dark-on-surface hover:bg-dark-surface-container-low shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <div className="relative">
            <div
              ref={trackRef}
              dir="ltr"
              onScroll={handleScroll}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar rounded bg-dark-surface-container-low aspect-[3/4] max-h-64 md:max-h-[420px] w-full select-none cursor-grab active:cursor-grabbing"
            >
              {slides.map((slide, idx) => (
                <div
                  key={`${product.id}-${idx}-${slide.src}`}
                  className="w-full h-full shrink-0 snap-center relative overflow-hidden"
                >
                  <SafeImage
                    src={slide.src}
                    alt={slide.alt}
                    loading="eager"
                    draggable={false}
                    className={`${slide.imgClass} pointer-events-none select-none`}
                  />
                  {slide.label && (
                    <span className="absolute bottom-gutter-xs right-gutter-xs rounded-full bg-dark-surface/80 border border-dark-outline-variant px-gutter-sm py-0.5 text-label-sm text-dark-on-surface">
                      {slide.label}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => goToSlide(activeSlide - 1)}
              aria-label="الصورة السابقة"
              className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-dark-surface/75 border border-dark-outline-variant text-dark-on-surface inline-flex items-center justify-center hover:bg-dark-surface transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => goToSlide(activeSlide + 1)}
              aria-label="الصورة التالية"
              className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-dark-surface/75 border border-dark-outline-variant text-dark-on-surface inline-flex items-center justify-center hover:bg-dark-surface transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div dir="ltr" className="flex items-center justify-center gap-1.5 pt-1">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goToSlide(idx)}
                aria-label={`صورة ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  activeSlide === idx ? 'w-5 bg-dark-primary' : 'w-1.5 bg-dark-outline-variant'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-gutter-md">
          <div className="hidden md:flex items-start justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <h2 dir="ltr" className="text-headline-lg-mobile text-dark-on-surface text-right">
                {product.name}
              </h2>
              <p className="text-body-md text-dark-on-surface-variant">{product.sub}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق التفاصيل"
              className="w-9 h-9 rounded-full inline-flex items-center justify-center text-dark-on-surface hover:bg-dark-surface-container-low shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between md:flex-col md:items-start md:gap-gutter-md">
              <span dir="ltr" className="font-mono text-title-md md:text-[22px] tabular-nums text-dark-on-surface">
                {formatDA(product.price)}
              </span>
              <div className="flex items-center gap-gutter-xs" dir="ltr">
                {SIZE_OPTIONS.map((sz) => {
                  const active = sz === selectedSize;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`rounded-full px-gutter-sm md:px-4 py-1 md:py-1.5 font-mono text-label-sm transition-colors cursor-pointer ${
                        active
                          ? 'bg-dark-primary text-dark-on-primary border border-dark-primary'
                          : 'border border-dark-outline-variant text-dark-on-surface-variant hover:border-dark-primary'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              className="w-full rounded-full bg-dark-primary text-dark-on-primary py-gutter-md text-label-lg hover:bg-hover-neutral active:scale-95 transition-transform cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100"
            >
              {isOutOfStock
                ? 'نفد المخزون'
                : addedFeedback
                  ? 'تمت الإضافة ✓'
                  : 'أضف إلى السلة'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
