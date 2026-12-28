import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { MutableRefObject, ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Character2D } from './Character2D';
import type { PointerRef } from './types';
import { HeroEnvironment } from './HeroEnvironment';
import { GltfCharacter } from './GltfCharacter';
import { CHARACTER_MODEL_URL, useCharacterModel } from './useCharacterModel';
import { ScrollTrigger } from '../lib/gsap';

export interface HeroSceneProps {
  /** Starts the cinematic character + camera entrance once the preloader lifts. */
  intro: boolean;
  reduced: boolean;
  lowPower: boolean;
  mobile: boolean;
  /** Called after the first frames with the character on screen have rendered. */
  onReady: () => void;
}

interface SceneLayout {
  charX: number;
  groundY: number;
  scale: number;
  camX: number;
  camY: number;
  camZ: number;
  lookX: number;
  lookY: number;
  fov: number;
  /** World-space Y of the character's vertical centre. */
  centerY: number;
}

/** Character is 3.5 world units tall with its origin at the feet. */
const CHAR_HEIGHT = 3.5;
const CHAR_HALF = CHAR_HEIGHT / 2;

interface FrameOptions {
  aspect: number;
  /** Fraction of the viewport height where the top of the head should sit. */
  top: number;
  /** Fraction of the viewport height where the feet should sit. */
  bottom: number;
  /** Fraction of the viewport width where the character centre should sit. */
  xFrac: number;
  fov: number;
}

/**
 * Solves the camera distance + world position so the character lands exactly
 * where the layout wants it on screen. The camera looks at the world origin
 * (0, 0, 0), so every responsive layout is expressed in simple viewport
 * fractions instead of hand-tuned magic numbers.
 */
function frameCharacter({ aspect, top, bottom, xFrac, fov }: FrameOptions): SceneLayout {
  const hFrac = bottom - top;
  const centerFrac = (top + bottom) / 2;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const halfHeight = CHAR_HEIGHT / (2 * hFrac);
  const camZ = halfHeight / tanHalf;
  const centerY = (0.5 - centerFrac) * 2 * halfHeight;
  const groundY = centerY - CHAR_HALF;
  const charX = (xFrac - 0.5) * 2 * halfHeight * aspect;
  return { charX, groundY, scale: 1, camX: 0, camY: 0, camZ, lookX: 0, lookY: 0, fov, centerY };
}

/**
 * Framing:
 *   • desktop + landscape tablet → large character dead centre, intro on the
 *     left, professional domains on the right
 *   • portrait tablet            → intro + domains stacked on the left,
 *     character shifted right of centre
 *   • phone (≤767px)             → intro + domains stacked at the top, the
 *     full-body character on the stage below them, socials + Resume along the
 *     bottom edge (never overlapping text)
 */
