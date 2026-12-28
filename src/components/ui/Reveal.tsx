import { useEffect, useRef } from 'react';
import type { CSSProperties, ElementType, ReactNode } from 'react';

export type RevealVariant = 'up' | 'left' | 'right' | 'scale' | 'fade' | 'blur';

interface RevealProps {
  children: ReactNode;
  as?: ElementType;
  variant?: RevealVariant;
  /** Stagger delay in milliseconds. */
  delay?: number;
  className?: string;
  style?: CSSProperties;
  id?: string;
}

/** A single shared IntersectionObserver handles every reveal on the page. */
let sharedObserver: IntersectionObserver | null = null;

function getObserver(): IntersectionObserver {
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            sharedObserver?.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -7% 0px', threshold: 0.06 },
    );
  }
  return sharedObserver;
}

/**
 * Scroll-triggered reveal wrapper. Animations are defined in CSS (`[data-reveal]`)
 * and respect `prefers-reduced-motion`.
 */
export function Reveal({ children, as, variant = 'up', delay = 0, className, style, id }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const Tag = (as ?? 'div') as ElementType;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.classList.add('is-in');
      return;
    }
    const observer = getObserver();
    observer.observe(el);
    return () => observer.unobserve(el);
  }, []);

  return (
    <Tag
      id={id}
      ref={ref}
      data-reveal={variant === 'up' ? '' : variant}
      className={className}
      style={{ '--reveal-delay': `${delay}ms`, ...style } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
