import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '../context/CartContext';
import { SIZE_OPTIONS, formatDA } from '../data/catalog';
import type { Outfit, SizeOption } from '../types';
import { SafeImage } from './BrandElements';
import { prefetchOutfitImages } from '../utils/imagePrefetch';

interface OutfitDetailModalProps {
  outfit: Outfit | null;
  onClose: () => void;
}

export function OutfitDetailModal({ outfit, onClose }: OutfitDetailModalProps) {
  const { addItem } = useCart();
  const [activeSlide, setActiveSlide] = useState(0);
  const [pieceSizes, setPieceSizes] = useState<SizeOption[]>([]);
  const [pieceFeedback, setPieceFeedback] = useState<Record<number, boolean>>({});
  const [outfitAdded, setOutfitAdded] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (!outfit) return;
    setActiveSlide(0);
    setPieceSizes(outfit.pieces.map(() => 'M'));
    setPieceFeedback({});
    setOutfitAdded(false);
    prefetchOutfitImages(outfit);
    if (trackRef.current) {
      trackRef.current.scrollLeft = 0;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [outfit, onClose]);

  if (!outfit) return null;

  const slides = [
    {
      label: '',
      src: outfit.img,
      alt: `${outfit.name} - أمام`,
      imgClass: 'w-full h-full object-cover object-center',
    },
    {
      label: 'جانب',
      src: outfit.pieces[0]?.img || outfit.img,
      alt: `${outfit.name} - جانب`,
      imgClass: 'w-full h-full object-cover object-center',
    },
    {
      label: 'خلف',
      src: outfit.pieces[outfit.pieces.length - 1]?.img || outfit.img,
      alt: `${outfit.name} - خلف`,
      imgClass: 'w-full h-full object-cover object-center',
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

  const handleAddPiece = (idx: number) => {
    const piece = outfit.pieces[idx];
    if (!piece) return;
    const size = pieceSizes[idx] || 'M';
    addItem({
      name: piece.name,
      sub: piece.role,
      size,
      price: piece.price,
      img: piece.img,
    });
    setPieceFeedback((prev) => ({ ...prev, [idx]: true }));
    const tid = window.setTimeout(() => {
      setPieceFeedback((prev) => ({ ...prev, [idx]: false }));
    }, 700);
    timersRef.current.push(tid);
  };

  const handleAddFullOutfit = () => {
    const summarySizes = pieceSizes.join(' / ');
    addItem({
      name: outfit.name,
      sub: outfit.modalSub,
      size: summarySizes,
      price: outfit.price,
      img: outfit.pieces[0]?.img || outfit.img,
    });
    setOutfitAdded(true);
    const tid = window.setTimeout(() => {
      setOutfitAdded(false);
      onClose();
    }, 700);
    timersRef.current.push(tid);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-dark-surface/80 backdrop-blur-sm flex items-end md:items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-label={outfit.name}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md md:max-w-xl rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md shadow-2xl max-h-[88vh] overflow-y-auto no-scrollbar animate-enter">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2 dir="ltr" className="text-title-md text-dark-on-surface text-right">
              {outfit.name}
            </h2>
            <p className="text-body-sm text-dark-on-surface-variant">{outfit.modalSub}</p>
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
              className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar rounded bg-dark-surface-container-low aspect-[4/3] max-h-48 md:max-h-72 w-full select-none"
            >
              {slides.map((slide, idx) => (
                <div
                  key={`${outfit.id}-${idx}-${slide.src}`}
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

        <div className="flex flex-col gap-gutter-xs">
          <span className="text-label-sm text-dark-on-surface-variant">
            القطع المتوفرة في هذه الإطلالة:
          </span>
          <div className={outfit.pieces.length === 2 ? 'grid grid-cols-2 gap-gutter-sm' : 'grid grid-cols-3 gap-gutter-xs'}>
            {outfit.pieces.map((piece, idx) => (
              <div
                key={piece.name}
                className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-1.5 flex flex-col justify-between gap-1.5"
              >
                <div className="relative rounded-sm overflow-hidden aspect-square bg-dark-surface">
                  <SafeImage
                    src={piece.img}
                    alt={piece.name}
                    className="w-full h-full object-cover object-center"
                  />
                  <span className="absolute top-1 right-1 rounded-sm bg-dark-surface/85 px-1.5 py-0.5 text-[9px] text-dark-on-surface border border-dark-outline-variant">
                    {piece.role}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 px-0.5">
                  <span
                    dir="ltr"
                    className="text-[11px] font-semibold text-dark-on-surface leading-tight line-clamp-1 text-right"
                  >
                    {piece.name}
                  </span>
                  <span dir="ltr" className="font-mono text-[10px] tabular-nums text-dark-on-surface-variant">
                    {formatDA(piece.price)}
                  </span>
                </div>
                <div dir="ltr" className="grid grid-cols-4 gap-1 pt-0.5">
                  {SIZE_OPTIONS.map((sz) => {
                    const active = (pieceSizes[idx] || 'M') === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          setPieceSizes((prev) => {
                            const next = [...prev];
                            next[idx] = sz;
                            return next;
                          })
                        }
                        className={`rounded-sm border py-0.5 font-mono text-[9px] text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-dark-primary text-dark-on-primary border-dark-primary'
                            : 'border-dark-outline-variant text-dark-on-surface-variant hover:border-dark-primary'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => handleAddPiece(idx)}
                  className="w-full rounded-full border border-dark-outline-variant py-1 text-[9px] font-semibold text-dark-on-surface hover:bg-dark-primary hover:text-dark-on-primary hover:border-dark-primary transition-colors cursor-pointer"
                >
                  {pieceFeedback[idx] ? 'تمت الإضافة ✓' : 'أضف القطعة'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-dark-outline-variant pt-gutter-sm">
          <span className="text-body-sm text-dark-on-surface-variant">سعر الإطلالة كاملة</span>
          <span dir="ltr" className="font-mono text-title-md tabular-nums text-dark-on-surface">
            {formatDA(outfit.price)}
          </span>
        </div>
        <button
          type="button"
          onClick={handleAddFullOutfit}
          className="w-full rounded-full bg-dark-primary text-dark-on-primary py-gutter-md text-label-lg hover:bg-hover-neutral active:scale-95 transition-transform cursor-pointer"
        >
          {outfitAdded ? 'تمت الإضافة ✓' : 'أضف الإطلالة كاملة إلى السلة'}
        </button>
      </div>
    </div>
  );
}
