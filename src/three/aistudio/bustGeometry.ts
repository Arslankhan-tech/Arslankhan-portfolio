import * as THREE from 'three';

export interface BustMaps {
  /**
   * RGBA Float-like Uint8 DataTexture (flipY = false, indexed in top-left UV space):
   * R = 3D bust depth height (0..255)
   * G = head micro-turn kinematic weight (0..255)
   * B = breathing displacement weight (0..255)
   * A = hair wispy wind displacement weight (0..255)
   */
  kinematicsMap: THREE.DataTexture;
  /**
   * RGBA Uint8 DataTexture (flipY = false, indexed in top-left UV space):
   * R = Sobel leather/edge normal X (128 = 0)
   * G = Sobel leather/edge normal Y (128 = 0)
   * B = collar & shoulder rim reflection mask (0..255)
   * A = existing purple/cyan LED trim & glasses lens sheen mask (0..255)
   */
  surfaceMap: THREE.DataTexture;
  /**
   * RGBA Uint8 DataTexture (flipY = false, indexed in top-left UV space):
   * R = outer silhouette proximity mask (0..255)
   * G = jacket LED emissive mask (0..255)
   * B = glasses lens sheen mask (0..255)
   * A = glasses frame protection mask (0..255)
   */
  detailMap: THREE.DataTexture;
  dispose: () => void;
}

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/**
 * Separable box blur (fast 2-pass) to eliminate jagged mask edges and
 * guarantee buttery smooth 3D vertex deformation and lighting falloff.
 */
function blurChannel(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  const win = radius * 2 + 1;

  for (let y = 0; y < h; y++) {
    let sum = 0;
    const row = y * w;
    for (let dx = -radius; dx <= radius; dx++) {
      const cx = dx < 0 ? 0 : dx >= w ? w - 1 : dx;
      sum += src[row + cx];
    }
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / win;
      const xOut = x - radius < 0 ? 0 : x - radius;
      const xIn = x + radius + 1 >= w ? w - 1 : x + radius + 1;
      sum += src[row + xIn] - src[row + xOut];
    }
  }

  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let dy = -radius; dy <= radius; dy++) {
      const cy = dy < 0 ? 0 : dy >= h ? h - 1 : dy;
      sum += tmp[cy * w + x];
    }
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = sum / win;
      const yOut = y - radius < 0 ? 0 : y - radius;
      const yIn = y + radius + 1 >= h ? h - 1 : y + radius + 1;
      sum += tmp[yIn * w + x] - tmp[yOut * w + x];
    }
  }
  return dst;
}

/**
 * Computes analytical 3D bust height, kinematic animation weights, Sobel normals,
 * hair wind masks, and rim/LED masks directly from the loaded character PNG.
 * All coordinates are normalized to the exact 960x1086 image landmarks.
 */
