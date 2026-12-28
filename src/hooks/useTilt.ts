import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from './useMediaQuery';

interface TiltOptions {
  /** Max rotation in degrees on each axis. */
  max?: number;
  /** Pointer magnifier (glare) follows the cursor. */
  glare?: boolean;
}

/**
 * Pointer-driven 3D tilt. Attach the returned ref to an element using the
 * `.tilt-card` class. Sets `--rx`, `--ry`, `--lift` and `--mx`, `--my` CSS vars.
 */
export function useTilt<T extends HTMLElement>({ max = 7, glare = true }: TiltOptions = {}) {
  const ref = useRef<T>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let raf = 0;
    let pending: { x: number; y: number } | null = null;

    const apply = () => {
      raf = 0;
      if (!pending) return;
      const { x, y } = pending;
      el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`);
      el.style.setProperty('--lift', '-4px');
      if (glare) {
        el.style.setProperty('--mx', `${((x + 1) * 50).toFixed(1)}%`);
        el.style.setProperty('--my', `${((y + 1) * 50).toFixed(1)}%`);
      }
    };

    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pending = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
      el.classList.add('is-tilting');
      if (!raf) raf = requestAnimationFrame(apply);
    };

    const onLeave = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      pending = null;
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--lift', '0px');
      el.classList.remove('is-tilting');
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [glare, max, reduced]);

  return ref;
}
