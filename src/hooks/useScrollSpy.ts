import { useEffect, useState } from 'react';

/** Observes a section id list and returns the section currently in view. */
export function useScrollSpy(ids: string[], offsetRatio = 0.36): string {
  const [active, setActive] = useState(ids[0] ?? '');

  useEffect(() => {
    let raf = 0;
    const compute = () => {
      raf = 0;
      const marker = window.innerHeight * offsetRatio;
      let current = ids[0] ?? '';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= marker) current = id;
      }
      const doc = document.documentElement;
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) {
        current = ids[ids.length - 1] ?? current;
      }
      setActive((prev) => (prev === current ? prev : current));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(compute);
    };
    compute();
    // Layout can settle after fonts, images or lazily loaded sections — re-measure.
    const settle = window.setTimeout(compute, 350);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onScroll) : null;
    ro?.observe(document.body);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('hashchange', onScroll);
    return () => {
      window.clearTimeout(settle);
      ro?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('hashchange', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ids, offsetRatio]);

  return active;
}
