import { useEffect, useRef } from 'react';
import { gsap } from '../../lib/gsap';
import { usePrefersReducedMotion } from '../../hooks/useMediaQuery';

interface PreloaderProps {
  /** True once the WebGL hero has rendered its first frame (or fallback is active). */
  sceneReady: boolean;
  /** True once the bundled fonts are ready. */
  fontsReady: boolean;
  /** Fired when the curtain starts lifting — the hero intro starts here. */
  onReveal: () => void;
  /** Fired once the preloader has fully left the screen. */
  onExited: () => void;
}

const WORDS = ['ARSLAN', 'KHAN'];

// Deterministic particle field (no random => stable between renders).
const PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  top: (i * 53 + 7) % 100,
  size: 2 + ((i * 7) % 5),
  delay: -((i * 0.61) % 9),
  duration: 7 + ((i * 1.7) % 8),
  variant: i % 3,
}));

const SCALE_TICKS = Array.from({ length: 21 }, (_, i) => i);

function statusFor(value: number): string {
  if (value < 24) return 'BOOTING INTERFACE';
  if (value < 48) return 'LOADING TYPEFACES';
  if (value < 80) return 'IGNITING 3D SCENE';
  if (value < 100) return 'CALIBRATING LIGHTS';
  return 'READY TO LAUNCH';
}

/**
 * Full-screen cinematic preloader.
 * Progress is driven by real readiness signals (fonts + first rendered 3D frame)
 * combined with a short minimum-time envelope so it never feels sluggish.
 */
export function Preloader({ sceneReady, fontsReady, onReveal, onExited }: PreloaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const reduced = usePrefersReducedMotion();
  const doneRef = useRef(false);
  const signals = useRef({ sceneReady, fontsReady });
  const callbacks = useRef({ onReveal, onExited });

  signals.current = { sceneReady, fontsReady };
  callbacks.current = { onReveal, onExited };

  useEffect(() => {
    const start = performance.now();
    const MIN = 1700;
    const MAX_WAIT = 6500;
    let raf = 0;
    let shown = 0;
    let last = start;

    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      const root = rootRef.current;
      const content = contentRef.current;
      callbacks.current.onReveal();
      if (!root || !content) {
        callbacks.current.onExited();
        return;
      }
      if (reduced) {
        gsap.to(root, { autoAlpha: 0, duration: 0.35, onComplete: () => callbacks.current.onExited() });
        return;
      }
      const tl = gsap.timeline({ onComplete: () => callbacks.current.onExited() });
      tl.to(content, { y: -30, autoAlpha: 0, scale: 0.97, duration: 0.5, ease: 'power3.in' }, 0)
        .to(root, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.95, ease: 'power4.inOut' }, 0.3)
        .set(root, { autoAlpha: 0 });
    };

    const tick = (now: number) => {
      const elapsed = now - start;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const { fontsReady: f, sceneReady: s } = signals.current;
      const forced = elapsed > MAX_WAIT;
      // Real signals: fonts 30%, first 3D frame 50%, minimum-time envelope 20%.
      const target = (f ? 30 : 0) + (s || forced ? 50 : 0) + Math.min(1, elapsed / MIN) * 20;
      shown += (target - shown) * (1 - Math.exp(-dt * 5.5));
      if (target >= 100 && shown > 99.3) shown = 100;
      shown = Math.min(100, shown);

      if (fillRef.current) fillRef.current.style.transform = `scaleX(${(shown / 100).toFixed(4)})`;
      if (pctRef.current) pctRef.current.textContent = String(Math.min(100, Math.round(shown))).padStart(2, '0');
      if (statusRef.current) statusRef.current.textContent = statusFor(shown);

      const ready = (f && (s || forced)) || elapsed > MAX_WAIT + 1500;
      if (ready && shown >= 99.25) {
        if (fillRef.current) fillRef.current.style.transform = 'scaleX(1)';
        if (pctRef.current) pctRef.current.textContent = '100';
        if (statusRef.current) statusRef.current.textContent = 'READY TO LAUNCH';
        finish();
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  return (
    <div
      ref={rootRef}
      className="preloader"
      role="status"
      aria-live="polite"
      aria-label="Loading the Arslan Khan portfolio"
    >
      <div className="preloader__bg" aria-hidden="true">
        <div className="preloader__glow preloader__glow--a" />
        <div className="preloader__glow preloader__glow--b" />
        <div className="preloader__grid" />
        <div className="preloader__particles">
          {PARTICLES.map((p, i) => (
            <span
              key={i}
              className={`preloader__particle preloader__particle--${p.variant}`}
              style={{
                left: `${p.left}%`,
                top: `${p.top}%`,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.duration}s`,
              }}
            />
          ))}
        </div>
      </div>

      <span className="preloader__hud preloader__hud--tl mono" aria-hidden="true">
        AK <i>/</i> PORTFOLIO SYSTEM
      </span>
      <span className="preloader__hud preloader__hud--tr mono" aria-hidden="true">
        BOOT SEQUENCE
      </span>
      <span className="preloader__hud preloader__hud--bl mono" aria-hidden="true">
        SOFTWARE · GAMES · SECURITY
      </span>
      <span className="preloader__hud preloader__hud--br mono" aria-hidden="true">
        EDITION 2026
      </span>

      <div ref={contentRef} className="preloader__content">
        <div className="preloader__rings" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>

        <p className="preloader__kicker mono">
          <span className="dot-pulse" />
          INITIALIZING EXPERIENCE
        </p>

        <h1 className="preloader__name" aria-label="Arslan Khan">
          {WORDS.map((word, wi) => (
            <span key={word} className={`preloader__word ${wi === 1 ? 'preloader__word--grad' : ''}`} aria-hidden="true">
              {word.split('').map((char, ci) => (
                <span
                  key={`${char}-${ci}`}
                  className="preloader__char"
                  style={{ animationDelay: `${140 + (wi * 5 + ci) * 48}ms` }}
                >
                  {char}
                </span>
              ))}
            </span>
          ))}
        </h1>

        <p className="preloader__sub mono">SOFTWARE DEVELOPMENT · GAME DEVELOPMENT · CYBERSECURITY</p>

        <div className="preloader__loader">
          <div className="preloader__meta mono">
            <span ref={statusRef}>BOOTING INTERFACE</span>
            <span className="preloader__pct">
              <span ref={pctRef}>00</span>
              <i>%</i>
            </span>
          </div>
          <div className="preloader__bar">
            <div ref={fillRef} className="preloader__fill" />
          </div>
          <div className="preloader__ticks mono" aria-hidden="true">
            {SCALE_TICKS.map((i) => (
              <span key={i} className={i % 5 === 0 ? 'is-major' : ''} />
            ))}
          </div>
        </div>
      </div>

      <div className="preloader__bottom mono" aria-hidden="true">
        <span>ARSLAN KHAN</span>
        <span className="preloader__bottom-mid">BUILD · LEARN · CREATE · INNOVATE</span>
        <span>3D PORTFOLIO</span>
      </div>
    </div>
  );
}
