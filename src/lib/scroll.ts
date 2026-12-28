import type Lenis from 'lenis';

let lenisInstance: Lenis | null = null;
let reducedMotion = false;

export function setLenis(instance: Lenis | null) {
  lenisInstance = instance;
}

export function setReducedMotion(value: boolean) {
  reducedMotion = value;
}

/** Smoothly scrolls to a section by id, updating the URL hash without a jump. */
export function scrollToSection(id: string, offset = -72) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenisInstance) {
    lenisInstance.scrollTo(el, { offset, duration: 1.45 });
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
  }
  if (window.history.replaceState) {
    const hash = id === 'home' ? '' : `#${id}`;
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${hash}`);
  }
}

export function scrollToTop() {
  if (lenisInstance) {
    lenisInstance.scrollTo(0, { duration: 1.3 });
  } else {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  }
  if (window.history.replaceState) {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  }
}

/** Pauses page scrolling (used for the mobile menu and project modal). */
export function lockScroll(locked: boolean) {
  document.documentElement.classList.toggle('is-scroll-locked', locked);
  if (locked) lenisInstance?.stop();
  else lenisInstance?.start();
}
