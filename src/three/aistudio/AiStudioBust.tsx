import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { buildBustMapsFromImage, type BustMaps } from './bustGeometry';
import {
  backdropFragmentShader,
  backdropVertexShader,
  bustFragmentShader,
  bustVertexShader,
} from './bustShaders';
import type { BustSettings } from './types';

export interface BustCanvasHandle {
  triggerBlink: () => void;
  captureSnapshot: () => void;
  toggleRecording: () => boolean;
}

interface BustCanvasProps {
  settings?: BustSettings;
  reduced?: boolean;
  onReady?: () => void;
  onRecordingChange?: (recording: boolean) => void;
}

const HERO_BUST_SETTINGS: BustSettings = {
  preset: 'subtle',
  playing: true,
  fps: 60,
  backdrop: 'studio',
  breathing: 1.0,
  headTurn: 1.0,
  hairWind: 0.4,
  rimLight: 0.72,
  blinkRate: 1.0,
};

const IMAGE_SRC = '/characters/arslan-ai-studio-character.png';
const IMAGE_W = 960;
const IMAGE_H = 1086;
const IMAGE_ASPECT = IMAGE_W / IMAGE_H;

/**
 * Visible character bounds inside the 960x1086 PNG, measured from the alpha
 * silhouette (normalized, top-left origin). The source image carries roughly
 * 3-9% transparent padding on every side, so the camera is fitted to these
 * bounds instead of the raw image plane.
 */
const CHAR_X0 = 0.0313;
const CHAR_X1 = 0.976;
const CHAR_Y0 = 0.0884;
const CHAR_Y1 = 0.9162;

const CHAR_WORLD_H = (CHAR_Y1 - CHAR_Y0) * 2; // 1.6556 world units (plane height = 2)
const CHAR_WORLD_ASPECT = ((CHAR_X1 - CHAR_X0) * IMAGE_W) / ((CHAR_Y1 - CHAR_Y0) * IMAGE_H);
const CHAR_WORLD_TOP = (0.5 - CHAR_Y0) * 2;

// Head + hair silhouette spans x 0.183..0.705 of the PNG. On phones the outer
// shoulders are allowed to bleed past the frame edges, but the hairstyle must
// stay fully visible.
const HAIR_SPAN_X0 = 0.183;
const HAIR_SPAN_X1 = 0.705;
const HAIR_WORLD_W = (HAIR_SPAN_X1 - HAIR_SPAN_X0) * 2 * IMAGE_ASPECT;
const HAIR_TO_CHAR_HEIGHT = HAIR_WORLD_W / CHAR_WORLD_H;
// Visual centre of the head (hair + face), used for the close-up phone crop.
const HEAD_FOCUS_X = 0.452;

/** Desktop framing: the visible character fills this much of the hero height. */
const DESKTOP_CHAR_HEIGHT = 0.92;
/** Character bottom runs slightly past the hero bottom, like the reference. */
const BOTTOM_OVERFLOW = 0.012;
/** Aspect-ratio cap so the side text columns stay clear on narrow desktop windows. */
const DESKTOP_MAX_WIDTH_FRACTION = 0.84;
/** Share of the phone width the hairstyle may occupy before the crop is capped. */
const PHONE_HAIR_FILL = 0.94;
/** Portrait tablets: big right-hand bust, hair kept clear of the left text. */
const TABLET_CHAR_HEIGHT = 0.9;
const TABLET_TEXT_GAP = 16;
const TABLET_RIGHT_GUTTER = 10;

const BREATH_PERIOD = 3.8;
const LOOP_DURATION = 4.0;

/** Smoothly evaluates natural slow blink envelope [0..1] given progress in [0..duration]. */
function evalBlinkEnvelope(t: number, duration: number): number {
  if (t < 0 || t >= duration) return 0;
  const closeDur = duration * 0.36;
  const holdDur = duration * 0.16;
  const openStart = closeDur + holdDur;

  if (t < closeDur) {
    // Ease-in-out closing
    const u = t / closeDur;
    return u * u * (3 - 2 * u);
  }
  if (t < openStart) {
    return 1;
  }
  // Gentle eased reopening
  const u = (t - openStart) / (duration - openStart);
  const eased = 1 - Math.pow(1 - u, 2.2);
  return 1 - eased;
}

