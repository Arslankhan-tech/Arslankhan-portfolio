export const bustVertexShader = /* glsl */ `
  uniform sampler2D uKinematics;
  uniform float uTime;
  uniform float uLoopPhase; // 0..2PI for seamless 4s idle loop
  uniform float uIdleMix;
  uniform float uBreath;
  uniform float uBreathStrength;
  uniform vec3 uHeadAngles; // x = pitch, y = yaw, z = roll (radians)
  uniform float uHeadStrength;
  uniform float uHairWindStrength;
  uniform vec2 uImageSize;

  varying vec2 vUv;
  varying vec2 vPUv;
  varying vec3 vViewPos;
  varying float vHairSway;
  varying float vDepth;
  varying float vHeadWeight;

  void main() {
    vUv = uv;
    // Top-left UV coordinate matching our measured 960x1086 PNG layout & DataTextures
    vec2 pUv = vec2(uv.x, 1.0 - uv.y);
    vPUv = pUv;

    vec4 kin = texture2D(uKinematics, pUv);
    float depth = kin.r;
    float headW = kin.g;
    float breathW = kin.b;
    float hairW = kin.a;

    vDepth = depth;
    vHeadWeight = headW;

    vec3 pos = position;

    // 1. Sculpt real 3D relief along Z from our analytical bust heightmap
    float zRelief = depth * 0.42;
    pos.z += zRelief;

    // 2. Gentle 3D micro-turn of the head around the neck base pivot
    // Neck pivot in local plane space (image center is 0,0; plane height = 2.0, width = 2 * aspect)
    float aspect = uImageSize.x / uImageSize.y;
    vec3 pivot = vec3((0.458 - 0.5) * 2.0 * aspect, (0.5 - 0.565) * 2.0, 0.09);

    vec3 angles = uHeadAngles * uHeadStrength * headW;
    vec3 rel = pos - pivot;

    // Yaw around Y
    float cy = cos(angles.y);
    float sy = sin(angles.y);
    rel = vec3(
      rel.x * cy + rel.z * sy,
      rel.y,
      -rel.x * sy + rel.z * cy
    );

    // Pitch around X
    float cx = cos(angles.x);
    float sx = sin(angles.x);
    rel = vec3(
      rel.x,
      rel.y * cx - rel.z * sx,
      rel.y * sx + rel.z * cx
    );

    // Subtle roll around Z
    float cz = cos(angles.z);
    float sz = sin(angles.z);
    rel = vec3(
      rel.x * cz - rel.y * sz,
      rel.x * sz + rel.y * cz,
      rel.z
    );

    pos = pivot + rel;

    // 3. Subtle natural breathing (uBreath is a -1..1 signal): the chest and
    //    shoulders lift, expand sideways and push gently forward while the
    //    bottom edge stays pinned by the breathing weight map.
    float b = uBreath * uBreathStrength * breathW;
    pos.y += b * 0.013;
    pos.z += b * 0.026;
    // Slight lateral ribcage expansion on inhale
    float xFromCenter = pos.x - (0.47 - 0.5) * 2.0 * aspect;
    pos.x += xFromCenter * b * 0.011;

    // 4. Soft wind moving stray hair strands (seamlessly periodic in Idle Loop mode)
    float gustA = sin(uTime * 1.15 - pUv.x * 5.2 - pUv.y * 2.4);
    float gustB = sin(uTime * 2.05 + pUv.x * 8.4 - pUv.y * 4.8) * 0.45;
    float gustEnv = 0.65 + 0.35 * sin(uTime * 0.42);
    float freeSway = (gustA + gustB) * gustEnv;
    float loopSway = sin(uLoopPhase - pUv.x * 3.8) * 0.72 + sin(uLoopPhase * 2.0 + pUv.y * 2.6) * 0.22;
    float sway = mix(freeSway, loopSway, uIdleMix) * hairW * uHairWindStrength;
    vHairSway = sway;

    float flutter = mix(sin(uTime * 1.6 + pUv.x * 7.0), sin(uLoopPhase + pUv.x * 5.0), uIdleMix);
    pos.x += sway * 0.0135;
    pos.y += sway * 0.0045 + flutter * 0.0025 * hairW * uHairWindStrength;
    pos.z += sway * 0.008;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const bustFragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform sampler2D uSurface;
  uniform sampler2D uDetail;
  uniform float uTime;
  uniform float uLoopPhase;
  uniform float uNeonMix;
  uniform float uIdleMix;
  uniform float uBlink;
  uniform float uRimStrength;
  uniform float uHairWindStrength;
  uniform vec2 uImageSize;
  uniform vec3 uHeadAngles;

  varying vec2 vUv;
  varying vec2 vPUv;
  varying vec3 vViewPos;
  varying float vHairSway;
  varying float vDepth;
  varying float vHeadWeight;

  // Evaluates eyelid closure for one almond-shaped eye behind the glasses.
  // Returns vec3(lidCoverage, lashEdge, creaseShadow) in [0..1].
  vec3 evalEyeBlink(vec2 px, vec2 center, vec2 radii, float tilt, float blink) {
    if (blink <= 0.001) return vec3(0.0);

    // Rotate into eye-local frame to match the character's slight natural head tilt
    vec2 d = px - center;
    float ct = cos(tilt);
    float st = sin(tilt);
    vec2 lp = vec2(d.x * ct - d.y * st, d.x * st + d.y * ct);

    float nx = lp.x / radii.x;
    if (abs(nx) >= 1.02) return vec3(0.0);

    // Almond contour: smooth cosine arch meeting cleanly at inner & outer eye corners
    float arch = pow(max(0.0, 1.0 - nx * nx), 0.72);

    // Open upper and lower eyelid Y curves (negative Y = UP in top-left pixel coords)
    float openTopY = -radii.y * 1.12 * arch;
    float openBotY =  radii.y * 0.86 * arch;

    // Natural human blink curve: upper lid drops ~78%, lower lid rises ~22%
    float meetY = mix(openTopY, openBotY, 0.76);
    float curTopY = mix(openTopY, meetY, blink);
    float curBotY = mix(openBotY, meetY, blink * 0.96);

    // Inside full open eye socket envelope (slightly padded above so lid transition is seamless)
    float inHoriz = 1.0 - smoothstep(0.86, 1.0, abs(nx));
    float upperSocketBound = smoothstep(openTopY - 6.0, openTopY - 0.5, lp.y);
    float lowerSocketBound = 1.0 - smoothstep(openBotY + 0.5, openBotY + 3.5, lp.y);
    float socketMask = inHoriz * upperSocketBound * lowerSocketBound;

    // Upper eyelid skin sweeps downward covering everything above curTopY inside the socket
    float upperLid = socketMask * (1.0 - smoothstep(curTopY - 1.2, curTopY + 1.0, lp.y));
    // Lower eyelid rises softly from below
    float lowerLid = socketMask * smoothstep(curBotY - 1.0, curBotY + 1.2, lp.y);

    // Soft feathered coverage strictly over the open aperture
    float lidCoverage = clamp(max(upperLid, lowerLid), 0.0, 1.0);

    // Crisp dark curved upper eyelash ridge riding the closing eyelid edge
    float lashDist = abs(lp.y - curTopY);
    float lashStrength = smoothstep(0.08, 0.55, blink);
    float lashEdge = inHoriz * (1.0 - smoothstep(0.6, 2.5, lashDist)) * lashStrength * (1.0 - smoothstep(openBotY + 0.5, openBotY + 2.8, lp.y));

    // Faint crease shadow just above the closing lid + gentle soft shadow cast over the eye below
    float crease = inHoriz * (1.0 - smoothstep(0.0, 4.5, abs(lp.y - (curTopY - 4.2)))) * blink * 0.42 * upperSocketBound;
    float castShadow = socketMask * smoothstep(curTopY, curTopY + 5.5, lp.y) * (1.0 - smoothstep(curTopY + 5.5, curTopY + 11.0, lp.y)) * (1.0 - lidCoverage) * blink * 0.25;

    return vec3(lidCoverage, lashEdge, crease + castShadow);
  }

  void main() {
    vec2 pUv = vPUv;

    // Subtle micro-UV strand drift strictly inside wispy outer hair tips (never touches face/glasses)
    float uvRipple = mix(sin(uTime * 1.9 + pUv.x * 16.0), sin(uLoopPhase + pUv.x * 12.0), uIdleMix);
    vec2 uvOffset = vec2(
      vHairSway * 0.0022,
      uvRipple * vHairSway * 0.0008
    );
    vec2 sampleUv = clamp(vUv - vec2(uvOffset.x, -uvOffset.y), 0.001, 0.999);
    vec4 tex = texture2D(uMap, sampleUv);

    if (tex.a < 0.01) discard;

    vec4 surf = texture2D(uSurface, pUv);
    vec4 det = texture2D(uDetail, pUv);

    float rimMask = surf.b;
    float edgeProx = det.r;
    float ledMask = det.g;
    float lensMask = det.b;
    float frameMask = det.a;

    vec3 color = tex.rgb;
    float lum = dot(color, vec3(0.299, 0.587, 0.114));

    // =========================================================================
    // 1. OCCASIONAL SLOW BLINK BEHIND GLASSES (pixel-exact to PNG anatomy)
    // =========================================================================
    if (uBlink > 0.001) {
      vec2 px = pUv * uImageSize;

      // Measured directly from image_ffc27cc1.png (960x1086):
      // Left eye: center (369, 435.5), half-width 31px, lid arch 11.5px, slight inner slope
      vec3 leftB = evalEyeBlink(px, vec2(368.5, 435.5), vec2(31.5, 11.2), 0.065, uBlink);
      // Right eye: center (513, 434.5), half-width 31.5px, lid arch 11.5px, symmetric tilt
      vec3 rightB = evalEyeBlink(px, vec2(513.5, 434.5), vec2(31.5, 11.2), -0.055, uBlink);

      float lidCov = max(leftB.x, rightB.x);
      float lash = max(leftB.y, rightB.y);
      float shadowAmt = max(leftB.z, rightB.z);

      // Protect the exact dark navy glasses top bar & outer rims so blinks stay strictly BEHIND glasses
      // while allowing the dark pupils inside the eye openings to close cleanly
      float isOuterRimX = step(px.x, 333.0) + step(404.0, px.x) * step(px.x, 477.0) + step(548.0, px.x);
      float belowTopBar = smoothstep(420.5, 424.0, px.y);
      float isGlassesFrame = clamp(max(frameMask * 0.9, clamp(isOuterRimX, 0.0, 1.0)), 0.0, 1.0);
      float behindGlasses = belowTopBar * (1.0 - isGlassesFrame * 0.95);

      lidCov *= behindGlasses;
      lash *= behindGlasses;
      shadowAmt *= behindGlasses;

      if (lidCov > 0.001 || lash > 0.001 || shadowAmt > 0.001) {
        // Sample real skin color directly beneath each eye so lighting gradient matches perfectly
        float sampleY = (px.x < 440.0 ? 454.0 : 453.0) / uImageSize.y;
        vec2 lowerSkinUv = vec2(vUv.x, 1.0 - sampleY);
        vec3 skinBase = texture2D(uMap, lowerSkinUv).rgb;

        // Sample slightly outward cheek tone for smooth horizontal warmth continuity
        vec2 cheekUv = vec2(
          clamp(vUv.x + (px.x < 440.0 ? 0.012 : -0.012), 0.01, 0.99),
          1.0 - (457.0 / uImageSize.y)
        );
        vec3 skinWarm = texture2D(uMap, cheekUv).rgb;
        vec3 eyelidColor = mix(skinBase, skinWarm, 0.35);

        // Subtle anatomical eyelid shading: slightly shadowed beneath glasses top bar & warm ridge over eyeball
        float lidHeightGrad = smoothstep(422.0, 441.0, px.y);
        float eyeballDome = exp(-pow((px.y - 436.0) / 10.0, 2.0));
        vec3 shadedLid = eyelidColor * mix(0.56, 0.96, lidHeightGrad);
        // Subtle soft warm tint from skin translucency behind the thin upper lid
        shadedLid += vec3(0.032, 0.014, 0.018) * eyeballDome * uBlink;
        // Subtle cool tint from being slightly behind the tinted glasses lens
        shadedLid *= vec3(0.95, 0.94, 0.99);

        color = mix(color, shadedLid, lidCov);
        // Apply eyelid crease & cast shadow
        color *= (1.0 - shadowAmt * 0.48);
        // Crisp dark curved upper lash line sweeping down with the lid
        vec3 lashColor = vec3(0.035, 0.032, 0.045);
        color = mix(color, lashColor, lash * 0.92);
      }
    }

    // =========================================================================
    // 2. OPTICAL SHEEN & NEON SWEEPS ON GLASSES LENSES
    // =========================================================================
    if (lensMask > 0.01) {
      float isBehindFrame = 1.0 - smoothstep(0.08, 0.16, lum) * frameMask;
      float sweepOffset = mix(sin(uTime * 0.55) * 0.06, sin(uLoopPhase) * 0.03, uIdleMix);
      float sweepPos = 0.42 + uHeadAngles.y * 1.45 + sweepOffset;
      float diag = (pUv.x * 0.85 + pUv.y * 0.52) - sweepPos;
      float sheen = exp(-pow(diag * 26.0, 2.0)) * mix(0.055, 0.15, uNeonMix);
      vec3 lensTint = mix(vec3(0.65, 0.56, 0.94), vec3(0.49, 0.60, 0.86), smoothstep(0.42, 0.52, pUv.x));
      color += lensTint * sheen * lensMask * isBehindFrame;

      // Secondary crisp neon volumetric lens sweep (Neon preset only)
      if (uNeonMix > 0.01) {
        float neonSweep = fract(uTime * 0.22) * 1.35 - 0.18;
        float d1 = (pUv.x * 0.92 + pUv.y * 0.45) - (0.35 + neonSweep * 0.55);
        float d2 = (pUv.x * 0.92 - pUv.y * 0.40) - (0.12 + (1.0 - neonSweep) * 0.55);
        float barP = exp(-pow(d1 * 34.0, 2.0)) * 0.20;
        float barC = exp(-pow(d2 * 38.0, 2.0)) * 0.18;
        color += (vec3(0.56, 0.44, 0.90) * barP + vec3(0.30, 0.52, 0.86) * barC) * uNeonMix * lensMask * isBehindFrame;
      }
    }

    // =========================================================================
    // 3. RIM REFLECTIONS, VOLUMETRIC SWEEPS & LED EDGE GLOW
    // =========================================================================
    vec3 surfN = normalize(vec3((surf.rg * 2.0 - 1.0), 0.72));
    surfN.x -= uHeadAngles.y * 1.2 * vHeadWeight;
    surfN = normalize(surfN);

    vec3 viewDir = normalize(vViewPos);

    float phaseP = mix(sin(uTime * 0.48), sin(uLoopPhase) * 0.3, uIdleMix);
    float phaseC = mix(cos(uTime * 0.42 + 0.7), cos(uLoopPhase) * 0.3, uIdleMix);

    vec3 purpleDir = normalize(vec3(-0.78 + phaseP * 0.28, 0.48 + cos(uTime * 0.37) * 0.22 * (1.0 - uIdleMix), 0.42));
    vec3 cyanDir   = normalize(vec3( 0.82 + phaseC * 0.26, 0.44 + sin(uTime * 0.33) * 0.24 * (1.0 - uIdleMix), 0.40));

    float wrapP = max(0.0, dot(surfN, purpleDir));
    float wrapC = max(0.0, dot(surfN, cyanDir));

    float fresnel = pow(clamp(1.0 - max(dot(surfN, viewDir), 0.0), 0.0, 1.0), 1.85);
    float leatherSpec = pow(clamp(wrapP, 0.0, 1.0), 3.2) * (0.28 + 0.72 * edgeProx);
    float cyanSpec    = pow(clamp(wrapC, 0.0, 1.0), 3.2) * (0.28 + 0.72 * edgeProx);

    float waveP = mix(0.55 + 0.45 * sin(uTime * 0.68 - pUv.y * 7.5 + pUv.x * 3.0), 0.92 + 0.08 * sin(uLoopPhase), uIdleMix);
    float waveC = mix(0.55 + 0.45 * sin(uTime * 0.62 - pUv.y * 6.8 - pUv.x * 3.4 + 1.8), 0.88, uIdleMix);

    vec3 purpleColor = vec3(0.61, 0.47, 0.89);
    vec3 cyanColor   = vec3(0.44, 0.54, 0.80);

    // Subtle mode: faint purple-cyan cross-fade. Idle mode: consistent crisp purple LED edge glow!
    float sideP = mix(smoothstep(0.68, 0.16, pUv.x) * 0.75 + 0.25, 1.0, uIdleMix);
    float sideC = mix(smoothstep(0.26, 0.82, pUv.x) * 0.75 + 0.25, 0.18, uIdleMix);

    vec3 rimAdd = vec3(0.0);
    rimAdd += purpleColor * (fresnel * 0.52 + leatherSpec * 0.75) * waveP * sideP;
    rimAdd += cyanColor   * (fresnel * 0.48 + cyanSpec * 0.72)    * waveC * sideC;

    // Idle Loop adds a razor-crisp consistent purple silhouette edge halo for game HUD readability
    float idleEdge = pow(edgeProx, 1.45) * uIdleMix;
    rimAdd += purpleColor * idleEdge * 0.62;

    float darkLeatherGain = 1.0 - smoothstep(0.32, 0.72, lum);
    float rimGain = mix(0.42, 0.64, uNeonMix);
    color += rimAdd * rimMask * darkLeatherGain * rimGain * uRimStrength;

    // Volumetric neon light bands sweeping across the matte black jacket (Neon preset)
    if (uNeonMix > 0.01) {
      float sweepBandP = exp(-pow(((pUv.x * 0.75 + pUv.y * 0.35) - (0.35 + sin(uTime * 0.52) * 0.42)) * 5.2, 2.0));
      float sweepBandC = exp(-pow(((pUv.x * 0.75 - pUv.y * 0.30) - (0.28 + cos(uTime * 0.46) * 0.42)) * 5.6, 2.0));
      float jacketSweepMask = rimMask * darkLeatherGain * smoothstep(0.48, 0.58, pUv.y);
      color += (purpleColor * sweepBandP * 0.24 + cyanColor * sweepBandC * 0.22) * jacketSweepMask * uNeonMix * uRimStrength;
    }

    // Softly breathe the existing baked purple & cyan LED trim strips on jacket collar & shoulders
    if (ledMask > 0.01) {
      float ledPulse = mix(
        0.78 + 0.22 * sin(uTime * 1.15 + pUv.x * 4.5),
        0.92 + 0.08 * sin(uLoopPhase),
        uIdleMix
      );
      float ledBoost = mix(0.26, 0.52, max(uNeonMix, uIdleMix * 0.8));
      color += color * ledMask * ledPulse * ledBoost * uRimStrength;
    }

    gl_FragColor = vec4(color, tex.a);
  }
`;

