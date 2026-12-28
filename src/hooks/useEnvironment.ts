import { useEffect, useState, useSyncExternalStore } from 'react';
import { useIsMobile } from './useMediaQuery';

function subscribeResize(callback: () => void) {
  window.addEventListener('resize', callback);
  return () => window.removeEventListener('resize', callback);
}

/** Heuristic: mobile viewport or a low logical core count. */
export function useIsLowPower(): boolean {
  const isMobile = useIsMobile();
  const cores = useSyncExternalStore(
    subscribeResize,
    () => (typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency ?? 8) : 8),
    () => 8,
  );
  return isMobile || cores <= 4;
}

/** Checks WebGL availability once on the client. `null` = still checking. */
export function useWebGLSupport(): boolean | null {
  const [supported, setSupported] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      setSupported(!!gl);
    } catch {
      setSupported(false);
    }
  }, []);
  return supported;
}
