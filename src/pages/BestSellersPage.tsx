import { useState } from 'react';
import { BrushButton, SafeImage } from '../components/BrandElements';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { useCatalog } from '../context/CatalogContext';
import { formatDA } from '../data/catalog';
import type { Product } from '../types';
import { prefetchProductImages } from '../utils/imagePrefetch';

interface BestSellersPageProps {
  onSelectProduct: (product: Product) => void;
}

export function BestSellersPage({ onSelectProduct }: BestSellersPageProps) {
  const { bestSellers } = useCatalog();
  const [activeCardId, setActiveCardId] = useState<number | null>(null);

  return (
    <main className="flex-1 flex flex-col gap-gutter-xl px-page-margin md:px-6 lg:px-8 py-gutter-xl pb-section">
      <section className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between">
          <span dir="ltr" className="text-label-sm tracking-wider text-dark-on-surface-variant uppercase">
            MOST WANTED
          </span>
        </div>
        <h1 dir="ltr" className="text-display-lg-mobile text-dark-on-surface text-right">
          BEST SELLERS
        </h1>
        <p className="text-body-md text-dark-on-surface-variant">
          القطع الأكثر طلباً ومبيعاً لدى عملاء NOVERA.
        </p>
      </section>

      <section className="flex flex-col md:grid md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg md:gap-6">
        {bestSellers.map((product, idx) => {
          const isRevealed = activeCardId === product.id;
          return (
            <RevealOnScroll
              key={product.id}
              initialVisible={idx === 0}
              className={`flex ${idx > 0 ? 'cv-auto-card' : ''}`}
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
                className="flex-1 cursor-pointer rounded bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-md transition-transform duration-150 active:scale-[0.98] bg-card-reactive"
              >
                <div className="relative rounded-sm overflow-hidden bg-dark-surface-container-low aspect-[3/4]">
                  <SafeImage
                    src={product.img}
                    alt={product.name}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    className={`w-full h-full object-cover object-center ${
                      product.id === 1 ? 'scale-[1.1] origin-[50%_56%]' : ''
                    }`}
                  />
                  {product.badge && (
                    <span className="absolute top-gutter-sm right-gutter-sm z-10 rounded-sm bg-dark-surface/90 text-dark-on-surface border border-dark-outline-variant px-gutter-sm py-gutter-xs text-label-sm">
                      {product.badge}
                    </span>
                  )}
                  <div
                    className={`absolute inset-0 z-20 bg-dark-surface/65 flex items-center justify-center transition-opacity duration-200 ${
                      isRevealed ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                    }`}
                  >
                    <BrushButton
                      label="VIEW DETAILS"
                      size="md"
                      className="view-details-trigger"
                      ariaLabel={`VIEW DETAILS ${product.name}`}
                      onClick={() => onSelectProduct(product)}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <h2 dir="ltr" className="text-title-md text-dark-on-surface text-right">
                    {product.name}
                  </h2>
                  <p className="text-body-sm text-dark-on-surface-variant">{product.sub}</p>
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
