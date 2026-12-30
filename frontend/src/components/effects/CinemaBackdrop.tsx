import { useEffect, useRef, useState } from 'react';

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  a: number;
  tw: number;
  twSpeed: number;
}

/**
 * Ambient atmospheric layer matching beerendra.bnbreddy860.workers.dev:
 * - 46 drifting twinkling crimson ember particles on canvas (DPR <= 2)
 * - Animated SVG fractalNoise film grain overlay
 * - 3 horizontal crimson light streaks
 * - Thin top crimson scroll progress rail
 */
export function CinemaBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Live scroll progress rail
  useEffect(() => {
    const updateScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      setScrollProgress(pct);
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll);
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  // 46 drifting crimson ember particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let rafId = 0;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: Particle[] = Array.from({ length: 46 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.4 + Math.random() * 1.5,
      vx: (Math.random() - 0.5) * 0.00014,
      vy: -(0.00008 + Math.random() * 0.00028),
      a: 0.14 + Math.random() * 0.42,
      tw: Math.random() * Math.PI * 2,
      twSpeed: 0.008 + Math.random() * 0.018,
    }));

    const render = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.tw += p.twSpeed;
        if (p.y < -0.04) {
          p.y = 1.04;
          p.x = Math.random();
        }
        if (p.x < -0.04) p.x = 1.04;
        if (p.x > 1.04) p.x = -0.04;

        const alpha = p.a * (0.6 + 0.4 * Math.sin(p.tw));
        const px = p.x * w;
        const py = p.y * h;

        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(95, 145, 200, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);

    window.addEventListener('resize', resize);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <>
      <div className="cine-scroll-progress" aria-hidden="true">
        <div
          className="cine-scroll-progress-bar"
          style={{ transform: `scaleX(${Math.max(0.02, scrollProgress)})` }}
        />
      </div>
      <canvas ref={canvasRef} className="cine-particles" aria-hidden="true" />
      <div className="cine-streaks" aria-hidden="true">
        <span className="cine-streak" />
        <span className="cine-streak" />
        <span className="cine-streak" />
      </div>
      <div className="cine-grain" aria-hidden="true" />
    </>
  );
}
