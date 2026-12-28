import * as THREE from 'three';

let glowTexture: THREE.CanvasTexture | null = null;

/** Soft radial glow sprite used for particles, halos and light bloom backdrops. */
export function getGlowTexture(): THREE.CanvasTexture {
  if (glowTexture) return glowTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  glowTexture = new THREE.CanvasTexture(canvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  glowTexture.needsUpdate = true;
  return glowTexture;
}

/** HDR-ish colours (linear values > 1) that feed the selective bloom pass. */
export const HDR = {
  blue: new THREE.Color('#5f7bff').multiplyScalar(2.6),
  purple: new THREE.Color('#a46bff').multiplyScalar(2.6),
  cyan: new THREE.Color('#7ad0ff').multiplyScalar(2.0),
  softBlue: new THREE.Color('#3a48cc').multiplyScalar(1.4),
  softPurple: new THREE.Color('#6b3fc9').multiplyScalar(1.3),
};
