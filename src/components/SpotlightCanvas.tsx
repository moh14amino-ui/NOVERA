import { useEffect, useRef } from 'react';

interface SpotlightCanvasProps {
  mode?: 'reactive' | 'ambient';
}

export function SpotlightCanvas({ mode = 'reactive' }: SpotlightCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth || 390;
    let height = window.innerHeight || 844;
    let targetX = width * 0.5;
    let targetY = height * 0.42;
    let currentX = targetX;
    let currentY = targetY;
    let time = 0;
    let rafId = 0;

    const resize = () => {
      width = window.innerWidth || 390;
      height = window.innerHeight || 844;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const updateSpotlightTarget = () => {
      if (mode !== 'reactive') {
        const shift = (window.scrollY || 0) * 0.0025;
        targetX = width * 0.5 + Math.sin(shift) * 18;
        targetY = height * 0.4 + Math.cos(shift * 0.75) * 12;
        return;
      }

      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      const vpCenter = height * 0.48;
      const cards = Array.from(document.querySelectorAll<HTMLElement>('.bg-card-reactive'));

      let closestCard: HTMLElement | null = null;
      let closestDist = Infinity;

      for (const card of cards) {
        const rect = card.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const dist = Math.abs(center - vpCenter);
        if (dist < closestDist) {
          closestDist = dist;
          closestCard = card;
        }
      }

      for (const card of cards) {
        card.classList.toggle('is-lit', card === closestCard);
      }

      if (closestCard) {
        const cr = closestCard.getBoundingClientRect();
        targetX = cr.left + cr.width * 0.5 + Math.sin(progress * Math.PI * 2) * 32;
        targetY = Math.max(80, Math.min(height - 80, cr.top + cr.height * 0.45));
      } else {
        targetX = width * 0.5 + Math.sin(progress * Math.PI * 2) * (width * 0.18);
        targetY = height * 0.42;
      }
    };

    let isHidden = typeof document !== 'undefined' && document.hidden;

    const draw = () => {
      rafId = 0;
      time += 0.012;
      currentX += (targetX - currentX) * 0.065;
      currentY += (targetY - currentY) * 0.065;

      ctx.fillStyle = '#111111';
      ctx.fillRect(0, 0, width, height);

      const driftX = prefersReducedMotion ? 0 : Math.sin(time) * 14;
      const driftY = prefersReducedMotion ? 0 : Math.cos(time * 0.75) * 10;
      const sx = currentX + driftX;
      const sy = currentY + driftY;

      const g1 = ctx.createRadialGradient(sx, sy, 6, sx, sy, Math.max(width, height) * 0.62);
      g1.addColorStop(0, 'rgba(212, 212, 212, 0.17)');
      g1.addColorStop(0.32, 'rgba(163, 163, 163, 0.08)');
      g1.addColorStop(0.65, 'rgba(36, 36, 36, 0.35)');
      g1.addColorStop(1, 'rgba(17, 17, 17, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      const g2 = ctx.createRadialGradient(currentX, currentY, 2, currentX, currentY, 105);
      g2.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
      g2.addColorStop(0.45, 'rgba(212, 212, 212, 0.06)');
      g2.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      const sheen = ctx.createLinearGradient(0, 0, width, height);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.025)');
      sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0.02)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, width, height);

      if (!prefersReducedMotion && !isHidden) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const handleResize = () => {
      resize();
      updateSpotlightTarget();
      if ((prefersReducedMotion || isHidden) && !rafId) {
        draw();
      }
    };

    const handleVisibilityChange = () => {
      isHidden = document.hidden;
      if (isHidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!prefersReducedMotion && !rafId) {
        updateSpotlightTarget();
        rafId = window.requestAnimationFrame(draw);
      }
    };

    resize();
    updateSpotlightTarget();
    draw();

    window.addEventListener('scroll', updateSpotlightTarget, { passive: true });
    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('scroll', updateSpotlightTarget);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
    />
  );
}