export const backdropVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const backdropFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uLoopPhase;
  uniform float uNeonMix;
  uniform float uIdleMix;
  uniform float uRimStrength;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv - vec2(0.5, 0.44);
    p.x *= 1.35;

    // Additive atmosphere only — the hero's Midnight Violet gradient lives in CSS
    // (linear-gradient(110deg, #211A41 0%, #172342 55%, #101729 100%)).
    float tAnim = mix(uTime * 0.35, 0.0, uIdleMix);

    vec2 pCenter = vec2(-0.26 + sin(tAnim) * 0.05, 0.04 + cos(tAnim * 0.8) * 0.03);
    vec2 cCenter = vec2( 0.28 + cos(tAnim * 0.9) * 0.05, 0.02 + sin(tAnim * 0.74) * 0.03);

    float pGlow = exp(-dot(p - pCenter, p - pCenter) * mix(4.8, 3.6, uNeonMix));
    float cGlow = exp(-dot(p - cCenter, p - cCenter) * mix(4.8, 3.6, uNeonMix));
    float idleHalo = exp(-dot(p, p) * 5.2) * uIdleMix;
    float vignette = 1.0 - smoothstep(0.25, 1.15, length(p * 1.1));

    float rimGain = 0.45 + 0.55 * clamp(uRimStrength, 0.0, 1.4);
    vec3 col = vec3(0.0);
    // Restrained cinematic violet (left) and steel-blue (right) lighting.
    col += vec3(0.115, 0.080, 0.215) * pGlow * rimGain * mix(0.85, 1.15, uNeonMix) * (1.0 - uIdleMix * 0.35);
    col += vec3(0.050, 0.090, 0.170) * cGlow * rimGain * mix(0.85, 1.15, uNeonMix) * (1.0 - uIdleMix * 0.8);
    col += vec3(0.060, 0.055, 0.110) * idleHalo * (0.85 + 0.15 * sin(uLoopPhase)) * rimGain;

    // Very soft diagonal light shafts (Neon preset only)
    if (uNeonMix > 0.01) {
      float shaftP = exp(-pow((p.x + p.y * 0.55 + 0.22 - sin(uTime * 0.42) * 0.18) * 4.2, 2.0));
      float shaftC = exp(-pow((p.x - p.y * 0.55 - 0.22 + cos(uTime * 0.38) * 0.18) * 4.2, 2.0));
      col += (vec3(0.10, 0.075, 0.18) * shaftP + vec3(0.05, 0.08, 0.14) * shaftC) * uNeonMix * rimGain;
    }

    col *= mix(0.55, 1.0, vignette);
    gl_FragColor = vec4(col, 1.0);
  }
`;
