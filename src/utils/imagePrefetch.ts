import type { Outfit, Product } from '../types';

const prefetchedUrls = new Set<string>();

export function prefetchImages(urls: (string | undefined)[]): void {
  if (typeof window === 'undefined') return;
  for (const raw of urls) {
    if (!raw || prefetchedUrls.has(raw)) continue;
    prefetchedUrls.add(raw);
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.src = raw;
  }
}

export function prefetchProductImages(product: Product): void {
  prefetchImages([product.img, product.side, product.back]);
}

export function prefetchOutfitImages(outfit: Outfit): void {
  prefetchImages([outfit.img, ...outfit.pieces.map((piece) => piece.img)]);
}
