import { Component, Suspense, lazy, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useWebGLSupport } from '../hooks/useEnvironment';
import { HeroFallback } from './HeroFallback';

const AIStudioHeroScene = lazy(() => import('./aistudio/AIStudioHeroScene'));

interface HeroCanvasProps {
  intro: boolean;
  reduced: boolean;
  onReady: () => void;
}

interface BoundaryProps {
  fallback: ReactNode;
  onError: () => void;
  children: ReactNode;
}

class SceneBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('[Hero] AI Studio character scene failed — showing the image fallback.', error);
    this.props.onError();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Loads the Google AI Studio animated portrait as the portfolio's hero character. */
export function HeroCanvas({ intro: _intro, reduced, onReady }: HeroCanvasProps) {
  const webgl = useWebGLSupport();
  const [failed, setFailed] = useState(false);
  const fallbackActive = webgl === false || failed;

  useEffect(() => {
    if (fallbackActive) onReady();
  }, [fallbackActive, onReady]);

  if (fallbackActive) return <HeroFallback />;

  if (webgl === null) {
    return <div className="hero-canvas hero-canvas--pending" aria-hidden="true" />;
  }

  return (
    <SceneBoundary fallback={<HeroFallback />} onError={() => setFailed(true)}>
      <Suspense fallback={<div className="hero-canvas hero-canvas--pending" aria-hidden="true" />}>
        <AIStudioHeroScene reduced={reduced} onReady={onReady} />
      </Suspense>
    </SceneBoundary>
  );
}
