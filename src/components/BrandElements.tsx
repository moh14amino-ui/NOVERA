import { useEffect, useRef, useState, type ReactNode } from 'react';

interface BrandWordmarkProps {
  className?: string;
  color?: string;
  letterSpacing?: string;
  text?: string;
  active?: boolean;
  startDelayMs?: number;
  charStepMs?: number;
  charDurationMs?: number;
  caretHoldMs?: number;
}

export function BrandWordmark({
  className = 'text-title-md font-bold uppercase select-none',
  color,
  letterSpacing = '0.24em',
  text = 'NOVERA',
  active = true,
  startDelayMs = 0,
  charStepMs = 85,
  charDurationMs = 320,
  caretHoldMs = 750,
}: BrandWordmarkProps) {
  const [hideCaret, setHideCaret] = useState(false);

  useEffect(() => {
    if (!active) {
      setHideCaret(false);
      return;
    }
    setHideCaret(false);
    const totalMs = startDelayMs + text.length * charStepMs + charDurationMs + caretHoldMs;
    const timer = window.setTimeout(() => {
      setHideCaret(true);
    }, totalMs);
    return () => window.clearTimeout(timer);
  }, [active, text.length, startDelayMs, charStepMs, charDurationMs, caretHoldMs]);

  return (
    <span
      dir="ltr"
      aria-label={text}
      style={{ fontFamily: "'Cinzel', serif", letterSpacing, color }}
      className={`novera-brand-reveal ${className}`}
    >
      {text.split('').map((char, idx) => (
        <span
          key={`${char}-${idx}`}
          className={active ? 'novera-brand-char' : 'inline-block opacity-0'}
          style={
            active
              ? {
                  animationDelay: `${startDelayMs + idx * charStepMs}ms`,
                  animationDuration: `${charDurationMs}ms`,
                }
              : undefined
          }
        >
          {char}
        </span>
      ))}
      <span
        aria-hidden="true"
        className={`novera-brand-caret transition-opacity duration-500 ${
          active ? 'is-typing' : 'opacity-0'
        }`}
        style={{
          animationDelay: active ? `${startDelayMs}ms` : undefined,
          animationIterationCount: active
            ? Math.max(
                3,
                Math.ceil(
                  (text.length * charStepMs + charDurationMs + caretHoldMs) / 520,
                ),
              )
            : undefined,
          opacity: !active || hideCaret ? 0 : undefined,
        }}
      />
    </span>
  );
}

interface BrushButtonProps {
  label: string;
  onClick?: () => void;
  size?: 'lg' | 'md' | 'sm';
  className?: string;
  ariaLabel?: string;
}

export function BrushButton({
  label,
  onClick,
  size = 'lg',
  className = '',
  ariaLabel,
}: BrushButtonProps) {
  const sizeClasses =
    size === 'lg'
      ? 'w-56 h-14'
      : size === 'md'
        ? 'w-44 h-12'
        : 'w-36 h-10';
  const labelClasses =
    size === 'lg'
      ? 'text-label-sm tracking-[0.22em]'
      : size === 'md'
        ? 'text-label-sm tracking-[0.16em]'
        : 'text-[10px] tracking-[0.14em]';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel || label}
      className={`relative inline-flex items-center justify-center ${sizeClasses} transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-full cursor-pointer ${className}`}
    >
      <svg
        viewBox="0 0 280 76"
        fill="currentColor"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full text-dark-primary drop-shadow-[0_8px_24px_rgba(0,0,0,0.65)]"
      >
        <path d="M24 28 C65 16, 155 12, 245 20 L258 22 L248 25 L268 27 L256 31 L274 34 L261 38 L272 42 L254 45 L265 49 L246 52 L255 56 C185 52, 110 58, 62 66 L74 59 L46 62 L58 56 L18 59 L30 53 L8 54 L22 48 L4 45 L20 40 L9 36 L27 33 L15 29 Z" />
        <path d="M62 15 C115 9, 185 9, 232 14 L218 16 C175 12, 112 13, 66 18 Z" opacity="0.85" />
        <path d="M35 22 L88 18 L76 23 L26 25 Z" opacity="0.9" />
        <path d="M225 54 L262 52 L248 57 L214 58 Z" opacity="0.85" />
      </svg>
      <span
        className={`relative z-10 font-bold uppercase text-dark-on-primary pt-0.5 whitespace-nowrap ${labelClasses}`}
      >
        {label}
      </span>
    </button>
  );
}

export function CartBagIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M3 4.5h2.2l2.3 9.5h10.8l2.2-6.5H8.2" />
      <line x1="9.2" y1="10.2" x2="19.1" y2="10.2" />
      <line x1="9.8" y1="12.6" x2="18.4" y2="12.6" />
      <path d="M7.5 14l-1.1 2.8h12.2" />
      <circle cx="9.2" cy="19.2" r="1.6" />
      <circle cx="16.8" cy="19.2" r="1.6" />
    </svg>
  );
}

export function MenuLinesIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="4" y1="6.5" x2="20" y2="6.5" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17.5" x2="20" y2="17.5" />
    </svg>
  );
}

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  draggable?: boolean;
  fallbackLabel?: string;
  priority?: boolean;
  loading?: 'eager' | 'lazy';
  decoding?: 'async' | 'sync' | 'auto';
  fetchPriority?: 'high' | 'low' | 'auto';
  children?: ReactNode;
}

export function SafeImage({
  src,
  alt,
  className = '',
  wrapperClassName = 'w-full h-full',
  draggable = true,
  fallbackLabel,
  priority = false,
  loading,
  decoding,
  fetchPriority,
}: SafeImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const status: 'loading' | 'loaded' | 'failed' = !src
    ? 'failed'
    : failedSrc === src
      ? 'failed'
      : loadedSrc === src
        ? 'loaded'
        : 'loading';

  useEffect(() => {
    if (!src) return;
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoadedSrc(src);
    }
  }, [src]);

  if (status === 'failed' || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#2a2a2a] via-[#1a1a1a] to-[#111111] text-dark-on-surface-variant p-4 text-center ${wrapperClassName}`}
      >
        <span
          style={{ fontFamily: "'Cinzel', serif", letterSpacing: '0.2em' }}
          className="text-xs font-semibold text-white/70 uppercase"
        >
          NOVERA
        </span>
        <span className="mt-1 text-[11px] text-white/45 line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  const resolvedLoading = loading ?? (priority ? 'eager' : 'lazy');
  const resolvedDecoding = decoding ?? (priority ? 'sync' : 'async');
  const resolvedFetchPriority = fetchPriority ?? (priority ? 'high' : undefined);

  return (
    <span className={`relative block overflow-hidden bg-dark-surface-container-low ${wrapperClassName}`}>
      {status === 'loading' && (
        <span
          aria-hidden="true"
          className="novera-img-shimmer absolute inset-0 pointer-events-none"
        />
      )}
      <img
        key={src}
        ref={imgRef}
        src={src}
        alt={alt}
        loading={resolvedLoading}
        decoding={resolvedDecoding}
        fetchPriority={resolvedFetchPriority}
        referrerPolicy="no-referrer"
        draggable={draggable}
        onLoad={() => setLoadedSrc(src)}
        onError={() => setFailedSrc(src)}
        className={`${className} novera-img-fade ${status === 'loaded' ? 'is-loaded' : ''}`}
      />
    </span>
  );
}