function useLayout(mobile: boolean): SceneLayout {
  const { size } = useThree();
  const width = size.width;
  const height = size.height;
  const aspect = width / Math.max(1, height);

  return useMemo(() => {
    if (mobile) {
      // Match the CSS text stack: nav offset + greeting + two-line name +
      // wrapped domain labels + breathing room. Everything below is the stage.
      const nameSize = THREE.MathUtils.clamp(0.112 * width, 2.55 * 16, 3.5 * 16);
      const stackBottom = 64 + 22 + 26 + nameSize * 1.9 + 18 + 42;
      const top = THREE.MathUtils.clamp((stackBottom + 14) / Math.max(1, height), 0.29, 0.5);
      return frameCharacter({ aspect, top, bottom: 0.9, xFrac: 0.5, fov: 32 });
    }
    if (width < 1024 && aspect < 1.22) {
      // Portrait tablets: character fills the open right side beside the
      // left-hand intro + domains column.
      return frameCharacter({ aspect, top: 0.1, bottom: 0.93, xFrac: 0.67, fov: 34 });
    }
    // Desktop + landscape tablets: large full-body character centred, with
    // equal air for the intro column (left) and domains column (right).
    return frameCharacter({ aspect, top: 0.105, bottom: 0.94, xFrac: 0.5, fov: 34 });
  }, [aspect, height, mobile, width]);
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/* -------------------------------------------------------------------------- */
/*  Root scene                                                                */
/* -------------------------------------------------------------------------- */
export default function HeroScene({ intro, reduced, lowPower, mobile, onReady }: HeroSceneProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { rootMargin: '80px 0px 80px 0px' },
    );
    io.observe(el);
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const active = inView && tabVisible;

  return (
    <div ref={wrapRef} className="hero-canvas" aria-hidden="true">
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={[1, lowPower ? 1.25 : 1.8]}
        camera={{ fov: 34, near: 0.1, far: 80, position: [0, 0, 9] }}
        gl={{
          antialias: !lowPower,
          alpha: false,
          stencil: false,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.0;
        }}
      >
        <color attach="background" args={['#0B0D19']} />

        <Suspense fallback={null}>
          <SceneContent
            intro={intro}
            reduced={reduced}
            lowPower={lowPower}
            mobile={mobile}
            onReady={onReady}
          />
        </Suspense>

        {!lowPower && !reduced && (
          <EffectComposer multisampling={0}>
            <Bloom
              mipmapBlur
              intensity={0.26}
              luminanceThreshold={1.05}
              luminanceSmoothing={0.25}
              radius={0.62}
            />
            <Vignette eskil={false} offset={0.3} darkness={0.55} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Scene content                                                             */
/* -------------------------------------------------------------------------- */
function SceneContent({
  intro,
  reduced,
  lowPower,
  mobile,
  onReady,
}: {
  intro: boolean;
  reduced: boolean;
  lowPower: boolean;
  mobile: boolean;
  onReady: () => void;
}) {
  const pointer = useRef<PointerRef>({ x: 0, y: 0 });
  const layout = useLayout(mobile);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onLeave = () => {
      pointer.current.x = 0;
      pointer.current.y = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerout', onLeave, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerout', onLeave);
    };
  }, []);

  return (
    <>
      {/* Keep depth quiet: distant dust fades softly into the obsidian backdrop. */}
      <fog attach="fog" args={['#0B0D19', layout.camZ + 5, layout.camZ + 24]} />

      <CameraRig layout={layout} pointer={pointer} intro={intro} reduced={reduced} mobile={mobile} />

      {/* Neutral titanium / silver studio reflections (used by GLB PBR materials). */}
      <Environment resolution={128} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer form="rect" intensity={2.3} color="#E9EAF2" scale={[8, 2, 1]} position={[0, 4, -6]} />
          <Lightformer form="circle" intensity={1.4} color="#7186B8" scale={[5, 5, 1]} position={[-6, 0, -2]} />
          <Lightformer form="rect" intensity={1.7} color="#C5CCDA" scale={[3, 8, 1]} position={[6, 1, 2]} />
          <Lightformer form="circle" intensity={1.1} color="#FFFFFF" scale={[3, 3, 1]} position={[0, 2, 7]} />
        </group>
      </Environment>

      <HeroEnvironment
        charX={layout.charX}
        groundY={layout.groundY}
        centerY={layout.centerY}
        mobile={mobile}
        lowPower={lowPower}
        pointer={pointer}
        reduced={reduced}
      />

      <CharacterRig layout={layout} pointer={pointer} intro={intro} reduced={reduced} />

      {/* Only fires once Suspense (character texture / GLB) has resolved and a real frame exists. */}
      <ReadySignal onReady={onReady} />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Camera rig: subtle cursor drift, intro dolly-in + ScrollTrigger leave      */
/* -------------------------------------------------------------------------- */
function CameraRig({
  layout,
  pointer,
  intro,
  reduced,
  mobile,
}: {
  layout: SceneLayout;
  pointer: MutableRefObject<PointerRef>;
  intro: boolean;
  reduced: boolean;
  mobile: boolean;
}) {
  const { camera } = useThree();
  const progress = useRef(0);
  const leave = useRef(0);
  const leaveTarget = useRef(0);
  const look = useMemo(() => new THREE.Vector3(), []);

  // Cinematic scroll-away transition, coordinated with the next section sliding
  // in. GSAP ScrollTrigger only reports progress for the hero's own scroll
  // distance — normal scrolling is never pinned, hijacked or scrubbed.
  useEffect(() => {
    if (reduced) {
      leaveTarget.current = 0;
      leave.current = 0;
      return;
    }
    const hero = document.querySelector<HTMLElement>('.hero');
    if (!hero) return;
    const trigger = ScrollTrigger.create({
      trigger: hero,
      start: 'top top',
      end: 'bottom top',
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        leaveTarget.current = self.progress;
      },
      onLeave: () => {
        leaveTarget.current = 1;
      },
      onLeaveBack: () => {
        leaveTarget.current = 0;
      },
    });
    // Refresh once the preloader has unlocked scroll and layout is final.
    const refreshId = window.setTimeout(() => ScrollTrigger.refresh(), 300);
    return () => {
      window.clearTimeout(refreshId);
      trigger.kill();
    };
  }, [reduced]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (reduced) {
      progress.current = 1;
    } else if (intro) {
      progress.current = Math.min(1, progress.current + dt / 2.2);
    }
    const e = easeOutCubic(progress.current);

    // Damped separation progress keeps the move fluid even if the wheel or
    // Lenis delivers coarse scroll steps.
    const targetLeave = reduced ? 0 : leaveTarget.current;
    leave.current = THREE.MathUtils.damp(leave.current, targetLeave, 3.4, dt);
    if (Math.abs(leave.current - targetLeave) < 0.0002) leave.current = targetLeave;
    const p = THREE.MathUtils.clamp(leave.current, 0, 1);

    // Phones get a gentler move; reduced motion keeps the camera still.
    const reach = mobile ? 0.55 : 1;
    const drift = reduced ? 0 : 1;
    const px = reduced ? 0 : pointer.current.x;
    const py = reduced ? 0 : pointer.current.y;
    const introOffset = (1 - e) * Math.min(1.7, layout.camZ * 0.22);

    // Subtle mouse-responsive drift: horizontal + vertical, a few percent of the
    // frame at most so the character stays the central focus.
    const tx = layout.camX + px * 0.18 * reach + p * 0.24 * reach;
    const ty = layout.camY - py * 0.11 * reach + p * 0.44 * reach;
    // Scroll-away: camera pulls back while the character recedes from the frame.
    const tz = layout.camZ + introOffset + p * 1.5 * reach;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, tx, 2.6, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, ty, 2.6, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, tz, 2.2, dt);

    // Look target leans with the cursor and settles lower during the leave so the
    // character sinks gently as the next section arrives.
    look.set(
      layout.lookX + px * 0.055 * reach * drift - p * 0.12 * reach,
      layout.lookY - py * 0.04 * reach * drift - p * 0.06 * reach,
      0,
    );
    camera.lookAt(look);

    // Perspective widens a touch as the character recedes (gradual zoom change).
    const persp = camera as THREE.PerspectiveCamera;
    const fov = layout.fov + p * 3.2 * reach;
    if (Math.abs(persp.fov - fov) > 0.01) {
      persp.fov = fov;
      persp.updateProjectionMatrix();
    }
  });

  return null;
}

