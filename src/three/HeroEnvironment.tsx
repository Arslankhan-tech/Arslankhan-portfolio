import { useMemo, useRef } from 'react';
import type { MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getGlowTexture } from './textures';
import type { PointerRef } from './types';

interface HeroEnvironmentProps {
  charX: number;
  groundY: number;
  /** World-space Y of the character's vertical centre. */
  centerY: number;
  mobile: boolean;
  lowPower: boolean;
  pointer: MutableRefObject<PointerRef>;
  reduced: boolean;
}

/**
 * Minimal cinematic environment for the hero — Titanium Silver.
 *
 * Only three things exist in the scene besides the character:
 *   1. restrained neutral lighting (silver key, soft titanium rim, cool fill),
 *   2. one soft silver backlight behind the character,
 *   3. a quiet pool of light under the feet and a handful of slow silver dust motes.
 *
 * No neon rings, floating shards, grids, pillars or laser bars — the character
 * carries the composition.
 */
export function HeroEnvironment({
  charX,
  groundY,
  centerY,
  mobile,
  lowPower,
  pointer,
  reduced,
}: HeroEnvironmentProps) {
  return (
    <>
      {/* ============================== LIGHTING ============================== */}
      <ambientLight intensity={0.46} color="#C5CCDA" />
      <hemisphereLight args={['#E9EAF2', '#25283D', 0.7]} />
      <directionalLight position={[-3.6, 5.4, 6]} intensity={2.1} color="#FFFFFF" />
      <directionalLight position={[4.6, 2.8, -4]} intensity={1.6} color="#C5CCDA" />
      <pointLight
        position={[charX - 2.1, centerY + 0.6, 2.6]}
        intensity={12}
        distance={11}
        decay={2}
        color="#7186B8"
      />

      {/* ============================== BACKLIGHT ============================== */}
      <Backlight
        charX={charX}
        centerY={centerY}
        mobile={mobile}
        pointer={pointer}
        reduced={reduced}
      />

      {/* ============================== FLOOR LIGHT POOL ============================== */}
      <FloorLight charX={charX} groundY={groundY} mobile={mobile} lowPower={lowPower} />

      {/* ============================== DUST ============================== */}
      <Dust
        count={lowPower ? 14 : mobile ? 26 : 44}
        centerY={centerY}
        reduced={reduced}
        opacity={mobile ? 0.3 : 0.38}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Backlight — one soft silver halo + a lighter inner breath behind character */
/* -------------------------------------------------------------------------- */
function Backlight({
  charX,
  centerY,
  mobile,
  pointer,
  reduced,
}: {
  charX: number;
  centerY: number;
  mobile: boolean;
  pointer: MutableRefObject<PointerRef>;
  reduced: boolean;
}) {
  const tex = useMemo(getGlowTexture, []);
  const group = useRef<THREE.Group>(null!);
  const inner = useRef<THREE.Sprite>(null!);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const idle = reduced ? 0.15 : 1;
    group.current.position.x = THREE.MathUtils.damp(
      group.current.position.x,
      charX + pointer.current.x * 0.09 * idle,
      2.4,
      dt,
    );
    group.current.position.y = THREE.MathUtils.damp(
      group.current.position.y,
      centerY - pointer.current.y * 0.05 * idle,
      2.4,
      dt,
    );
    const mat = inner.current.material as THREE.SpriteMaterial;
    mat.opacity = 0.16 + Math.sin(state.clock.elapsedTime * 0.75) * 0.022 * idle;
  });

  return (
    <group ref={group} position={[charX, centerY, 0]}>
      {/* wide, low-opacity silver glow */}
      <sprite position={[0, 0.1, -3.4]} scale={[mobile ? 4.8 : 6.8, mobile ? 5.6 : 7.8, 1]}>
        <spriteMaterial
          map={tex}
          color="#7186B8"
          transparent
          opacity={0.34}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
      {/* tighter breath of light around the upper body */}
      <sprite ref={inner} position={[0, 0.45, -3.0]} scale={[mobile ? 2.8 : 3.8, mobile ? 3.1 : 4.2, 1]}>
        <spriteMaterial
          map={tex}
          color="#C5CCDA"
          transparent
          opacity={0.16}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Floor light pool — grounds the character with a soft silver reflection    */
/* -------------------------------------------------------------------------- */
function FloorLight({
  charX,
  groundY,
  mobile,
  lowPower,
}: {
  charX: number;
  groundY: number;
  mobile: boolean;
  lowPower: boolean;
}) {
  const tex = useMemo(getGlowTexture, []);
  return (
    <group position={[charX, groundY - 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <planeGeometry args={[mobile ? 4.6 : 6.0, mobile ? 2.8 : 3.6]} />
        <meshBasicMaterial
          map={tex}
          color="#7186B8"
          transparent
          opacity={lowPower ? 0.24 : 0.3}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {!lowPower && (
        <mesh position={[0, 0.01, 0]}>
          <planeGeometry args={[mobile ? 2.4 : 3.2, mobile ? 1.4 : 1.8]} />
          <meshBasicMaterial
            map={tex}
            color="#C5CCDA"
            transparent
            opacity={0.16}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Dust — a few slow, tiny silver motes far behind the character             */
/* -------------------------------------------------------------------------- */
function Dust({
  count,
  centerY,
  reduced,
  opacity,
}: {
  count: number;
  centerY: number;
  reduced: boolean;
  opacity: number;
}) {
  const ref = useRef<THREE.Points>(null!);
  const tex = useMemo(getGlowTexture, []);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    // Deterministic pseudo-random generator keeps the dust stable between renders.
    let s = 9301 + 49297;
    const rand = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * 12.5;
      arr[i * 3 + 1] = centerY + (rand() - 0.5) * 6.2;
      // Kept behind the character plane so dust never distracts from the art.
      arr[i * 3 + 2] = -4.6 + rand() * 3.4;
    }
    return arr;
  }, [count, centerY]);

  useFrame((state, delta) => {
    if (reduced) return;
    const dt = Math.min(delta, 0.05);
    ref.current.rotation.y += dt * 0.007;
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.18) * 0.06;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={tex}
        color="#C5CCDA"
        size={0.042}
        sizeAttenuation
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}
