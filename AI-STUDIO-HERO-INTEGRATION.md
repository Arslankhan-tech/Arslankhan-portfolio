# Google AI Studio character integration

The current portfolio Hero uses the character and shader animation project that was exported from Google AI Studio.

## What was integrated

- Exact character PNG: `public/characters/arslan-ai-studio-character.png`
- Image-derived depth and semantic maps: `src/three/aistudio/bustGeometry.ts`
- Character and atmospheric shaders: `src/three/aistudio/bustShaders.ts`
- Three.js character canvas: `src/three/aistudio/AiStudioBust.tsx`
- Hero wrapper: `src/three/aistudio/AIStudioHeroScene.tsx`

The previous GLB hero renderer is no longer used. The existing `public/models/character.glb` is retained as an unused backup.

## Color system — Midnight Violet

The site palette is derived from the character's own colors (dark navy hair, violet eyes, black/graphite jacket, blue reflective details, purple highlights) and lives in `:root` in `src/index.css`:

| Token group | Values |
| --- | --- |
| Darks | `--midnight: #0B0D19`, `--deep-navy: #171A32`, `--graphite: #25283D` |
| Character accents | `--violet: #7665AF`, `--lavender: #A18AE4`, `--steel-blue: #7186B8` |
| Lights | `--silver: #C5CCDA`, `--ice-white: #E9EAF2`, `--pure-white: #FFFFFF` |
| Semantic surfaces / text | `--background-primary/secondary`, `--surface-dark/light`, `--text-primary/secondary-dark/light`, `--accent-primary/secondary`, `--border-dark/light` |

The character PNG/model is untouched by the theme — only its environment and UI around it changed. All animations (breathing, blink, hair, head-follow, camera drift, scroll transition) are unchanged.

Section application via tone classes (color-only; never layout or motion):

| Section | Tone class | Surface |
| --- | --- | --- |
| Preloader | component CSS | Midnight `#0B0D19` with violet / steel-blue glow, lavender-silver progress effects |
| Hero | component CSS + additive shader glows | exact `linear-gradient(110deg, #211A41 0%, #172342 55%, #101729 100%)`; the WebGL canvas is transparent and its backdrop plane only adds restrained additive violet/blue light |
| About | `tone-light` | Ice White `#E9EAF2`, dark navy type, graphite profile card |
| Tech Stack | `tone-navy` | Deep Navy `#171A32`, floating brand-colored technology icons |
| Software Development | `tone-light` (`showcase--blue`) | Ice White with steel-blue accents |
| Game Development | `tone-midnight` (`showcase--violet`) | Midnight with violet glow |
| Cybersecurity | `tone-graphite` | Graphite `#25283D` |
| Featured Projects | `tone-lavender` | Light Lavender `#E3DDF5` with dark navy type and graphite orbit cards |
| Learning Journey | `tone-navy` | Deep Navy `#171A32` |
| Certifications | `tone-light` | Ice White `#E9EAF2` |
| GitHub | `tone-graphite` | Graphite `#25283D` |
| Contact | `tone-lavender` | Light Lavender `#E3DDF5` |
| Footer | component CSS | Midnight `#0B0D19` with subtle violet glow |

Accent discipline: violet/lavender appears only on eyebrow badges/labels, active nav/tab states, primary buttons on light surfaces, focus rings, key gradient endings, footer motto and soft background glows. Silver borders, graphite/navy surfaces and ice/lavender sections carry the rest. All text combinations target WCAG AA contrast (dark navy `#171A32` on ice/lavender, white/silver on midnight/navy/graphite). The character's own shader-preserved texture colors are unchanged; only the rim-light accents in `bustShaders.ts` were shifted from cyan toward steel-blue / violet.

## Liquid Glass surfaces

A restrained Apple-style **Liquid Glass** treatment is applied to eight selected UI surfaces only; every other section keeps its existing flat/toned style. Glass tokens live in `:root` (`--lg-blur`, `--lg-sat`, `--lg-border`, `--lg-border-strong`, `--lg-highlight`, `--lg-shadow-dark`, `--lg-shadow-light`) and the complete layer is the `LIQUID GLASS — SELECTED SURFACES ONLY` block at the end of `src/index.css`. Shared recipe: translucent gradient + top-left white reflection + lavender corner wash, thin silver-white border, inset highlight, soft dark shadow, rounded corners, `backdrop-filter` with `-webkit-backdrop-filter`, and a hover sheen sweep (`::after`, painted behind card content via `isolation: isolate; z-index: -1`).