/* -------------------------------------------------------------------------- */
/*  Character rig: layout, intro entrance, rigged GLB or 2.5D illustration    */
/* -------------------------------------------------------------------------- */
class ModelErrorBoundary extends Component<{ fallback: ReactNode; onError?: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('[Hero] Custom 3D model failed to load — showing the 2.5D character fallback instead.', error);
    this.props.onError?.();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function CharacterRig({
  layout,
  pointer,
  intro,
  reduced,
}: {
  layout: SceneLayout;
  pointer: MutableRefObject<PointerRef>;
  intro: boolean;
  reduced: boolean;
}) {
  const rig = useRef<THREE.Group>(null!);
  const progress = useRef(0);
  const detected = useCharacterModel();

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (reduced) progress.current = 1;
    else if (intro) progress.current = Math.min(1, progress.current + dt / 2.1);
    const e = easeOutCubic(progress.current);
    const idle = reduced ? 0 : 1;
    const g = rig.current;

    g.position.x = THREE.MathUtils.damp(g.position.x, layout.charX, 4, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, layout.groundY - (1 - e) * 0.22, 4, dt);
    const targetScale = layout.scale * (0.95 + 0.05 * e);
    const nextScale = THREE.MathUtils.damp(g.scale.x, targetScale, 5, dt);
    g.scale.setScalar(nextScale);
    // Subtle entrance turn + barely-there idle rotation.
    g.rotation.y = (1 - e) * -0.5 + Math.sin(state.clock.elapsedTime * 0.42) * 0.010 * idle;
    g.rotation.x = pointer.current.y * 0.010 * idle;
  });

  const fallback = <Character2D pointer={pointer} reduced={reduced} />;

  return (
    <group
      ref={rig}
      position={[layout.charX, layout.groundY - (reduced ? 0 : 0.22), 0]}
      scale={layout.scale * (reduced ? 1 : 0.95)}
    >
      {detected === 'glb' ? (
        <ModelErrorBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <GltfCharacter url={CHARACTER_MODEL_URL} pointer={pointer} reduced={reduced} />
          </Suspense>
        </ModelErrorBoundary>
      ) : (
        fallback
      )}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Real readiness signal: fires once a few frames have been committed        */
/* -------------------------------------------------------------------------- */
function ReadySignal({ onReady }: { onReady: () => void }) {
  const done = useRef(false);
  useEffect(() => {
    let raf = 0;
    let frames = 0;
    const tick = () => {
      frames += 1;
      if (frames >= 3) {
        if (!done.current) {
          done.current = true;
          onReady();
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onReady]);
  return null;
}
