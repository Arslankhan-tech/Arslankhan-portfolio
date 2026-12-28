import { useEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { PointerRef } from './types';

/**
 * 2.5D CHARACTER FALLBACK (temporary until the rigged GLB is supplied)
 * ---------------------------------------------------------------------------
 * Uses the supplied anime character illustration (background removed) inside
 * the 3D scene as a layered "2.5D" cutout:
 *   • a soft silver rim halo sits behind the cutout
 *   • the character art itself stays fully opaque in its original blue/purple
 *     palette — only the lighting around it follows the Titanium Silver theme
 *   • pointer-driven parallax tilt and a barely-there hover give the idle some
 *     life without ever scaling the whole cutout
 *
 * HONEST LIMITATIONS — a flat illustration has no skeleton and no facial rig:
 *   • no eye blinking is animated here (the cutout has no eyelids/morph targets)
 *   • no chest/spine breathing is faked by squashing or stretching the art
 *   • no true head / neck bones exist; the whole plate simply turns slightly
 * Actual blinking, skeletal breathing and neck/head tracking switch on
 * automatically once `public/models/character.glb` is supplied. See
 * public/models/README.md for the rigging specification.
 */
export const CHARACTER_IMAGE_URL = '/references/anime-character-cutout.webp';

const CHAR_HEIGHT = 3.5;
/** width / height of the trimmed cutout (682 × 2014). */
const CHAR_ASPECT = 682 / 2014;
const CHAR_WIDTH = CHAR_HEIGHT * CHAR_ASPECT;

interface Character2DProps {
  pointer: MutableRefObject<PointerRef>;
  reduced?: boolean;
}

export function Character2D({ pointer, reduced = false }: Character2DProps) {
  const texture = useTexture(CHARACTER_IMAGE_URL);
  const rig = useRef<THREE.Group>(null!);
  const inner = useRef<THREE.Group>(null!);

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
  }, [texture]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    // Reduced motion: everything eases back to a still, neutral pose.
    const idle = reduced ? 0 : 1;
    const px = pointer.current.x;
    const py = pointer.current.y;

    // 2.5D parallax: the cutout plate turns gently toward the cursor.
    const g = rig.current;
    g.rotation.y = THREE.MathUtils.damp(
      g.rotation.y,
      (px * 0.17 + Math.sin(t * 0.42) * 0.022) * idle,
      3.2,
      dt,
    );
    g.rotation.x = THREE.MathUtils.damp(
      g.rotation.x,
      (-py * 0.07 + Math.sin(t * 0.68 + 0.4) * 0.009) * idle,
      3.2,
      dt,
    );
    g.rotation.z = Math.sin(t * 0.5) * 0.005 * idle;
    g.position.x = THREE.MathUtils.damp(g.position.x, px * 0.05 * idle, 3.2, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, px * -0.03 * idle, 3.2, dt);

    // Quiet idle hover (position only — the cutout is never scaled/distorted).
    inner.current.position.y = Math.sin(t * 1.32) * 0.014 * idle;
  });

  return (
    <group ref={rig}>
      <group ref={inner}>
        {/* soft Titanium Silver rim halo behind the illustration (character colours untouched) */}
        <mesh position={[0, CHAR_HEIGHT / 2, -0.06]} scale={[1.035, 1.008, 1]}>
          <planeGeometry args={[CHAR_WIDTH, CHAR_HEIGHT]} />
          <meshBasicMaterial
            map={texture}
            color="#7186B8"
            transparent
            opacity={0.38}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        {/* the character cutout — original art, fully opaque */}
        <mesh position={[0, CHAR_HEIGHT / 2, 0]} renderOrder={2}>
          <planeGeometry args={[CHAR_WIDTH, CHAR_HEIGHT]} />
          <meshBasicMaterial
            map={texture}
            transparent
            alphaTest={0.04}
            depthWrite={false}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}