export function buildBustMapsFromImage(image: HTMLImageElement): BustMaps {
  const W = 240;
  const H = 272;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Could not initialize 2D context for bust map synthesis.');
  }
  ctx.drawImage(image, 0, 0, W, H);
  const rgba = ctx.getImageData(0, 0, W, H).data;

  const count = W * H;
  const alpha = new Float32Array(count);
  const lum = new Float32Array(count);
  const depth = new Float32Array(count);
  const headWeight = new Float32Array(count);
  const breathWeight = new Float32Array(count);
  const hairWind = new Float32Array(count);
  const rimMask = new Float32Array(count);
  const ledMask = new Float32Array(count);
  const lensMask = new Float32Array(count);
  const frameMask = new Float32Array(count);
  const edgeProx = new Float32Array(count);

  // First pass: extract alpha, luminance, and semantic pixel detectors
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const p = i * 4;
      const r = rgba[p] / 255;
      const g = rgba[p + 1] / 255;
      const b = rgba[p + 2] / 255;
      const a = rgba[p + 3] / 255;
      alpha[i] = a;
      lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    }
  }

  // Soft eroded silhouette for accurate inward edge-distance rim glow
  const alphaBlurSmall = blurChannel(alpha, W, H, 3);
  const alphaBlurWide = blurChannel(alpha, W, H, 9);

  // Measured landmarks in top-left normalized UV space (image 960 x 1086):
  // Face center x = 0.458, Hair top y = 0.088, Hairline y = 0.290
  // Left eye center = (0.384, 0.401), Right eye center = (0.533, 0.400)
  // Glasses lens span: left x 0.317..0.433, right x 0.483..0.600, y 0.381..0.458
  // Chin/goatee y = 0.597, Neck center y = 0.625, Collar top y = 0.50..0.55
  // Shoulders y = 0.63..0.915, Bust bottom cut y = 0.915
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1);
      const i = y * W + x;
      const p = i * 4;
      const r = rgba[p] / 255;
      const g = rgba[p + 1] / 255;
      const b = rgba[p + 2] / 255;
      const a = alpha[i];
      const l = lum[i];

      // --- 1. Analytical 3D Bust Depth Field ---
      // Head dome (centered on face x=0.458, y=0.365)
      const hx = (u - 0.458) / 0.185;
      const hy = (v - 0.365) / 0.245;
      const hRad = hx * hx + hy * hy;
      const headDome = Math.max(0, 1 - hRad);
      let d = 0.56 * Math.pow(headDome, 0.65);

      // Hair crown extra volume (especially the sweeping wave on viewer's left)
      const hairX = (u - 0.43) / 0.26;
      const hairY = (v - 0.22) / 0.18;
      const hairCrown = Math.max(0, 1 - (hairX * hairX + hairY * hairY));
      d += 0.20 * Math.pow(hairCrown, 0.75);

      // Subtle sculpted nose bridge & tip relief for authentic 3D micro-turn parallax
      const nx = (u - 0.458) / 0.036;
      const ny = (v - 0.455) / 0.062;
      const nose = Math.exp(-(nx * nx * 1.4 + ny * ny * 1.1));
      const nTipX = (u - 0.458) / 0.024;
      const nTipY = (v - 0.474) / 0.022;
      const noseTip = Math.exp(-(nTipX * nTipX + nTipY * nTipY));
      d += 0.15 * nose + 0.09 * noseTip;

      // Recessed eye sockets beneath raised glasses frames
      const leX = (u - 0.384) / 0.042;
      const leY = (v - 0.402) / 0.024;
      const reX = (u - 0.533) / 0.042;
      const reY = (v - 0.401) / 0.024;
      const socket = Math.exp(-(leX * leX + leY * leY)) + Math.exp(-(reX * reX + reY * reY));
      d -= 0.06 * socket;

      // Subtle chin/cheek projection
      const chX = (u - 0.458) / 0.075;
      const chY = (v - 0.545) / 0.055;
      d += 0.10 * Math.exp(-(chX * chX + chY * chY));

      // Ears sit slightly recessed behind cheekbones
      const earL = Math.exp(-(((u - 0.295) / 0.03) ** 2 + ((v - 0.415) / 0.06) ** 2));
      const earR = Math.exp(-(((u - 0.625) / 0.03) ** 2 + ((v - 0.415) / 0.06) ** 2));
      d -= 0.10 * (earL + earR);

      // Glasses lenses gently float in front of the eyes/brow
      const glL = smoothstep(0.312, 0.328, u) * (1 - smoothstep(0.422, 0.438, u))
                * smoothstep(0.376, 0.388, v) * (1 - smoothstep(0.448, 0.464, v));
      const glR = smoothstep(0.478, 0.494, u) * (1 - smoothstep(0.588, 0.604, u))
                * smoothstep(0.376, 0.388, v) * (1 - smoothstep(0.448, 0.464, v));
      const bridge = smoothstep(0.430, 0.440, u) * (1 - smoothstep(0.476, 0.486, u))
                   * smoothstep(0.382, 0.390, v) * (1 - smoothstep(0.410, 0.420, v));
      const glassesZone = clamp01(Math.max(glL, glR, bridge));
      d += 0.10 * glassesZone;

      // Neck column recessed behind standing collar
      const neckX = (u - 0.458) / 0.11;
      const neckY = (v - 0.635) / 0.11;
      const neckZone = Math.exp(-(neckX * neckX + neckY * neckY));
      d = d * (1 - 0.35 * neckZone) + 0.18 * neckZone;

      // High standing jacket collar wrapping forward around neck
      const colL = Math.exp(-(((u - 0.295) / 0.065) ** 2 + ((v - 0.595) / 0.085) ** 2));
      const colR = Math.exp(-(((u - 0.618) / 0.065) ** 2 + ((v - 0.565) / 0.095) ** 2));
      d += 0.28 * (colL + colR);

      // Torso & shoulders (broad convex barrel tapering toward sleeves)
      const chestBand = smoothstep(0.56, 0.72, v) * (1 - smoothstep(0.95, 1.0, v));
      const tx = (u - 0.475) / 0.46;
      const chestCurve = Math.max(0, 1 - tx * tx);
      d = Math.max(d, chestBand * (0.20 + 0.38 * Math.pow(chestCurve, 0.62)));

      depth[i] = clamp01(d);

      // --- 2. Head Micro-Turn Kinematic Weight ---
      // 1.0 across entire head, hair, glasses, face, jaw, goatee.
      // Smoothly tapers to 0.0 across neck and standing collar so jacket never warps with head.
      const chinCurveY = 0.575 + 0.042 * Math.exp(-(((u - 0.458) / 0.115) ** 2));
      const aboveCollar = 1 - smoothstep(chinCurveY - 0.025, chinCurveY + 0.065, v);
      // Exclude the outer raised jacket collar tips (left x<0.315, right x>0.605 below y=0.49)
      const collarExcludeL = smoothstep(0.49, 0.535, v) * (1 - smoothstep(0.285, 0.335, u));
      const collarExcludeR = smoothstep(0.49, 0.535, v) * smoothstep(0.580, 0.628, u);
      headWeight[i] = clamp01(aboveCollar * (1 - Math.max(collarExcludeL, collarExcludeR)));

      // --- 3. Breathing Displacement Weight ---
      // Smoothly moves chest, shoulders, collar, with very subtle bottom pin = 0
      const bottomPin = 1 - smoothstep(0.84, 0.925, v);
      const torsoBreath = smoothstep(0.52, 0.69, v) * bottomPin;
      const centerChestBoost = 0.65 + 0.35 * Math.exp(-(((u - 0.47) / 0.28) ** 2));
      // Soft faint rise transferred up into head so breathing feels connected
      const subtleHeadLift = 0.18 * (1 - smoothstep(0.52, 0.62, v)) * smoothstep(0.08, 0.16, v);
      breathWeight[i] = clamp01(Math.max(torsoBreath * centerChestBoost, subtleHeadLift));

      // --- 4. Soft Hair Wind Mask (stray tips & wavy outer locks only) ---
      // Detects dark bluish-slate hair above/around the face while excluding skin & forehead
      const isDarkHairTone = l < 0.30 && b >= r * 0.95;
      const inUpperHair = (1 - smoothstep(0.295, 0.345, v)) * smoothstep(0.075, 0.11, v);
      // Outer side locks & sweeping crest (left x<0.325 or right x>0.590 down to y=0.39)
      const sideLockL = (1 - smoothstep(0.275, 0.340, u)) * (1 - smoothstep(0.355, 0.405, v)) * smoothstep(0.14, 0.20, v);
      const sideLockR = smoothstep(0.575, 0.640, u) * (1 - smoothstep(0.355, 0.405, v)) * smoothstep(0.14, 0.20, v);
      // Iconic sweeping front bang tips on left forehead edge
      const leftBang = smoothstep(0.255, 0.300, u) * (1 - smoothstep(0.355, 0.395, u))
                     * smoothstep(0.220, 0.260, v) * (1 - smoothstep(0.335, 0.365, v));
      const hairRegion = clamp01(Math.max(inUpperHair, sideLockL, sideLockR, leftBang * 0.72));
      // Emphasize outer silhouette tips using inverse blurred alpha
      const outerTipBoost = clamp01((1.0 - alphaBlurWide[i]) * 2.1 + 0.12);
      // Keep roots anchored & protect eyebrows/glasses strictly (v < 0.365 unless outer edge)
      const eyebrowProtect = 1 - smoothstep(0.345, 0.372, v) * smoothstep(0.29, 0.33, u) * (1 - smoothstep(0.60, 0.64, u));
      hairWind[i] = clamp01(hairRegion * (isDarkHairTone ? 1.0 : 0.25) * outerTipBoost * eyebrowProtect * a);

      // --- 5. Edge Proximity & Collar/Shoulder Rim Mask ---
      // Peaks strictly inside the character near outer alpha edges and upper shoulder slopes
      const innerEdge = clamp01((alphaBlurSmall[i] - alphaBlurWide[i] * 0.68) * 3.0) * smoothstep(0.15, 0.6, a);
      const silhouetteEdge = clamp01((1.0 - alphaBlurWide[i]) * 2.35) * smoothstep(0.12, 0.55, a);
      edgeProx[i] = clamp01(Math.max(innerEdge * 0.6, silhouetteEdge));

      // Rim reflections focused on jacket collar, shoulders, sleeves (and very gently top hair wave)
      const jacketZone = smoothstep(0.495, 0.575, v) * (1 - smoothstep(0.89, 0.93, v));
      // Exclude warm skin of neck & face from neon rim tint
      const isSkin = r > g * 1.12 && r > b * 1.18 && l > 0.22;
      const isJacketDark = l < 0.44 && !isSkin;
      // Stronger on outer collar walls & shoulder top slopes
      const collarHighlight = smoothstep(0.495, 0.555, v) * (1 - smoothstep(0.665, 0.725, v))
                            * (Math.abs(u - 0.46) > 0.13 ? 1.0 : 0.15);
      const shoulderArc = smoothstep(0.58, 0.68, v) * (1 - smoothstep(0.84, 0.90, v))
                        * smoothstep(0.12, 0.32, Math.abs(u - 0.47));
      const hairRim = (1 - smoothstep(0.28, 0.37, v)) * silhouetteEdge * 0.45;
      rimMask[i] = clamp01(
        Math.max(
          jacketZone * (isJacketDark ? 1.0 : 0.08) * (0.28 + 0.72 * Math.max(shoulderArc, collarHighlight)),
          hairRim
        ) * a
      );

      // --- 6. Existing Jacket Purple & Cyan LED Trim Detector ---
      const inCollarShoulder = smoothstep(0.50, 0.535, v) * (1 - smoothstep(0.86, 0.91, v));
      const purpleLed = clamp01(((b - g) - 0.12) * 5.0) * clamp01(((r - g) - 0.04) * 5.0) * smoothstep(0.42, 0.65, b);
      const cyanLed = clamp01(((g - r) - 0.06) * 5.5) * clamp01(((b - r) - 0.10) * 5.0) * smoothstep(0.32, 0.55, b);
      ledMask[i] = clamp01(Math.max(purpleLed, cyanLed) * inCollarShoulder * a);

      // --- 7. Glasses Lens Sheen Mask (inside navy frames, excluding outer edges) ---
      const lensL = smoothstep(0.322, 0.338, u) * (1 - smoothstep(0.422, 0.436, u))
                  * smoothstep(0.386, 0.398, v) * (1 - smoothstep(0.448, 0.460, v));
      const lensR = smoothstep(0.484, 0.498, u) * (1 - smoothstep(0.584, 0.598, u))
                  * smoothstep(0.386, 0.398, v) * (1 - smoothstep(0.448, 0.460, v));
      lensMask[i] = clamp01(Math.max(lensL, lensR) * a);

      // --- 8. Glasses Frame Protection Mask ---
      // Explicitly marks the outer navy glasses rim & bridge while leaving inner eye openings free to blink
      const inLeftEyeOpen = ((u - 0.384) / 0.036) ** 2 + ((v - 0.401) / 0.0155) ** 2 < 1.0;
      const inRightEyeOpen = ((u - 0.535) / 0.036) ** 2 + ((v - 0.400) / 0.0155) ** 2 < 1.0;
      const insideAperture = inLeftEyeOpen || inRightEyeOpen;
      const frameBand = glassesZone * (insideAperture ? 0.0 : 1.0) * (1 - smoothstep(0.20, 0.32, l)) * (b >= r * 0.96 ? 1.0 : 0.4);
      frameMask[i] = clamp01(frameBand);
    }
  }

  // Smooth the kinematic channels so vertex motion is silky and free of stepping artifacts
  const smoothDepth = blurChannel(depth, W, H, 5);
  const smoothHead = blurChannel(headWeight, W, H, 4);
  const smoothBreath = blurChannel(breathWeight, W, H, 6);
  const smoothHair = blurChannel(hairWind, W, H, 3);
  const smoothRim = blurChannel(rimMask, W, H, 2);
  const smoothLed = blurChannel(ledMask, W, H, 1);

  // Pack DataTextures
  const kinData = new Uint8Array(count * 4);
  const surfData = new Uint8Array(count * 4);
  const detData = new Uint8Array(count * 4);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const p = i * 4;

      // Kinematics texture
      kinData[p] = Math.round(clamp01(smoothDepth[i]) * 255);
      kinData[p + 1] = Math.round(clamp01(smoothHead[i]) * 255);
      kinData[p + 2] = Math.round(clamp01(smoothBreath[i]) * 255);
      kinData[p + 3] = Math.round(clamp01(smoothHair[i]) * 255);

      // Sobel luminance + depth normals for crisp leather rim highlights
      const xm = x > 0 ? x - 1 : 0;
      const xp = x < W - 1 ? x + 1 : W - 1;
      const ym = y > 0 ? y - 1 : 0;
      const yp = y < H - 1 ? y + 1 : H - 1;

      const gxLum = (lum[ym * W + xp] + 2 * lum[y * W + xp] + lum[yp * W + xp])
                  - (lum[ym * W + xm] + 2 * lum[y * W + xm] + lum[yp * W + xm]);
      const gyLum = (lum[yp * W + xm] + 2 * lum[yp * W + x] + lum[yp * W + xp])
                  - (lum[ym * W + xm] + 2 * lum[ym * W + x] + lum[ym * W + xp]);

      const gxA = (alpha[ym * W + xp] + 2 * alpha[y * W + xp] + alpha[yp * W + xp])
                - (alpha[ym * W + xm] + 2 * alpha[y * W + xm] + alpha[yp * W + xm]);
      const gyA = (alpha[yp * W + xm] + 2 * alpha[yp * W + x] + alpha[yp * W + xp])
                - (alpha[ym * W + xm] + 2 * alpha[ym * W + x] + alpha[ym * W + xp]);

      // Combine subtle fabric/leather shading normal with strong alpha silhouette normal
      let nx = -(gxLum * 1.9 + gxA * 2.1);
      let ny = (gyLum * 1.9 + gyA * 2.1); // flip Y for standard +Y up normal
      const nz = 1.0;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen;
      ny /= nLen;

      surfData[p] = Math.round(clamp01(nx * 0.5 + 0.5) * 255);
      surfData[p + 1] = Math.round(clamp01(ny * 0.5 + 0.5) * 255);
      surfData[p + 2] = Math.round(clamp01(smoothRim[i]) * 255);
      surfData[p + 3] = Math.round(clamp01(alpha[i]) * 255);

      detData[p] = Math.round(clamp01(edgeProx[i]) * 255);
      detData[p + 1] = Math.round(clamp01(smoothLed[i]) * 255);
      detData[p + 2] = Math.round(clamp01(lensMask[i]) * 255);
      detData[p + 3] = Math.round(clamp01(frameMask[i]) * 255);
    }
  }

  const makeTex = (data: Uint8Array): THREE.DataTexture => {
    const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
    tex.flipY = false; // top-left matches top-left normalized pUv = (vUv.x, 1.0 - vUv.y)
    tex.colorSpace = THREE.NoColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  };

  const kinematicsMap = makeTex(kinData);
  const surfaceMap = makeTex(surfData);
  const detailMap = makeTex(detData);

  return {
    kinematicsMap,
    surfaceMap,
    detailMap,
    dispose: () => {
      kinematicsMap.dispose();
      surfaceMap.dispose();
      detailMap.dispose();
    },
  };
}
