import { useEffect, useRef, useState } from 'react';
import {
  BrandWordmark,
  BrushButton,
  CartBagIcon,
  MenuLinesIcon,
  SafeImage,
} from '../components/BrandElements';
import { RevealOnScroll } from '../components/RevealOnScroll';
import {
  HERO_CARD_GRADIENT,
  HERO_MANNEQUIN_CUTOUT,
  HERO_NV_ARTWORK,
  HeroIntroOverlay,
  type FullScreenIntroPhase,
} from '../components/HeroIntroOverlay';
import { useCart } from '../context/CartContext';
import { useCatalog } from '../context/CatalogContext';
import { prefetchProductImages } from '../utils/imagePrefetch';
import {
  CATEGORY_SLIDES,
  PROMO_CAPSULE_IMAGE,
  VALUE_PROPS,
  formatDA,
} from '../data/catalog';
import type { Product, RoutePath } from '../types';

function shouldSkipHeroIntro(): boolean {
  if (typeof window === 'undefined') return true;
  return Boolean(
    window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
}

interface HomePageProps {
  onOpenMenu: () => void;
  onOpenCart: () => void;
  onNavigate: (route: RoutePath) => void;
  onSelectProduct: (product: Product) => void;
  playHeroIntro?: boolean;
  onHeroIntroComplete?: () => void;
}

export function HomePage({
  onOpenMenu,
  onOpenCart,
  onNavigate,
  onSelectProduct,
  playHeroIntro = false,
  onHeroIntroComplete,
}: HomePageProps) {
  const { totalQty } = useCart();
  const { bestSellers } = useCatalog();

  // Full-screen white N&V -> bottom-up model glide -> morph into exact hero slot (home refresh only)
  const heroImageSlotRef = useRef<HTMLDivElement | null>(null);
  const isIntroMountRef = useRef(playHeroIntro && !shouldSkipHeroIntro());
  const isIntroMount = isIntroMountRef.current;
  const [heroPhase, setHeroPhase] = useState<FullScreenIntroPhase>(() =>
    isIntroMount ? 'nv-draw' : 'done',
  );
  const [targetRect, setTargetRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    if (!isIntroMount) {
      setHeroPhase('done');
      return;
    }

    window.scrollTo({ top: 0, behavior: 'auto' });

    const measureHeroSlot = () => {
      const el = heroImageSlotRef.current;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      };
    };

    const riseTimer = window.setTimeout(() => {
      setHeroPhase('model-rise');
    }, 540);

    const settleTimer = window.setTimeout(() => {
      const measured = measureHeroSlot();
      if (measured) setTargetRect(measured);
      setHeroPhase('settling');
    }, 1420);

    const revealTimer = window.setTimeout(() => {
      setHeroPhase('revealing');
    }, 2320);

    const doneTimer = window.setTimeout(() => {
      setHeroPhase('done');
      onHeroIntroComplete?.();
    }, 3900);

    const handleResize = () => {
      const measured = measureHeroSlot();
      if (measured) setTargetRect(measured);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.clearTimeout(riseTimer);
      window.clearTimeout(settleTimer);
      window.clearTimeout(revealTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('resize', handleResize);
    };
    // Run choreography sequence once per initial home mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showHeroChrome = heroPhase === 'revealing' || heroPhase === 'done';
  const showUnderlyingHero = heroPhase === 'revealing' || heroPhase === 'done';

  // Category morphing capsule carousel state
  const categoryTrackRef = useRef<HTMLDivElement | null>(null);
  const categoryCardRefs = useRef<(HTMLElement | null)[]>([]);
  const [activeCatIdx, setActiveCatIdx] = useState(0);

  // Best sellers carousel state
  const bestTrackRef = useRef<HTMLDivElement | null>(null);
  const bestCardRefs = useRef<(HTMLElement | null)[]>([]);
  const [activeBestIdx, setActiveBestIdx] = useState(() =>
    bestSellers.length > 1 ? 1 : 0,
  );
  const [activeCardId, setActiveCardId] = useState<number | null>(null);

  const catDrag = useRef({ down: false, moved: false, startX: 0, startScroll: 0 });
  const bestDrag = useRef({ down: false, moved: false, startX: 0, startScroll: 0 });

  const updateCategoryMorph = () => {
    const track = categoryTrackRef.current;
    if (!track) return;
    if (window.innerWidth >= 768) {
      categoryCardRefs.current.forEach((card) => {
        if (!card) return;
        card.style.borderRadius = '';
        card.style.transform = '';
        card.style.opacity = '';
      });
      return;
    }
    const trackRect = track.getBoundingClientRect();
    const trackCenter = trackRect.left + trackRect.width / 2;
    let closestIdx = 0;
    let closestDist = Infinity;

    categoryCardRefs.current.forEach((card, idx) => {
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const dist = Math.abs(cardCenter - trackCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
      const maxDist = Math.max(rect.width * 0.9, 1);
      const progress = Math.max(0, 1 - dist / maxDist);
      const radius = 24 + progress * (128 - 24);
      const scale = 0.92 + progress * 0.08;
      const opacity = 0.72 + progress * 0.28;
      card.style.borderRadius = `${radius.toFixed(1)}px`;
      card.style.transform = `scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(3);
    });

    setActiveCatIdx(closestIdx);
  };

  const updateBestMorph = () => {
    const track = bestTrackRef.current;
    if (!track) return;
    if (window.innerWidth >= 768) {
      bestCardRefs.current.forEach((card) => {
        if (!card) return;
        card.style.transform = '';
        card.style.opacity = '';
      });
      return;
    }
    const trackRect = track.getBoundingClientRect();
    const trackCenter = trackRect.left + trackRect.width / 2;
    let closestIdx = 0;
    let closestDist = Infinity;

    bestCardRefs.current.forEach((card, idx) => {
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const dist = Math.abs(cardCenter - trackCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
      const maxDist = Math.max(rect.width * 0.95, 1);
      const progress = Math.max(0, 1 - dist / maxDist);
      const scale = 0.95 + progress * 0.05;
      const opacity = 0.78 + progress * 0.22;
      card.style.transform = `scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(3);
    });

    setActiveBestIdx(closestIdx);
  };

  useEffect(() => {
    // Center initial active cards gently on mobile matching the Stitch export
    const timer = window.setTimeout(() => {
      if (window.innerWidth < 768) {
        categoryCardRefs.current[0]?.scrollIntoView({
          behavior: 'auto',
          inline: 'center',
          block: 'nearest',
        });
        bestCardRefs.current[1]?.scrollIntoView({
          behavior: 'auto',
          inline: 'center',
          block: 'nearest',
        });
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      updateCategoryMorph();
      updateBestMorph();
    }, 60);

    const handleResize = () => {
      updateCategoryMorph();
      updateBestMorph();
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const goToCategory = (idx: number) => {
    const clamped = Math.max(0, Math.min(CATEGORY_SLIDES.length - 1, idx));
    categoryCardRefs.current[clamped]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  };

  const goToBestSeller = (idx: number) => {
    const clamped = Math.max(0, Math.min(bestSellers.length - 1, idx));
    bestCardRefs.current[clamped]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  };

  const scrollToBestSellers = () => {
    document.getElementById('best-sellers')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      {/* Separated Floating Action Buttons */}
      <header
        className={`fixed top-0 inset-x-0 w-full mx-auto z-30 px-page-margin md:px-8 lg:px-10 pt-gutter-md pb-gutter-sm pointer-events-none transition-opacity duration-500 ${
          showHeroChrome ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="فتح قائمة التنقل"
            className={`inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 backdrop-blur-[2px] text-dark-surface transition-transform duration-150 hover:opacity-70 active:scale-95 cursor-pointer ${
              showHeroChrome ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <MenuLinesIcon />
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label="فتح حقيبة التسوق"
            className={`relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 backdrop-blur-[2px] text-dark-surface transition-transform duration-150 hover:opacity-70 active:scale-95 cursor-pointer ${
              showHeroChrome ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <CartBagIcon />
            {totalQty > 0 && (
              <span
                role="status"
                className="absolute -top-0.5 -left-0.5 inline-flex items-center justify-center min-w-4 h-4 px-gutter-xs rounded-full bg-dark-surface text-dark-on-surface font-mono text-[10px] font-bold tabular-nums"
              >
                {totalQty}
              </span>
            )}
          </button>
        </div>
      </header>

      <HeroIntroOverlay phase={heroPhase} targetRect={targetRect} />

      <main className="flex-1 flex flex-col gap-section pb-section">
        {/* Hero Section */}
        <section id="top" className="w-full">
          <div
            ref={heroImageSlotRef}
            className="relative rounded-none overflow-hidden border-b border-dark-outline-variant w-full h-[100dvh] min-h-[560px]"
            style={{
              background: HERO_CARD_GRADIENT,
            }}
          >
            {/* Separated distressed N&V wall lettering + transparent mannequin over ONE seamless continuous gradient */}
            <div
              className={`absolute inset-0 z-[1] overflow-hidden ${
                showUnderlyingHero ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {/* Layer 1 (BACK): Distressed N & V lettering */}
              <div
                className="absolute left-1/2 -translate-x-1/2 z-[1] top-[23%] md:top-[21%] lg:top-[18%] w-[92%] max-w-[410px] md:max-w-[540px] lg:max-w-[660px] pointer-events-none select-none"
              >
                <img
                  src={HERO_NV_ARTWORK}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="w-full h-auto opacity-95 select-none"
                />
              </div>

              {/* Layer 2 (FRONT): Standalone transparent mannequin body */}
              <img
                src={HERO_MANNEQUIN_CUTOUT}
                alt="إطلالة رجالية عصرية من NOVERA تتكون من جاكيت جلد أسود وتيشيرت أبيض وبنطال واسع مع خلفية N & V"
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                draggable={false}
                style={{
                  bottom: '-10%',
                  height: '96%',
                }}
                className="absolute left-1/2 -translate-x-1/2 z-[2] w-auto max-w-none select-none drop-shadow-[0_24px_38px_rgba(0,0,0,0.22)]"
              />
            </div>

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="الصفحة الرئيسية NOVERA"
              className="absolute top-3.5 inset-x-0 flex justify-center pointer-events-auto z-20 cursor-pointer focus-visible:outline-none"
            >
              <BrandWordmark
                color="#111111"
                letterSpacing="0.28em"
                className="text-headline-lg-mobile font-bold uppercase select-none"
                active={showHeroChrome}
                startDelayMs={isIntroMount ? 0 : 80}
                charStepMs={isIntroMount ? 110 : 120}
                charDurationMs={360}
                caretHoldMs={750}
              />
            </button>

            <div
              className={`novera-hero-scrim absolute inset-0 z-10 bg-gradient-to-t from-dark-surface/95 via-dark-surface/55 to-transparent flex flex-col justify-end p-gutter-xl md:p-10 lg:p-12 gap-gutter-md ${
                showHeroChrome ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <div
                style={{ transitionDelay: showHeroChrome && isIntroMount ? '180ms' : '0ms' }}
                className={`novera-hero-step flex flex-col gap-gutter-xs md:items-center md:text-center ${
                  showHeroChrome ? 'is-shown' : 'is-hidden'
                }`}
              >
                <h1 className="text-display-lg-mobile md:text-[34px] md:leading-[42px] lg:text-[42px] lg:leading-[50px] text-dark-on-surface text-balance">
                  أناقة رجالية بتفاصيل عصرية
                </h1>
              </div>
              <div
                style={{ transitionDelay: showHeroChrome && isIntroMount ? '380ms' : '0ms' }}
                className={`novera-hero-step flex items-center justify-center w-full pt-gutter-xs ${
                  showHeroChrome ? 'is-shown' : 'is-hidden'
                }`}
              >
                <BrushButton
                  label="SHOP NOW"
                  size="lg"
                  onClick={scrollToBestSellers}
                />
              </div>
            </div>
          </div>
        </section>

        <div className="max-w-md md:max-w-3xl lg:max-w-6xl xl:max-w-7xl mx-auto w-full flex flex-col gap-section">
        {/* Horizontal Morphing Capsule Category Carousel */}
        <section aria-label="المجموعات المميزة" className="animate-enter-delay-1 flex flex-col gap-gutter-md">
          <div
            ref={categoryTrackRef}
            onScroll={() => window.requestAnimationFrame(updateCategoryMorph)}
            onPointerDown={(e) => {
              if (e.pointerType === 'touch' || !categoryTrackRef.current) return;
              catDrag.current = {
                down: true,
                moved: false,
                startX: e.clientX,
                startScroll: categoryTrackRef.current.scrollLeft,
              };
            }}
            onPointerMove={(e) => {
              if (!catDrag.current.down || !categoryTrackRef.current) return;
              const dx = e.clientX - catDrag.current.startX;
              if (Math.abs(dx) > 5) catDrag.current.moved = true;
              categoryTrackRef.current.scrollLeft = catDrag.current.startScroll - dx;
            }}
            onPointerUp={() => {
              if (!catDrag.current.down) return;
              catDrag.current.down = false;
              if (catDrag.current.moved) {
                updateCategoryMorph();
                goToCategory(activeCatIdx);
                window.setTimeout(() => {
                  catDrag.current.moved = false;
                }, 0);
              }
            }}
            onPointerLeave={() => {
              if (!catDrag.current.down) return;
              catDrag.current.down = false;
              catDrag.current.moved = false;
            }}
            onPointerCancel={() => {
              catDrag.current.down = false;
              catDrag.current.moved = false;
            }}
            className="flex gap-gutter-md overflow-x-auto no-scrollbar snap-x snap-mandatory px-[calc(50%-8rem)] py-gutter-xs select-none cursor-grab active:cursor-grabbing scroll-smooth md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-4 lg:gap-5 md:px-6 lg:px-8 md:overflow-visible md:cursor-auto"
          >
            {CATEGORY_SLIDES.map((slide, idx) => (
              <article
                key={slide.id}
                ref={(el) => {
                  categoryCardRefs.current[idx] = el;
                }}
                onClick={(e) => {
                  if (catDrag.current.moved) {
                    e.preventDefault();
                    return;
                  }
                  if (window.innerWidth < 768 && idx !== activeCatIdx && !(e.target as HTMLElement).closest('button')) {
                    goToCategory(idx);
                  }
                }}
                className={`swipe-card snap-center shrink-0 w-64 h-80 overflow-hidden relative border border-dark-outline-variant ${slide.bgClassName} ${
                  idx === activeCatIdx ? 'is-active' : ''
                } md:w-full md:h-80 lg:h-[360px] md:!rounded-[28px] md:!transform-none md:!opacity-100`}
                style={{
                  borderRadius: idx === activeCatIdx ? '128px' : '24px',
                  transform: idx === activeCatIdx ? 'scale(1)' : 'scale(0.92)',
                  opacity: idx === activeCatIdx ? 1 : 0.72,
                }}
              >
                <SafeImage
                  src={slide.img}
                  alt={slide.alt}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  draggable={false}
                  className="w-full h-full object-cover object-top opacity-95"
                />
                <div className="absolute inset-0 bg-dark-surface/40 flex flex-col items-center justify-center text-center p-gutter-xl gap-gutter-md">
                  <h2 className="text-headline-lg-mobile tracking-wider text-dark-on-surface drop-shadow-md">
                    {slide.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate(slide.route)}
                    className="inline-flex items-center justify-center rounded-full border border-white/40 bg-dark-surface/75 backdrop-blur-md text-dark-on-surface px-gutter-xl py-gutter-sm text-label-sm tracking-wider transition-all duration-150 hover:bg-dark-primary hover:text-dark-on-primary active:scale-95 cursor-pointer whitespace-nowrap"
                  >
                    {slide.cta}
                  </button>
                </div>
              </article>
            ))}
          </div>

          <div
            className="flex md:hidden items-center justify-center gap-gutter-xs px-page-margin"
            role="tablist"
            aria-label="مؤشرات التمرير"
          >
            {CATEGORY_SLIDES.map((slide, idx) => {
              const active = idx === activeCatIdx;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-label={slide.title}
                  aria-selected={active}
                  onClick={() => goToCategory(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    active ? 'w-6 bg-dark-primary' : 'w-1.5 bg-dark-outline-variant'
                  }`}
                />
              );
            })}
          </div>
        </section>

        {/* Best Sellers Product Carousel */}
        <section id="best-sellers" className="flex flex-col gap-gutter-lg animate-enter-delay-2">
          <div className="px-page-margin md:px-6 lg:px-8 flex items-center justify-between">
            <h2 className="text-headline-lg-mobile text-dark-on-surface">الأكثر مبيعاً</h2>
            <button
              type="button"
              onClick={() => onNavigate('/best-sellers')}
              className="text-label-sm tracking-normal text-dark-on-surface-variant hover:text-hover-neutral underline underline-offset-4 cursor-pointer"
            >
              تسوق الكل
            </button>
          </div>

          <div
            ref={bestTrackRef}
            onScroll={() => window.requestAnimationFrame(updateBestMorph)}
            onPointerDown={(e) => {
              if (
                e.pointerType === 'touch' ||
                window.innerWidth >= 768 ||
                (e.target as HTMLElement).closest('button') ||
                !bestTrackRef.current
              ) {
                return;
              }
              bestDrag.current = {
                down: true,
                moved: false,
                startX: e.clientX,
                startScroll: bestTrackRef.current.scrollLeft,
              };
            }}
            onPointerMove={(e) => {
              if (!bestDrag.current.down || !bestTrackRef.current) return;
              const dx = e.clientX - bestDrag.current.startX;
              if (Math.abs(dx) > 5) bestDrag.current.moved = true;
              bestTrackRef.current.scrollLeft = bestDrag.current.startScroll - dx;
            }}
            onPointerUp={() => {
              if (!bestDrag.current.down) return;
              bestDrag.current.down = false;
              if (bestDrag.current.moved) {
                updateBestMorph();
                goToBestSeller(activeBestIdx);
                window.setTimeout(() => {
                  bestDrag.current.moved = false;
                }, 0);
              }
            }}
            onPointerLeave={() => {
              if (!bestDrag.current.down) return;
              bestDrag.current.down = false;
              bestDrag.current.moved = false;
            }}
            onPointerCancel={() => {
              bestDrag.current.down = false;
              bestDrag.current.moved = false;
            }}
            className="flex gap-gutter-md overflow-x-auto no-scrollbar snap-x snap-mandatory px-12 py-gutter-xs cursor-grab active:cursor-grabbing select-none scroll-smooth md:grid md:grid-cols-3 md:gap-5 md:px-6 lg:px-8 md:overflow-visible md:cursor-auto"
          >
            {bestSellers.map((product, idx) => {
              const isRevealed = activeCardId === product.id;
              return (
                <article
                  key={product.id}
                  ref={(el) => {
                    bestCardRefs.current[idx] = el;
                  }}
                  onPointerEnter={() => prefetchProductImages(product)}
                  onTouchStart={() => prefetchProductImages(product)}
                  onFocus={() => prefetchProductImages(product)}
                  onClick={(e) => {
                    if (bestDrag.current.moved) return;
                    if ((e.target as HTMLElement).closest('.view-details-trigger') || isRevealed) {
                      onSelectProduct(product);
                      return;
                    }
                    setActiveCardId(product.id);
                    if (window.innerWidth < 768 && idx !== activeBestIdx) goToBestSeller(idx);
                  }}
                  className="cursor-pointer snap-center shrink-0 w-64 md:w-full md:!transform-none md:!opacity-100 rounded bg-dark-surface-container text-dark-on-surface border border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-md transition-all duration-300 ease-out bg-card-reactive"
                  style={{
                    transform: idx === activeBestIdx ? 'scale(1)' : 'scale(0.95)',
                    opacity: idx === activeBestIdx ? 1 : 0.78,
                  }}
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="relative rounded-sm bg-dark-surface-container-low overflow-hidden">
                      <SafeImage
                        src={product.img}
                        alt={product.name}
                        draggable={false}
                        wrapperClassName="w-full h-44 md:h-64 lg:h-80"
                        className={`w-full h-full object-cover pointer-events-none ${product.imgClassName || ''}`}
                      />
                      {product.badge && (
                        <span className="absolute top-gutter-sm right-gutter-sm z-10 inline-flex items-center justify-center rounded-sm bg-dark-surface text-dark-on-surface border border-dark-outline-variant px-gutter-sm py-gutter-xs text-label-sm tracking-normal">
                          {product.badge}
                        </span>
                      )}
                      <div
                        className={`absolute inset-0 z-20 bg-dark-surface/65 flex items-center justify-center transition-opacity duration-200 ${
                          isRevealed
                            ? 'opacity-100 pointer-events-auto'
                            : 'opacity-0 pointer-events-none'
                        }`}
                      >
                        <BrushButton
                          label="VIEW DETAILS"
                          size="sm"
                          className="view-details-trigger"
                          ariaLabel={`VIEW DETAILS ${product.name}`}
                          onClick={() => onSelectProduct(product)}
                        />
                      </div>
                    </div>
                    <header className="flex flex-col gap-gutter-xs">
                      <h3 dir="ltr" className="text-title-md text-dark-on-surface text-right">
                        {product.name}
                      </h3>
                      <p className="text-body-sm text-dark-on-surface-variant">{product.sub}</p>
                    </header>
                  </div>
                  <div className="flex items-center gap-gutter-sm pt-gutter-xs">
                    <span dir="ltr" className="font-mono text-mono-sm tabular-nums text-dark-on-surface">
                      {formatDA(product.price)}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          <div
            className="flex md:hidden items-center justify-center gap-gutter-xs px-page-margin"
            role="tablist"
            aria-label="تبديل المنتجات"
          >
            {bestSellers.map((product, idx) => {
              const active = idx === activeBestIdx;
              return (
                <button
                  key={product.id}
                  type="button"
                  role="tab"
                  aria-label={product.name}
                  aria-selected={active}
                  onClick={() => goToBestSeller(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    active ? 'w-6 bg-dark-primary' : 'w-1.5 bg-dark-outline-variant'
                  }`}
                />
              );
            })}
          </div>
        </section>

        {/* NOVERA Capsule Editorial Promo Banner */}
        <section className="px-page-margin md:px-6 lg:px-8 cv-auto-section">
          <RevealOnScroll>
            <div className="relative rounded-xl overflow-hidden bg-dark-surface-container border border-dark-outline-variant bg-card-reactive">
              <SafeImage
                src={PROMO_CAPSULE_IMAGE}
                alt="تشكيلة NOVERA الأساسية للملابس الرجالية"
                wrapperClassName="w-full h-72 md:h-80 lg:h-[400px]"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-dark-surface/95 via-dark-surface/65 to-transparent flex flex-col justify-end p-gutter-xl md:p-10 lg:p-12 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="text-headline-lg-mobile md:text-[32px] md:leading-[38px] text-dark-on-surface">
                    تشكيلة NOVERA الأساسية
                  </h2>
                  <p className="text-body-md text-dark-on-surface">
                    قصات عصرية وخامات فاخرة مصممة لإطلالتك اليومية.
                  </p>
                </div>
                <div className="flex flex-nowrap items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => onNavigate('/collection/all')}
                    className="inline-flex items-center justify-center rounded-full bg-dark-primary text-dark-on-primary px-gutter-lg py-1.5 text-[11px] font-semibold tracking-wider transition-transform duration-150 hover:bg-hover-neutral active:scale-95 cursor-pointer whitespace-nowrap"
                  >
                    SHOP COLLECTION
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/outfit')}
                    className="inline-flex items-center justify-center rounded-full bg-dark-primary text-dark-on-primary px-gutter-lg py-1.5 text-[11px] font-semibold tracking-wider transition-transform duration-150 hover:bg-hover-neutral active:scale-95 cursor-pointer whitespace-nowrap"
                  >
                    SHOP OUTFITS
                  </button>
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </section>

        {/* Value Proposition Cards */}
        <section aria-label="قيم NOVERA" className="px-page-margin md:px-6 lg:px-8 flex flex-col md:grid md:grid-cols-3 gap-gutter-md md:gap-5 cv-auto-section">
          {VALUE_PROPS.map((item, idx) => (
            <RevealOnScroll key={item.title} delayMs={idx * 70} className="flex">
              <article className="flex-1 rounded bg-dark-surface-container text-dark-on-surface border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-sm bg-card-reactive">
                <header>
                  <h3 dir="ltr" className="text-label-lg tracking-wider text-dark-on-surface text-right">
                    {item.title}
                  </h3>
                </header>
                <p className="text-body-md text-dark-on-surface-variant text-pretty">{item.body}</p>
              </article>
            </RevealOnScroll>
          ))}
        </section>
        </div>
      </main>
    </>
  );
}