| Surface | What is glass now |
| --- | --- |
| Navbar | `.site-header` is a pointer-transparent overlay; `.site-header__inner` is a floating pill capsule (translucent graphite→midnight glass, `blur(18px) saturate(150%)`, silver border, inset highlight, soft shadow) with transparent side margins so sections show through around it. Scrolled/open states deepen to a darker, more opaque glass. Active nav link is a subtle glass chip; the mobile toggle is a glass circle and the mobile drawer is blurred dark glass (`blur(24px)`). |
| Social dock | `.hero__socials` is a vertical glass pill around soft-glass `.hero__social` circles (horizontal glass bar on phones), with lavender hover glow. Desktop/phone offsets and gaps compensate for the added padding so the dock sits exactly where it did before. |
| Resume button | `.hero__resume-link` is a pill glass button with lavender reflection, silver border, inset highlights and `blur(16px)`; hover lifts it with a lavender glow. Phone / small-phone padding and type scale live in the existing hero media queries. |
| Project cards | `.orbit-card` (3D orbit + mobile orbit cards) and showcase `.work-card.glass-card` use dark translucent glass with reflections, silver border and hover sheen. The empty `--slot` card keeps its dashed border in glass form. Cards on `tone-light` / `tone-lavender` sections use denser dark glass so white text keeps ≥ 4.5:1 contrast. Card transforms, tilt and orbit animations are untouched. |
| Tech Stack cards | `.tech-card.glass-card` is dark glass that keeps the brand-coloured hover ring/glow; `.tech-card__glyph` is a frosted tile tinted with each card's `--brand`. `.tech-float` animation is untouched. |
| Cybersecurity | `.cyber-cat.glass-card` and `.cyber-empty.glass-card` are dark glass panels, `.cyber-panel.glass-card` is a deeper `blur(22px)` terminal slab with a lavender/silver rim glow, `.cyber-cat__icon` is a glass tile, and `.security__disclaimer` is subtle glass. Terminal, network map and their animations are untouched. |
| Contact | `.contact__main`, `.contact__socials` and `.contact__focus` are light frosted panels (white reflections, lavender corner wash, `blur(20px)`, dark `#171A32` text). Channel rows are frosted input-like chips (rounded, white border, inset highlight, `:focus-within` violet ring), while the copy button, social rows and `.contact__focus` remain lighter glass tiles/panels. `.btn--primary` stays an almost-opaque violet liquid-glass CTA (white text, `#7665AF` base ≈ 4.95:1); `.btn--ghost` is light frosted glass. The contact section has no real form inputs; these channel/action surfaces are the glass "fields". |
| Project detail modal | `.modal__backdrop` is a blurred lavender-tinted scrim; `.modal__panel.glass-card` is a dense dark glass sheet (`blur(26px) saturate(160%)`) with silver border and lavender/silver reflections; `.modal__close` is a circular glass chip. |

**Readability, fallbacks and performance**

- Palette only: Midnight, Deep Navy, Graphite, Violet, Lavender, Silver, Ice White (plus neutral white highlights). Headings and body copy stay on solid section backgrounds — glass is limited to containers, chips and buttons.
- Light-text glass bases are ≥ ~0.86 alpha dark (denser on light sections), so text never relies on blurred background content for contrast.
- Every `backdrop-filter` has a matching `-webkit-backdrop-filter`. Nested blur is avoided inside cards (e.g. tech glyphs and contact channels use gradients/highlights only).
- `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))` swaps every glass surface to a near-solid/pre-composited equivalent; `@media (prefers-reduced-transparency: reduce)` disables all glass blur and uses opaque tones.
- Blur radii step down on screens ≤ 560px (12–16px) to keep mobile compositing cheap.

**Verified with headless Chrome (dev + production preview):** desktop 1440×900, tablet 768×1024, phone 390×844 and 320×568 — no console errors, no horizontal overflow, nav capsule inside the viewport, hero social dock and resume button never overlap, mobile drawer opens by pointer and closes with `Esc`, project modal opens and closes with `Esc`, hover sheen and focus states work, reduced-transparency media emulation removes every glass blur. Character texture, shaders, framing and animation are unchanged.

## Character expression

The hero character uses the 2D PNG texture (`public/characters/arslan-ai-studio-character.png`, 960×1086 RGBA). Its default expression was updated in place to a subtle, friendly closed-mouth smile: both mouth corners are lifted and slightly widened, the lip line curves gently upward, and the cheek tissue around the corners is softly raised.

- The edit is a local liquify deformation baked into the texture asset — not a CSS transform, shader mask or mouth overlay.
- A second, equally small liquify pass (x 300–580 / y 383–473) adds warmth to the eyes and relaxes the brows: brow inner ends lift ~2 px while the outer tails settle slightly, the upper lids open ~1.5 px, the lower lids and under-eye cheek rise ~1 px for a gentle "smiling eyes" curve. The violet iris color, eye shape, glasses frames, temples and the mouth smile are untouched.
- Combined, only ~2.8% of pixels changed from the original; everything outside the mouth and eye/brow regions is byte-identical, and alpha, dimensions (960×1086), hairstyle, glasses, beard, outfit, colors and positioning are preserved exactly.
- Because the expression lives in the texture, it is preserved through every animation (breathing, blinking, hair sway, head-follow, camera moves). The expression itself is static; animating a smile would require a 3D facial rig or a second expression texture to blend toward.

