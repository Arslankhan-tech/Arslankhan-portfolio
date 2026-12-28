import type { ReactNode } from 'react';
import { useMagnetic } from '../../hooks/useMagnetic';

interface MagneticProps {
  children: ReactNode;
  strength?: number;
  className?: string;
}

/** Subtle magnetic pull wrapper for buttons and key CTAs. */
export function Magnetic({ children, strength = 0.18, className }: MagneticProps) {
  const ref = useMagnetic<HTMLDivElement>(strength);
  return (
    <div ref={ref} className={className} style={{ display: 'inline-flex', willChange: 'transform' }}>
      {children}
    </div>
  );
}
