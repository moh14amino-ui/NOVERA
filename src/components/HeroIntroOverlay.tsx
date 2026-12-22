import { useEffect, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';

export type FullScreenIntroPhase =
  | 'nv-draw'
  | 'model-rise'
  | 'settling'
  | 'revealing'
  | 'done';

export interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const HERO_NV_ARTWORK = '/assets/novera_nv_artwork.webp';
export const HERO_MANNEQUIN_CUTOUT = '/assets/novera_hero_mannequin.webp';
export const HERO_CARD_GRADIENT =
  'linear-gradient(180deg, #f7f7f5 0%, #f3f3f0 50%, #e4e4e0 74%, #1c1c1e 100%)';

interface HeroIntroOverlayProps {
  phase: FullScreenIntroPhase;
  targetRect: RectBox | null;
}

export function HeroIntroOverlay({ phase, targetRect }: HeroIntroOverlayProps) {
  // Lock body scroll while the full-screen white stage owns the viewport
  useEffect(() => {
    if (phase === 'done' || phase === 'revealing') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  if (phase === 'done' || typeof document === 'undefined') {
    return null;
  }

  const isDrawing = phase === 'nv-draw';
  const isRising = phase === 'model-rise';
  const isSettling = phase === 'settling';
  const isRevealing = phase === 'revealing';
  const useTarget = (isSettling || isRevealing) && Boolean(targetRect);

  // Entire layered studio frame (single continuous wall gradient + N&V + standalone mannequin)
  // starts full screen and glides seamlessly into the exact outer Hero card bounds.
  const stageStyle: CSSProperties = useTarget && targetRect
    ? {
        position: 'fixed',
        top: `${targetRect.top}px`,
        left: `${targetRect.left}px`,
        width: `${targetRect.width}px`,
        height: `${targetRect.height}px`,
        borderTopLeftRadius: '0px',
        borderTopRightRadius: '0px',
        borderBottomLeftRadius: '0px',
        borderBottomRightRadius: '0px',
        opacity: isRevealing ? 0 : 1,
        transition: isSettling
          ? 'top 1100ms cubic-bezier(0.32, 0.04, 0.2, 1), left 1100ms cubic-bezier(0.32, 0.04, 0.2, 1), width 1100ms cubic-bezier(0.32, 0.04, 0.2, 1), height 1100ms cubic-bezier(0.32, 0.04, 0.2, 1), border-radius 1100ms cubic-bezier(0.32, 0.04, 0.2, 1)'
          : 'opacity 380ms cubic-bezier(0.25, 0.1, 0.25, 1)',
      }
    : {
        position: 'fixed',
        top: '0px',
        left: '0px',
        width: '100vw',
        height: '100dvh',
        borderTopLeftRadius: '0px',
        borderTopRightRadius: '0px',
        borderBottomLeftRadius: '0px',
        borderBottomRightRadius: '0px',
        opacity: 1,
      };

  const targetWidth = targetRect?.width ?? (typeof window !== 'undefined' ? window.innerWidth : 448);
  const nvTargetMaxWidth =
    targetWidth >= 1024 ? '660px' : targetWidth >= 700 ? '540px' : '410px';
  const nvTargetTop = targetWidth >= 1024 ? '18%' : targetWidth >= 700 ? '21%' : '23%';

  // N&V lettering flows continuously from centered full-screen to its exact upper-middle hero slot
  const nvLayerStyle: CSSProperties = useTarget
    ? {
        top: nvTargetTop,
        width: '92%',
        maxWidth: nvTargetMaxWidth,
        transform: 'translate(-50%, 0%) scale(1)',
        transition:
          'top 1100ms cubic-bezier(0.32, 0.04, 0.2, 1), width 1100ms cubic-bezier(0.32, 0.04, 0.2, 1), max-width 1100ms cubic-bezier(0.32, 0.04, 0.2, 1), transform 1100ms cubic-bezier(0.32, 0.04, 0.2, 1)',
      }
    : {
        top: isRising ? '46%' : '50%',
        width: '88vw',
        maxWidth: '580px',
        transform: isRising
          ? 'translate(-50%, -50%) scale(0.96)'
          : 'translate(-50%, -50%) scale(1)',
        transition:
          'top 980ms cubic-bezier(0.28, 0.06, 0.22, 1), transform 980ms cubic-bezier(0.28, 0.06, 0.22, 1)',
      };

  // Standalone transparent mannequin rises fluidly right as the letters finish sweeping,
  // carrying continuous momentum straight into its Hero foreground position.
  const mannequinStyle: CSSProperties = useTarget
    ? {
        bottom: '-10%',
        height: '96%',
        transform: 'translateX(-50%) translateY(0) scale(1)',
        transition:
          'bottom 1100ms cubic-bezier(0.32, 0.04, 0.2, 1), height 1100ms cubic-bezier(0.32, 0.04, 0.2, 1), transform 1100ms cubic-bezier(0.32, 0.04, 0.2, 1)',
      }
    : {
        bottom: '-4%',
        height: '86dvh',
        transform: isDrawing
          ? 'translateX(-50%) translateY(108%) scale(0.95)'
          : 'translateX(-50%) translateY(0%) scale(1)',
        transition:
          'transform 1080ms cubic-bezier(0.28, 0.08, 0.22, 1), height 1100ms cubic-bezier(0.32, 0.04, 0.2, 1), bottom 1100ms cubic-bezier(0.32, 0.04, 0.2, 1)',
      };

  return createPortal(
    <div
      dir="ltr"
      aria-hidden="true"
      className="fixed inset-0 z-[80] pointer-events-none"
    >
      {/* White outer curtain behind the shrinking frame so the dark #111111 storefront appears around it as it settles */}
      <div
        className={`novera-fs-backdrop fixed inset-0 ${
          isSettling || isRevealing ? 'is-fading' : 'pointer-events-auto'
        }`}
      />

      {/* Unified morphing studio frame containing BOTH truly separated layers */}
      <div
        style={stageStyle}
        className="novera-fs-stage overflow-hidden z-[82] pointer-events-none"
      >
        {/* Single continuous studio wall gradient matching the settled Hero card seamlessly */}
        <div
          className="absolute inset-0 transition-opacity duration-[950ms] ease-out"
          style={{
            background: HERO_CARD_GRADIENT,
            opacity: useTarget ? 1 : 0,
          }}
        />

        {/* Pure white canvas while full screen */}
        <div
          className="absolute inset-0 bg-[#ffffff] transition-opacity duration-[950ms] ease-out"
          style={{ opacity: useTarget ? 0 : 1 }}
        />

        {/* Layer 1 (BACK): Exact distressed N & V lettering */}
        <div
          style={nvLayerStyle}
          className="absolute left-1/2 z-[1] flex flex-col items-center justify-center"
        >
          <img
            src={HERO_NV_ARTWORK}
            alt="N & V"
            draggable={false}
            className="novera-nv-ink-img w-full h-auto select-none"
          />
        </div>

        {/* Layer 2 (FRONT): Standalone transparent mannequin body rising from below over N & V */}
        <img
          src={HERO_MANNEQUIN_CUTOUT}
          alt=""
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          draggable={false}
          style={mannequinStyle}
          className="absolute left-1/2 z-[2] w-auto max-w-none select-none drop-shadow-[0_24px_38px_rgba(0,0,0,0.22)]"
        />
      </div>
    </div>,
    document.body,
  );
}