## Hero framing and responsiveness

The camera is fitted to the **visible alpha silhouette** of the PNG (transparent padding ignored) instead of the whole image plane, giving a much larger close-up with no empty margins:

- **Desktop / landscape (≥ 1024px wide, or landscape tablets):** the visible character fills ~92% of the hero height, bottom-anchored slightly past the hero edge and horizontally centred, with the side columns kept clear by the veil and a width cap for narrow aspect ratios. Verified at 1440×900, 1280×800, 1366×768, 1920×1080 and 1024×768.
- **Portrait tablets (768–1023px, aspect ≤ 1.0):** intro + domains stay as a left column; the camera measures the rendered text width and frames a large (~87–90% height) bust to the right so the hair stays clear of the copy. Verified at 768×1024 and 820×1180.
- **Phones (≤ 767px):** stacked headline block on top, close-up portrait pinned below it with outer shoulders bleeding off the sides while the full hairstyle stays in frame. Verified at 390×844, 375×667 and 320×568.
- **Fallback image** (`HeroFallback`) uses CSS rules that mirror the same framing. The static fallback cannot follow the canvas camera when JS/WebGL is unavailable.

## Current character capabilities (verified)

The AI Studio implementation is a shader-driven 2.5D portrait. It synthesizes depth, lighting, head/breath/hair weights and semantic detail maps at runtime from the source PNG, then animates the plane with custom vertex/fragment shaders plus a camera rig. Everything runs inside the existing single Three.js loop in `src/three/aistudio/AiStudioBust.tsx`; no second rendering stack was added.

| Effect | How it works | Verified behaviour |
| --- | --- | --- |
| Idle breathing | Asymmetric ~3.8s breath signal (`uBreath`, −1…1) lifts, widens and pushes the weighted chest/shoulders forward; the bottom edge stays pinned by the breathing weight map | Chest, collar and shoulders rise/expand by several pixels per cycle; frame diff confirms motion centred on torso |
| Eye blinking | Randomized scheduler (≈2.4–5.8s between blinks, 14% double-blink) drives `uBlink`; the fragment shader closes almond-shaped skin-coloured eyelids with an upper lash ridge and soft crease behind the glasses | Natural + forced blinks captured frame-by-frame; eyelids close cleanly without black rectangles or distortion |
| Hair movement | Vertex sway from wind field applied only to the hair weight/strand mask, plus subtle UV drift on wispy tips | Visible in idle frame diffs around hair edges; face/glasses untouched |
| Mouse head-follow | Pointer position drives localized head-region rotation around the neck pivot in the vertex shader (plus idle micro-sway); returns to centre on pointer leave / window blur | Yaw responds ±~5°, pitch follows vertically; smooth damping; desktop only (touch ignored) |
| Camera movement | Damped camera drift + look-at offset driven by the pointer; gentler on compact layouts | Horizontal/vertical parallax follows cursor and eases back to the base framing |
| Scroll transition | Hero scroll progress drives a damped dolly-back + crane-up + look-at lift with natural scroll (never hijacks scrolling) | Camera moves back ~26% and cranes up as the hero leaves; returns on scroll-up |

This is **not** a rigged 3D character: the face, mouth and shoulders remain a flat image whose vertices are warped using image-derived masks.

- Blinking is a 2.5D eyelid shader over the baked eyes; it is convincing at hero framing but is not a modelled eyelid/eyeball.
- Head-follow is a regional vertex warp; it has no true jaw, neck or cheek deformation, so large angles would smear, which is why the motion is kept subtle.
- The new smile is baked into the texture and static. A transition between neutral and smiling, lip-sync, or expression blending would need a real facial rig or multiple expression textures.
- A true 3D turnaround is not possible from a single portrait texture.

## Reduced motion & performance

- `prefers-reduced-motion: reduce` holds a single static, centred pose (no breathing, blink, head-follow, camera drift or scroll camera), and reacts live if the OS preference changes.
- The render loop pauses when the hero is off-screen; software WebGL falls back to a throttled fence-synced scheduler.
- In development only, `window.__aistudioBust` exposes animation state and `window.__bustHandle.triggerBlink()` forces a blink for testing. Both are stripped from production builds.

## Run locally

```bash
npm install
npm run dev
```

Production verification:

```bash
npm run build
```

No Gemini API key is required to run the exported animation code. The original image asset and shader code are bundled locally.
