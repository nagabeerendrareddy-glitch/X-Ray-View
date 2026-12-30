import { useEffect, useRef, useState } from 'react';

type CursorMode = 'default' | 'link' | 'view' | 'scan' | 'edit' | 'copy' | 'trace' | 'close';

const LABELS: Record<CursorMode, string> = {
  default: '',
  link: '',
  view: 'VIEW',
  scan: 'SCAN',
  edit: 'EDIT',
  copy: 'COPY',
  trace: 'TRACE',
  close: '✕',
};

/**
 * Spring-damped custom cursor matching the reference site's morphing pointer.
 * Activates only on fine-pointer desktop devices when reduced motion is off.
 */
export function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState<CursorMode>('default');
  const [pressed, setPressed] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const canUse =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!canUse) return;

    setEnabled(true);
    document.documentElement.classList.add('has-custom-cursor');

    let targetX = -100;
    let targetY = -100;
    let curX = -100;
    let curY = -100;
    let rafId = 0;

    const tick = () => {
      // Smooth spring-like damping factor
      curX += (targetX - curX) * 0.22;
      curY += (targetY - curY) * 0.22;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${curX}px, ${curY}px, 0) translate(-50%, -50%)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    const resolveMode = (el: Element | null): CursorMode => {
      if (!el) return 'default';
      const customEl = el.closest('[data-cursor]');
      if (customEl) {
        const attr = customEl.getAttribute('data-cursor') as CursorMode | null;
        if (attr && attr in LABELS) return attr;
      }
      if (el.closest('input, textarea, select')) return 'default';
      if (el.closest('a, button, [role="button"], [role="tab"], label')) return 'link';
      return 'default';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        setHidden(true);
        return;
      }
      targetX = e.clientX;
      targetY = e.clientY;
      setHidden(false);
      setMode(resolveMode(e.target as Element | null));
    };

    const onPointerDown = () => setPressed(true);
    const onPointerUp = () => setPressed(false);
    const onPointerLeave = () => setHidden(true);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointerleave', onPointerLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  if (!enabled) return null;

  const isAction = mode === 'view' || mode === 'scan' || mode === 'trace';
  const isActionSm = mode === 'edit' || mode === 'copy' || mode === 'close';

  const cls = [
    'cine-cursor',
    hidden ? 'hidden' : '',
    pressed ? 'pressed' : '',
    mode === 'link' ? 'hover-link' : '',
    isAction ? 'hover-action' : '',
    isActionSm ? 'hover-action-sm' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={cursorRef} className={cls} aria-hidden="true">
      <span className="cine-cursor-label">{LABELS[mode]}</span>
    </div>
  );
}