export const BustCanvas = forwardRef<BustCanvasHandle, BustCanvasProps>(
  function BustCanvas({ settings = HERO_BUST_SETTINGS, reduced = false, onReady, onRecordingChange }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const settingsRef = useRef<BustSettings>(settings);
    settingsRef.current = settings;
    const reducedRef = useRef(reduced);
    reducedRef.current = reduced;
    const onReadyRef = useRef(onReady);
    onReadyRef.current = onReady;
    const readySentRef = useRef(false);

    const [loadError, setLoadError] = useState<string | null>(null);

    // Imperative hooks stored in refs so state changes never tear down WebGL
    const triggerBlinkRef = useRef<() => void>(() => {});
    const captureRef = useRef<() => void>(() => {});
    const toggleRecordRef = useRef<() => boolean>(() => false);
    const onRecordingChangeRef = useRef(onRecordingChange);
    onRecordingChangeRef.current = onRecordingChange;

    useImperativeHandle(ref, () => ({
      triggerBlink: () => triggerBlinkRef.current(),
      captureSnapshot: () => captureRef.current(),
      toggleRecording: () => toggleRecordRef.current(),
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      let disposed = false;
      let staticDirty = true;
      let stackedLayout = false;

      // Detect software WebGL (SwiftShader / llvmpipe / WARP) for frame pacing & cost only
      const isSoftwareGl = (() => {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      // Transparent clear so the CSS Midnight Violet hero gradient shows through;
      // the backdrop plane only adds restrained additive violet/blue glows.
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();

      // Portrait camera — FOV stays fixed; framing is driven by distance + look-at.
      const camera = new THREE.PerspectiveCamera(
        30,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.1,
        30
      );

      // Base framing (set by fitCamera) and damped live state.
      const baseCameraPosition = new THREE.Vector3();
      const baseLookAt = new THREE.Vector3();
      const cameraLookAt = new THREE.Vector3();
      const pointerTarget = new THREE.Vector2();
      const pointerSmooth = new THREE.Vector2();
      let scrollTarget = 0;
      let scrollSmooth = 0;

      /**
       * Computes the responsive portrait framing. The camera fits the visible
       * alpha silhouette (not the transparent image plane):
       *  • Desktop / landscape — character fills ~92% of the hero height,
       *    bottom edge runs just past the hero bottom, centred.
       *  • Portrait tablets — intro + domains stay as a left column; the bust
       *    fills most of the height on the right, its hair kept clear of the
       *    rendered headline and domains text.
       *  • Phones — bust pinned to the hero bottom below the headline block and
       *    behind the bottom icon row; a close-up crop with outer shoulders
       *    bleeding off the sides while the full head and hairstyle stay in frame.
       */
      const fitCamera = () => {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        const aspect = w / h;
        camera.aspect = aspect;

        const isPhone = w <= 767;
        const isPortraitTablet = !isPhone && w <= 1023 && aspect <= 1.0001;
        stackedLayout = isPhone || isPortraitTablet;

        let charHeightFrac: number;
        let xFocus: number;
        let tabletTextRight = 0;

        if (isPhone) {
          // Measure the real headline block so the crop fits the current font
          // metrics instead of guessing fixed fractions.
          let contentBottom = h * 0.24;
          const heroEl = container.closest('.hero');
          if (heroEl) {
            const cRect = container.getBoundingClientRect();
            const intro = heroEl.querySelector<HTMLElement>('.hero__intro');
            const domains = heroEl.querySelector<HTMLElement>('.hero__domains');
            for (const el of [intro, domains]) {
              if (!el) continue;
              const r = el.getBoundingClientRect();
              if (r.height > 0) contentBottom = Math.max(contentBottom, r.bottom - cRect.top);
            }
          }

          const topGap = Math.max(12, h * 0.03);
          const topY = Math.min(contentBottom + topGap, h * 0.5);
          const bottomY = h * (1 + BOTTOM_OVERFLOW);
          charHeightFrac = (bottomY - topY) / h;

          // Never crop the hairstyle on a phone: cap the crop by head width.
          // The outer shoulders are allowed to bleed off the frame edges.
          const hairLimit = (PHONE_HAIR_FILL * w) / (HAIR_TO_CHAR_HEIGHT * h);
          charHeightFrac = Math.min(charHeightFrac, hairLimit, 1.05);

          xFocus = HEAD_FOCUS_X;
        } else if (isPortraitTablet) {
          // Big bust to the right of the left text column. Fit the hairstyle in
          // the horizontal band that remains beside the rendered headline.
          tabletTextRight = w * 0.28;
          const heroEl = container.closest('.hero');
          if (heroEl) {
            const cRect = container.getBoundingClientRect();
            for (const el of heroEl.querySelectorAll<HTMLElement>('.hero__intro, .hero__domains')) {
              const r = el.getBoundingClientRect();
              if (r.height > 0) tabletTextRight = Math.max(tabletTextRight, r.right - cRect.left);
            }
          }
          const availHairW = Math.max(
            w * 0.3,
            w - tabletTextRight - TABLET_TEXT_GAP - TABLET_RIGHT_GUTTER
          );
          const hairLimit = availHairW / (HAIR_TO_CHAR_HEIGHT * h);
          charHeightFrac = Math.min(TABLET_CHAR_HEIGHT, hairLimit);
          xFocus = HEAD_FOCUS_X;
        } else {
          // Giant central bust; narrow aspect ratios get a width cap so the
          // side text columns never sit on top of the face or shoulders.
          charHeightFrac = Math.min(
            DESKTOP_CHAR_HEIGHT,
            (DESKTOP_MAX_WIDTH_FRACTION * aspect) / CHAR_WORLD_ASPECT
          );
          xFocus = (CHAR_X0 + CHAR_X1) / 2;
        }

        const topFrac = 1 + BOTTOM_OVERFLOW - charHeightFrac;

        // World-space camera solve. Image x/y -> plane local coordinates:
        //   worldX = (u - 0.5) * 2 * IMAGE_ASPECT,  worldY = (0.5 - v) * 2
        const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
        const viewH = CHAR_WORLD_H / charHeightFrac;
        const viewW = viewH * aspect;
        const dist = viewH / (2 * tanHalfFov);

        // For phones the focus point is the head centre (xFocus), not the
        // silhouette centre, which keeps the hairstyle centred in the crop.
        const focusWorldX = (xFocus - 0.5) * 2 * IMAGE_ASPECT;
        let camX = focusWorldX;
        if (isPortraitTablet) {
          // Place the head focus so the hair starts just right of the headline
          // and ends inside the right gutter.
          const hairHalfFrac = HAIR_WORLD_W / (2 * viewW);
          const desiredFx = (tabletTextRight + TABLET_TEXT_GAP) / w + hairHalfFrac;
          const maxFx = 1 - TABLET_RIGHT_GUTTER / w - hairHalfFrac;
          const screenFx = THREE.MathUtils.clamp(desiredFx, 0.5, Math.max(0.5, maxFx));
          camX = focusWorldX - (screenFx - 0.5) * viewW;
        }
        const camY = CHAR_WORLD_TOP - (0.5 - topFrac) * viewH;

        // The sculpted relief (up to ~0.42 world units toward the camera) makes
        // the front surface project slightly larger than the z=0 plane; a small
        // pull-back keeps the rendered silhouette at the requested height.
        const reliefPullback = 0.11;
        baseCameraPosition.set(camX, camY, dist + reliefPullback);
        baseLookAt.set(camX, camY, 0);

        camera.position.copy(baseCameraPosition);
        camera.lookAt(baseLookAt);
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        staticDirty = true;
      };
      fitCamera();

      // Mouse tracking and scroll progress drive the head, the camera drift and
      // the scroll-away transition. Coordinates are viewport-based so they stay
      // consistent while the hero scrolls.
      const onPointerMove = (event: PointerEvent) => {
        if (reducedRef.current || event.pointerType === 'touch' || !inView) return;
        const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = 1 - (event.clientY / Math.max(1, window.innerHeight)) * 2;
        pointerTarget.set(THREE.MathUtils.clamp(nx, -1, 1), THREE.MathUtils.clamp(ny, -1, 1));
      };
      const onPointerLeave = () => pointerTarget.set(0, 0);
      const onWindowBlur = () => pointerTarget.set(0, 0);
      const onScroll = () => {
        const rect = container.getBoundingClientRect();
        const heroH = Math.max(1, window.innerHeight);
        scrollTarget = reducedRef.current
          ? 0
          : THREE.MathUtils.clamp(-rect.top / heroH, 0, 1);
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.addEventListener('mouseleave', onPointerLeave, { passive: true });
      window.addEventListener('blur', onWindowBlur, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      onScroll();

      // Pause the simulation while the hero is completely off-screen so the
      // shader loop does not burn GPU time in the rest of the page.
      let inView = true;
      const visibilityObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          inView = entry.isIntersecting;
          if (!inView) pointerTarget.set(0, 0);
        },
        { threshold: 0.01 }
      );
      visibilityObserver.observe(container);

      // Subtle atmospheric studio backdrop plane behind the bust
      const backdropGeo = new THREE.PlaneGeometry(18, 12);
      const backdropMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uLoopPhase: { value: 0 },
          uNeonMix: { value: settingsRef.current.preset === 'neon' ? 1 : 0 },
          uIdleMix: { value: settingsRef.current.preset === 'idle' ? 1 : 0 },
          uRimStrength: { value: settingsRef.current.rimLight },
        },
        vertexShader: backdropVertexShader,
        fragmentShader: backdropFragmentShader,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const backdropMesh = new THREE.Mesh(backdropGeo, backdropMat);
      backdropMesh.position.set(0, -0.35, -2.2);
      backdropMesh.renderOrder = -1;
      scene.add(backdropMesh);

      // High-density bust mesh preserving exact PNG aspect ratio
      const bustGeo = new THREE.PlaneGeometry(2.0 * IMAGE_ASPECT, 2.0, 144, 162);
      const bustMat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: null },
          uKinematics: { value: null },
          uSurface: { value: null },
          uDetail: { value: null },
          uTime: { value: 0 },
          uLoopPhase: { value: 0 },
          uNeonMix: { value: settingsRef.current.preset === 'neon' ? 1 : 0 },
          uIdleMix: { value: settingsRef.current.preset === 'idle' ? 1 : 0 },
          uBreath: { value: 0 },
          uBreathStrength: { value: settingsRef.current.breathing },
          uHeadAngles: { value: new THREE.Vector3(0, 0, 0) },
          uHeadStrength: { value: settingsRef.current.headTurn },
          uHairWindStrength: { value: settingsRef.current.hairWind },
          uRimStrength: { value: settingsRef.current.rimLight },
          uBlink: { value: 0 },
          uImageSize: { value: new THREE.Vector2(IMAGE_W, IMAGE_H) },
        },
        vertexShader: bustVertexShader,
        fragmentShader: bustFragmentShader,
        transparent: true,
        depthTest: true,
        depthWrite: true,
      });
      const bustMesh = new THREE.Mesh(bustGeo, bustMat);
      bustMesh.visible = false;
      scene.add(bustMesh);

      let charTexture: THREE.Texture | null = null;
      let bustMaps: BustMaps | null = null;

      // Animation state (pre-allocated zero-GC)
      let animTime = 0;
      let lastWallTime = performance.now();
      let accumulator = 0;
      let frameId = 0;
      let contextLost = false;
      let lastReduced = false;
      const headAngles = new THREE.Vector3();
      let neonMix = settingsRef.current.preset === 'neon' ? 1 : 0;
      let idleMix = settingsRef.current.preset === 'idle' ? 1 : 0;

      // Natural, randomized blink scheduler.
      // blinks land every ~2.7-6.4s with occasional quick double-blinks.
      let nextBlinkAt = 1.8 + Math.random() * 1.6;
      let blinkElapsed = -1;
      let blinkDuration = 0.34;
      let doubleBlinkPending = false;
      let forceSingleBlink = false;

      const startBlink = (duration = 0.34, allowDouble = false) => {
        if (blinkElapsed >= 0) return;
        blinkElapsed = 0;
        blinkDuration = duration;
        doubleBlinkPending = allowDouble;
      };

      triggerBlinkRef.current = () => {
        startBlink(0.36, false);
      };
      if (import.meta.env.DEV) {
        (window as unknown as Record<string, unknown>).__bustHandle = {
          triggerBlink: () => triggerBlinkRef.current(),
        };
      }

      const applyBackdrop = (mode: BustSettings['backdrop']) => {
        if (mode === 'studio') {
          backdropMesh.visible = true;
          renderer.setClearColor(0x000000, 0);
        } else if (mode === 'black') {
          backdropMesh.visible = false;
          renderer.setClearColor(0x000000, 1);
        } else if (mode === 'white') {
          backdropMesh.visible = false;
          renderer.setClearColor(0xe9eaf2, 1);
        } else {
          backdropMesh.visible = false;
          renderer.setClearColor(0x000000, 0);
        }
      };

      const stepSimulation = (dt: number) => {
        const s = settingsRef.current;
        const compact = stackedLayout;

        // Smoothly cross-fade between Subtle, Neon, and Idle Loop visual states
        const targetNeon = s.preset === 'neon' ? 1 : 0;
        const targetIdle = s.preset === 'idle' ? 1 : 0;
        neonMix = THREE.MathUtils.damp(neonMix, targetNeon, 6.0, dt);
        idleMix = THREE.MathUtils.damp(idleMix, targetIdle, 6.0, dt);

        if (!s.playing) {
          bustMat.uniforms.uNeonMix.value = neonMix;
          bustMat.uniforms.uIdleMix.value = idleMix;
          backdropMat.uniforms.uNeonMix.value = neonMix;
          backdropMat.uniforms.uIdleMix.value = idleMix;
          return;
        }

        animTime += dt;
        const loopPhase = ((animTime % LOOP_DURATION) / LOOP_DURATION) * Math.PI * 2;

        // 1. Breathing: smooth asymmetric cycle (inhale ~45%, slower exhale),
        //    period 3.8s in Subtle/Neon; seamless 4s cosine in Idle Loop.
        const theta = (animTime / BREATH_PERIOD) * Math.PI * 2;
        const breath01 = 0.5 - 0.5 * Math.cos(theta + 0.36 * Math.sin(theta));
        const freeBreath = (breath01 - 0.5) * 2; // -1..1
        const loopBreath = -Math.cos(loopPhase); // -1..1
        const breathVal = THREE.MathUtils.lerp(freeBreath, loopBreath, idleMix);

        // 2. Head motion: gentle idle micro-turn + damped pointer follow.
        //    The pointer rotation is a localized 2.5D warp of the head region
        //    (see bustVertexShader) — not a rigged 3D neck.
        const subtleYaw =
          (Math.sin(animTime * 0.44) * 0.65 + Math.sin(animTime * 0.19 + 1.2) * 0.35) * 0.034;
        const subtlePitch =
          (Math.sin(animTime * 0.31 + 0.6) * 0.65 + Math.cos(animTime * 0.17) * 0.35) * 0.015;
        const subtleRoll =
          (Math.sin(animTime * 0.23 + 2.1) * 0.7 + Math.sin(animTime * 0.51) * 0.3) * 0.009;

        const neonYaw = Math.sin(animTime * 0.30) * 0.046;
        const neonPitch = Math.sin(animTime * 0.24 + 0.4) * 0.022 - 0.006;
        const neonRoll = Math.sin(animTime * 0.21 + 1.1) * 0.022 + 0.006;

        const idleYaw = Math.sin(loopPhase) * 0.02;
        const idlePitch = Math.sin(loopPhase - 0.4) * 0.013;
        const idleRoll = Math.sin(loopPhase) * 0.008;

        let yaw = THREE.MathUtils.lerp(subtleYaw, neonYaw, neonMix);
        let pitch = THREE.MathUtils.lerp(subtlePitch, neonPitch, neonMix);
        let roll = THREE.MathUtils.lerp(subtleRoll, neonRoll, neonMix);

        yaw = THREE.MathUtils.lerp(yaw, idleYaw, idleMix);
        pitch =
          THREE.MathUtils.lerp(pitch, idlePitch, idleMix) +
          breathVal * 0.004 * s.breathing;
        roll = THREE.MathUtils.lerp(roll, idleRoll, idleMix);

        const follow = reducedRef.current ? 0 : compact ? 0.6 : 1;
        yaw += pointerSmooth.x * 0.125 * follow;
        pitch += -pointerSmooth.y * 0.055 * follow;
        headAngles.set(pitch, yaw, roll);

        // 3. Blink: manual override works in any mode; Idle Loop blinks once per 4s loop.
        let blinkVal = 0;
        if (blinkElapsed >= 0) {
          blinkElapsed += dt;
          if (blinkElapsed >= blinkDuration) {
            blinkElapsed = -1;
            if (doubleBlinkPending) {
              doubleBlinkPending = false;
              forceSingleBlink = true;
              nextBlinkAt = animTime + 0.16;
            } else {
              const rate = Math.max(0.25, s.blinkRate);
              nextBlinkAt = animTime + (2.4 + Math.random() * 3.4) / rate;
            }
          }
          blinkVal = blinkElapsed >= 0 ? evalBlinkEnvelope(blinkElapsed, blinkDuration) : 0;
        } else if (s.blinkRate > 0.02) {
          if (s.preset === 'idle') {
            // Exactly one clean natural blink per seamless 4-second cycle
            blinkVal = evalBlinkEnvelope((animTime % LOOP_DURATION) - 2.4, 0.34);
          } else if (animTime >= nextBlinkAt) {
            const allowDouble = !forceSingleBlink && Math.random() < 0.14;
            forceSingleBlink = false;
            startBlink(0.3 + Math.random() * 0.1, allowDouble);
          }
        }

        // Damped cursor + scroll camera. Scroll pushes the camera back and
        // cranes up while the look-at follows part-way, so the bust recedes
        // and lags behind the native scroll on the way to the next section.
        pointerSmooth.lerp(pointerTarget, 1 - Math.exp(-dt * 3.6));
        scrollSmooth = THREE.MathUtils.damp(scrollSmooth, scrollTarget, 2.6, dt);

        const drift = compact ? 0.55 : 1;
        const sc = scrollSmooth;
        const scrollScale = compact ? 0.82 : 1;
        const px = pointerSmooth.x;
        const py = pointerSmooth.y;

        const targetCamX = baseCameraPosition.x + px * 0.085 * drift;
        const targetCamY =
          baseCameraPosition.y + py * 0.048 * drift + sc * 0.46 * scrollScale;
        const targetCamZ = baseCameraPosition.z + sc * 1.0 * scrollScale;

        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 3.0, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 3.0, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 2.6, dt);
        cameraLookAt.set(
          baseLookAt.x + px * 0.028 * drift,
          baseLookAt.y + py * 0.018 * drift + sc * 0.30 * scrollScale,
          0
        );
        camera.lookAt(cameraLookAt);

        bustMat.uniforms.uTime.value = animTime;
        bustMat.uniforms.uLoopPhase.value = loopPhase;
        bustMat.uniforms.uNeonMix.value = neonMix;
        bustMat.uniforms.uIdleMix.value = idleMix;
        bustMat.uniforms.uBreath.value = breathVal;
        bustMat.uniforms.uHeadAngles.value.copy(headAngles);
        bustMat.uniforms.uBlink.value = blinkVal;
        backdropMat.uniforms.uTime.value = animTime;
        backdropMat.uniforms.uLoopPhase.value = loopPhase;
        backdropMat.uniforms.uNeonMix.value = neonMix;
        backdropMat.uniforms.uIdleMix.value = idleMix;

        if (import.meta.env.DEV) {
          (window as unknown as Record<string, unknown>).__aistudioBust = {
            animTime,
            blink: blinkVal,
            blinkElapsed,
            breath: breathVal,
            pointer: [px, py],
            head: [headAngles.x, headAngles.y, headAngles.z],
            cam: [camera.position.x, camera.position.y, camera.position.z],
            baseCam: [baseCameraPosition.x, baseCameraPosition.y, baseCameraPosition.z],
            lookAt: [cameraLookAt.x, cameraLookAt.y, cameraLookAt.z],
            scroll: scrollSmooth,
            stacked: compact,
            nextBlinkAt,
            reduced: reducedRef.current,
          };
        }
      };

      // Static pose for prefers-reduced-motion: no idle loop, no pointer or
      // scroll camera, just the framed portrait.
      const applyStaticPose = () => {
        pointerSmooth.set(0, 0);
        scrollSmooth = 0;
        headAngles.set(0, 0, 0);
        camera.position.copy(baseCameraPosition);
        camera.lookAt(baseLookAt);
        bustMat.uniforms.uTime.value = 0;
        bustMat.uniforms.uLoopPhase.value = 0;
        bustMat.uniforms.uBreath.value = 0;
        bustMat.uniforms.uBlink.value = 0;
        bustMat.uniforms.uHeadAngles.value.copy(headAngles);
        bustMat.uniforms.uNeonMix.value = settingsRef.current.preset === 'neon' ? 1 : 0;
        bustMat.uniforms.uIdleMix.value = settingsRef.current.preset === 'idle' ? 1 : 0;
        backdropMat.uniforms.uTime.value = 0;
        backdropMat.uniforms.uLoopPhase.value = 0;
        backdropMat.uniforms.uNeonMix.value = bustMat.uniforms.uNeonMix.value;
        backdropMat.uniforms.uIdleMix.value = bustMat.uniforms.uIdleMix.value;
      };

      const syncUniforms = () => {
        const s = settingsRef.current;
        bustMat.uniforms.uBreathStrength.value = s.breathing;
        bustMat.uniforms.uHeadStrength.value = s.headTurn;
        bustMat.uniforms.uHairWindStrength.value = s.hairWind * (stackedLayout ? 0.75 : 1);
        bustMat.uniforms.uRimStrength.value = s.rimLight;
        backdropMat.uniforms.uRimStrength.value = s.rimLight;
        applyBackdrop(s.backdrop);
      };

      const renderFrame = () => {
        if (disposed || contextLost) return;
        syncUniforms();
        renderer.render(scene, camera);
      };

      // Export PNG snapshot
      captureRef.current = () => {
        renderFrame();
        const link = document.createElement('a');
        link.download = 'cyberpunk-bust-frame.png';
        link.href = renderer.domElement.toDataURL('image/png');
        link.click();
      };

      // Real 24fps WebM video recording via MediaRecorder (auto-loops 4s cleanly in Idle Loop mode)
      let recorder: MediaRecorder | null = null;
      let chunks: Blob[] = [];
      let isRecording = false;
      let autoStopTimer = 0;

      const stopRecording = () => {
        if (autoStopTimer) {
          window.clearTimeout(autoStopTimer);
          autoStopTimer = 0;
        }
        if (recorder && recorder.state !== 'inactive') {
          recorder.stop();
        }
        isRecording = false;
        onRecordingChangeRef.current?.(false);
      };

      toggleRecordRef.current = () => {
        if (isRecording) {
          stopRecording();
          return false;
        }
        try {
          const s = settingsRef.current;
          const fps = s.fps;
          // Align seamless loop recordings cleanly to cycle start
          if (s.preset === 'idle') {
            animTime = 0;
          }
          const stream = renderer.domElement.captureStream(fps);
          const preferredTypes = [
            'video/webm;codecs=vp9',
            'video/webm;codecs=vp8',
            'video/webm',
          ];
          const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
          recorder = new MediaRecorder(
            stream,
            mimeType ? { mimeType, videoBitsPerSecond: 6_000_000 } : undefined
          );
          chunks = [];
          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) chunks.push(ev.data);
          };
          const presetTag = s.preset;
          recorder.onstop = () => {
            const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `cyberpunk-bust-${presetTag}-${fps}fps.webm`;
            a.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 5000);
          };
          recorder.start();
          isRecording = true;
          onRecordingChangeRef.current?.(true);
          if (s.preset === 'idle') {
            autoStopTimer = window.setTimeout(() => {
              stopRecording();
            }, LOOP_DURATION * 1000);
          }
          return true;
        } catch {
          isRecording = false;
          onRecordingChangeRef.current?.(false);
          return false;
        }
      };

      // Software-WebGL-safe frame scheduler
      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
        gl.flush();
        if (!sync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const poll = () => {
          if (disposed) {
            gl.deleteSync(sync);
            return;
          }
          const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const scheduleNext = () => {
        if (disposed) return;
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      const tick = () => {
        if (disposed || contextLost) return;
        const now = performance.now();
        const wallDt = Math.min(0.1, Math.max(0, (now - lastWallTime) / 1000));
        lastWallTime = now;

        // Respect prefers-reduced-motion live: hold a single static frame and
        // only redraw when the layout or scene state changes.
        const isReduced = reducedRef.current;
        if (isReduced !== lastReduced) {
          lastReduced = isReduced;
          staticDirty = true;
        }
        if (isReduced) {
          if (staticDirty) {
            applyStaticPose();
            renderFrame();
            staticDirty = false;
          }
          scheduleNext();
          return;
        }

        // Hero fully off-screen: keep the loop idle until it scrolls back in.
        if (!inView && !isRecording) {
          scheduleNext();
          return;
        }

        const targetFps = settingsRef.current.fps;
        const frameInterval = 1 / targetFps;

        if (targetFps === 24) {
          // Exact smooth 24fps film cadence
          accumulator += wallDt;
          if (accumulator >= frameInterval) {
            const steps = Math.min(3, Math.floor(accumulator / frameInterval));
            accumulator -= steps * frameInterval;
            // Also ensure manual blink updates cleanly even while paused
            if (!settingsRef.current.playing && blinkElapsed >= 0) {
              blinkElapsed += steps * frameInterval;
              if (blinkElapsed >= blinkDuration) blinkElapsed = -1;
              bustMat.uniforms.uBlink.value =
                blinkElapsed >= 0 ? evalBlinkEnvelope(blinkElapsed, blinkDuration) : 0;
            } else {
              stepSimulation(steps * frameInterval);
            }
            renderFrame();
          }
        } else {
          if (!settingsRef.current.playing && blinkElapsed >= 0) {
            blinkElapsed += wallDt;
            if (blinkElapsed >= blinkDuration) blinkElapsed = -1;
            bustMat.uniforms.uBlink.value =
              blinkElapsed >= 0 ? evalBlinkEnvelope(blinkElapsed, blinkDuration) : 0;
          } else {
            stepSimulation(wallDt);
          }
          renderFrame();
        }

        scheduleNext();
      };

      // Handle context loss gracefully
      const onContextLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
      };
      const onContextRestored = () => {
        contextLost = false;
        lastWallTime = performance.now();
        renderFrame();
        scheduleNext();
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      // Resize observer — refit the responsive framing whenever the hero resizes.
      const resizeObserver = new ResizeObserver(() => {
        if (disposed) return;
        fitCamera();
        if (reducedRef.current) {
          applyStaticPose();
          renderFrame();
          staticDirty = false;
        }
      });
      resizeObserver.observe(container);

      // Fonts can settle after the hero mounts (headline metrics drive the
      // stacked crop on phones), so refit once web fonts are ready.
      document.fonts?.ready
        .then(() => {
          if (disposed) return;
          fitCamera();
          if (reducedRef.current) {
            applyStaticPose();
            renderFrame();
            staticDirty = false;
          }
        })
        .catch(() => {});

      // Load the exact provided PNG without modification
      const loader = new THREE.TextureLoader();
      loader.load(
        IMAGE_SRC,
        (tex) => {
          if (disposed) {
            tex.dispose();
            return;
          }
          // Keep NoColorSpace so ShaderMaterial preserves bit-exact original PNG colors
          tex.colorSpace = THREE.NoColorSpace;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.needsUpdate = true;
          charTexture = tex;

          try {
            bustMaps = buildBustMapsFromImage(tex.image as HTMLImageElement);
          } catch (err) {
            setLoadError(
              err instanceof Error ? err.message : 'Unable to prepare bust animation maps.'
            );
            return;
          }

          bustMat.uniforms.uMap.value = charTexture;
          bustMat.uniforms.uKinematics.value = bustMaps.kinematicsMap;
          bustMat.uniforms.uSurface.value = bustMaps.surfaceMap;
          bustMat.uniforms.uDetail.value = bustMaps.detailMap;
          bustMesh.visible = true;
          staticDirty = true;

          if (!readySentRef.current) {
            readySentRef.current = true;
            onReadyRef.current?.();
          }

          if (!isSoftwareGl) {
            renderer.compile(scene, camera);
          }
          lastWallTime = performance.now();
          renderFrame();
          scheduleNext();
        },
        undefined,
        () => {
          if (!disposed) {
            setLoadError('Failed to load the character PNG asset.');
            if (!readySentRef.current) { readySentRef.current = true; onReadyRef.current?.(); }
          }
        }
      );

      return () => {
        disposed = true;
        stopRecording();
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        visibilityObserver.disconnect();
        window.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('mouseleave', onPointerLeave);
        window.removeEventListener('blur', onWindowBlur);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        bustGeo.dispose();
        bustMat.dispose();
        backdropGeo.dispose();
        backdropMat.dispose();
        charTexture?.dispose();
        bustMaps?.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    return (
      <div className="aistudio-bust relative w-full h-full overflow-hidden">
        <div ref={mountRef} className="aistudio-bust__mount w-full h-full" />
        {loadError && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0B0D19] p-6">
            <div className="max-w-sm text-center">
              <img
                src={IMAGE_SRC}
                alt="Arslan Khan AI Studio character portrait"
                className="mx-auto max-h-[82vh] w-auto object-contain"
              />
              <p className="mt-4 text-sm text-slate-300">{loadError}</p>
            </div>
          </div>
        )}
      </div>
    );
  }
);
