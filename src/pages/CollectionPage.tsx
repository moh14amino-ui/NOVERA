import { useEffect, useState } from 'react';
import { BrushButton, SafeImage } from '../components/BrandElements';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { useCatalog } from '../context/CatalogContext';
import { COLLECTION_CATEGORIES, formatDA } from '../data/catalog';
import type { CollectionFilter, Product, RoutePath } from '../types';
import { prefetchProductImages } from '../utils/imagePrefetch';

interface CollectionPageProps {
  activeCategory: CollectionFilter;
  onNavigate: (route: RoutePath) => void;
  onSelectProduct: (product: Product) => void;
}

export function CollectionPage({
  activeCategory,
  onNavigate,
  onSelectProduct,
}: CollectionPageProps) {
  const { products: allProducts } = useCatalog();
  const [activeCardId, setActiveCardId] = useState<number | null>(null);

  useEffect(() => {
    setActiveCardId(null);
  }, [activeCategory]);

  const currentMeta =
    COLLECTION_CATEGORIES.find((c) => c.key === activeCategory) || COLLECTION_CATEGORIES[0];
  const products =
    activeCategory === 'all'
      ? allProducts
      : allProducts.filter((p) => p.category === activeCategory);

  return (
    <main className="flex-1 flex flex-col gap-gutter-xl px-page-margin md:px-6 lg:px-8 py-gutter-xl pb-section">
      {/* Collection Intro */}
      <section className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between">
          <span dir="ltr" className="text-label-sm tracking-wider text-dark-on-surface-variant uppercase">
            NOVERA COLLECTION
          </span>
        </div>
        <h1 dir="ltr" className="text-display-lg-mobile text-dark-on-surface text-right">
          {currentMeta.titleEn}
        </h1>
        <p className="text-body-sm text-dark-on-surface-variant">
          {currentMeta.subtitleAr || currentMeta.labelAr}
        </p>
      </section>

      {/* Category Navigation Buttons */}
      <nav aria-label="أقسام التشكيلة" className="flex flex-wrap gap-gutter-xs pb-gutter-xs">
        {COLLECTION_CATEGORIES.map((cat) => {
          const isCurrent = cat.key === activeCategory;
          return (
            <button
              key={cat.key}
              type="button"
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => onNavigate(cat.route)}
              className={`shrink-0 rounded-full px-gutter-lg py-gutter-xs text-label-sm tracking-normal transition-colors cursor-pointer whitespace-nowrap ${
                isCurrent
                  ? 'bg-dark-primary text-dark-on-primary'
                  : 'border border-dark-outline-variant bg-dark-surface-container text-dark-on-surface hover:border-hover-neutral'
              }`}
            >
              {cat.labelAr}
            </button>
          );
        })}
      </nav>

      {/* Responsive Collection Grid */}
      <section aria-label={currentMeta.labelAr} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-gutter-md md:gap-5">
        {products.map((product, idx) => {
          const isRevealed = activeCardId === product.id;
          return (
            <RevealOnScroll
              key={product.id}
              initialVisible={idx < 2}
              delayMs={(idx % 2) * 60}
              className={`flex ${idx >= 2 ? 'cv-auto-grid-card' : ''}`}
            >
              <article
                onPointerEnter={() => prefetchProductImages(product)}
                onTouchStart={() => prefetchProductImages(product)}
                onFocus={() => prefetchProductImages(product)}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest('.view-details-trigger') || isRevealed) {
                    onSelectProduct(product);
                    return;
                  }
                  setActiveCardId(product.id);
                }}
                className="flex-1 cursor-pointer rounded bg-dark-surface-container text-dark-on-surface border border-dark-outline-variant p-gutter-sm flex flex-col justify-between gap-gutter-sm bg-card-reactive transition-transform duration-150 active:scale-[0.98]"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <div className="relative rounded-sm bg-dark-surface-container-low overflow-hidden aspect-[3/4]">
                    <SafeImage
                      src={product.img}
                      alt={product.name}
                      loading={idx < 2 ? 'eager' : 'lazy'}
                      className={`w-full h-full object-cover object-center ${product.imgClassName || ''}`}
                    />
                    {product.badge && (
                      <span className="absolute top-gutter-xs right-gutter-xs z-10 inline-flex items-center rounded-sm bg-dark-surface/90 text-dark-on-surface border border-dark-outline-variant px-gutter-xs py-0.5 text-label-sm">
                        {product.badge}
                      </span>
                    )}
                    <div
                      className={`absolute inset-0 z-20 bg-dark-surface/65 flex items-center justify-center transition-opacity duration-200 ${
                        isRevealed
                          ? 'opacity-100 visible pointer-events-auto'
                          : 'opacity-0 invisible pointer-events-none'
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
                  <h2
                    dir="ltr"
                    className="text-body-md font-semibold text-dark-on-surface leading-snug text-right"
                  >
                    {product.name}
                  </h2>
                  <p className="text-body-sm text-dark-on-surface-variant line-clamp-1">
                    {product.sub}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-gutter-xs">
                  <span dir="ltr" className="font-mono text-mono-sm tabular-nums text-dark-on-surface">
                    {formatDA(product.price)}
                  </span>
                </div>
              </article>
            </RevealOnScroll>
          );
        })}
      </section>
    </main>
  );
}
