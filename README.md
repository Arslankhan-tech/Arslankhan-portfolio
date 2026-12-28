# Arslan Khan — Portfolio

A futuristic 3D technology portfolio for **Arslan Khan** — Software Development,
Game Development and Cybersecurity. Built with React, Three.js and Tailwind,
styled with a premium **Titanium Silver** design system: obsidian, graphite,
steel silver and ice silver, with a balanced dark/light cinematic rhythm.

> **Content policy:** only information confirmed by Arslan is filled in.
> Projects, certifications, email and most social links are **intentionally
> empty placeholders** with working "how to fill this in" behaviour — nothing is
> invented.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build → dist/
npm run preview    # serve the production build
npm run typecheck  # TypeScript only
```

Requires Node 18+ (built and tested on Node 22).

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Vite 5 · React 18 · TypeScript 5 |
| Styling | Tailwind CSS 3 + hand-written section CSS in `src/index.css` |
| 3D | three.js · @react-three/fiber · @react-three/drei · postprocessing (lazy-loaded) |
| Motion | GSAP · Lenis smooth scroll · IntersectionObserver reveals |
| Icons | react-icons (Feather) + custom tech/logo SVGs |
| Fonts | Space Grotesk, Inter, JetBrains Mono (self-hosted via Fontsource) |

## Design system — Titanium Silver

All colours live in `src/index.css` as CSS custom properties on `:root`
(Tailwind's palette in `tailwind.config.js` mirrors the same tones):

| Token | Value | Role |
| --- | --- | --- |
| `--color-obsidian` / `--background-dark` | `#090B10` | Deep black base: hero, game dev, journey, preloader, footer |
| `--color-graphite` / `--surface-dark` | `#252B35` | Graphite sections (tech stack, cybersecurity, GitHub) and dark feature cards |
| `--color-steel-silver` | `#75869B` | Secondary metal tone, dividers, muted metallic accents |
| `--color-titanium` / `--text-muted-dark` | `#C0CAD5` | Primary metallic tone and muted text on dark |
| `--color-ice-silver` / `--background-light` | `#E8ECF0` | Ice silver light sections (about, software, featured projects, certifications, contact) |
| `--surface-light` | `#FFFFFF` | Light glass cards on ice silver |
| `--text-on-light` / `--text-muted-light` | `#161B22` / `#586575` | Graphite typography on light |
| `--border-light` | `#D3D9E0` | Hairline borders on light |

Section tone classes are additive and change only colour, never layout or
animation:

- `.tone-obsidian` — game development, learning journey.
- `.tone-graphite` — tech stack, cybersecurity, GitHub (with darker obsidian
  glass cards for depth and lighter muted labels).
- `.tone-light` — about, software development, featured projects,
  certifications, contact. Text, tabs, pills, dotted indicators and ghost
  buttons switch to graphite ink; glass cards become white; feature cards
  (about profile card, project cards, orbit cards, modal, certification cards)
  stay dark graphite so they keep their titanium sheen and contrast.

Lighting is restrained: silver gradients, soft metallic borders, glass blur and
low-opacity silver glows instead of saturated neon. The primary button uses a
bright titanium gradient with obsidian text for contrast. The anime character
art and its 3D scene intentionally keep their original blue/purple palette.
Reduced-motion, keyboard and focus behaviour are unaffected by the theme.

## Editing content

Everything you need to change lives in **`src/data/portfolio.ts`** (typed by
`src/data/types.ts`). No component changes are required.

| What | Where | Notes |
| --- | --- | --- |
| Name, role lead, domains, motto, character alt | `hero`, `owner` | `hero.nameTop` / `hero.nameBottom` form the two-line name; `hero.roleLead` + `hero.roles` are the right-hand domains column (`Software Development`, `Game Development`, `Cybersecurity`) |
| About story | `about.story` | Empty → editable placeholder card. Write 1–2 short paragraphs when ready. |
| Facts | `about.facts` | Focus areas, languages, game tools |
| Languages & game tools | `techStack.languages`, `techStack.gameTools` | Add `{ name, icon, color, status, statusLabel }`; icon keys are in `TechIconKey` |
| Showcase areas | `showcase.software / game / cyber` | Categories (name + description + Feather icon) shown as tabs |
| Projects | `projects` | Empty by default → every section shows a labelled "how to add" state. See below. |
| Orbit slot count | `featuredSlotCount` | Placeholder slots in the circular orbit when no featured projects exist |
| Learning journey | `learning` | Four real items (Rust, Unity, Godot, Blender). `description` empty → editable slot. |
| Certifications | `certifications` | Empty by default → placeholder state + code snippet |
| Social links | `socials` | GitHub is real. LinkedIn / X have `url: ''` → dashed "pending" placeholders with a toast. |
| Email | `contact.email` | Empty → "pending" state with toast explaining where to add it. |
| Resume | `resumeUrl` or `public/resume.pdf` | Leave `resumeUrl` empty to auto-detect `/resume.pdf`. Drop the PDF in `public/`, or paste an external URL. Until then the Resume buttons show a friendly toast. |

### Adding a real project

```ts
{
  id: 'my-project',
  title: 'My Project',
  summary: 'One line about what it does.',
  description: 'Longer details shown in the project modal (optional).',
  domain: 'software',        // 'software' | 'game' | 'cyber'
  category: 'web',           // an id from showcase[domain]
  tags: ['React', 'TypeScript'],
  year: '2026',
  role: 'Developer',
  image: '/projects/my-project.webp', // optional; otherwise generated art is used
  links: [{ label: 'Live Demo', url: 'https://…' }, { label: 'Source', url: 'https://…' }],
  featured: true,            // ★ appears in the circular 3D orbit
}
```

- `domain: 'software'` → Software Development section, `'game'` → Game
  Development section, `'cyber'` → Cybersecurity section.
- `featured: true` puts a project into the Featured Projects orbit; when at
  least one featured project exists, real cards replace the placeholder slots
  automatically. If no project is flagged `featured` but real projects exist,
  the first projects fill the orbit.
- Links are sanitised: only `http(s)://` URLs become clickable buttons.
- Placeholder cards are rendered only when `projects` is empty (or has fewer
  featured items than needed) and are always clearly labelled
  `RESERVED · PLACEHOLDER` — never presented as finished work.

### Adding a certification

```ts
{ id: 'cert-1', title: 'Certificate Name', issuer: 'Issuer', date: 'Mar 2026',
  credentialId: 'ABC-123', url: 'https://verify.example.com/ABC-123',
  image: '/certificates/cert.webp' /* optional */ }
```

## Hero character & animation (Google AI Studio 2.5D portrait)

The Hero uses the exact character artwork and animation code supplied in the
Google AI Studio ZIP. The source image is stored at
`public/characters/arslan-ai-studio-character.png`; the animation pipeline is
in `src/three/aistudio/` (`AiStudioBust.tsx`, `bustGeometry.ts`, and
`bustShaders.ts`).

**Important technical distinction:** this is a shader-driven **2.5D portrait**,
not a rigged skeletal GLB character. The code builds depth and semantic masks
from the exact 960 × 1086 PNG, then uses custom Three.js shaders to simulate
subtle depth, breathing, blinking, hair movement and small head/collar motion.
No external model-generation service or API key is needed at runtime.

The portfolio integration preserves the approved hero composition:

- character in the centre, intro + name on the left, technology domains on the
  right, social links bottom-left and Resume bottom-right;
- AI Studio's image, depth-map builder, shader animation and blink timing;
- added damped mouse-responsive head deformation and subtle camera drift;
- added a small scroll-away camera dolly as the hero leaves the viewport;
- Titanium Silver / Obsidian atmospheric backdrop;
- original PNG is shown as a fallback if WebGL or shader setup fails.

**Animations currently used:**

1. Breathing — a restrained shader deformation over the bust/shoulder mask.
2. Eye blinking — shader-generated eyelid closure aligned to the glasses and
   eye landmarks in the supplied image.
3. Head tracking — a small cursor-driven shader deformation blended with the
   original subtle idle head motion.
4. Camera movement — damped cursor-based camera drift.
5. Scroll transition — a restrained camera dolly/offset while the hero scrolls
   away; normal page scrolling is not pinned or hijacked.
6. Hair movement — gentle shader-based secondary motion on the hair mask.

Because the source is a 2D image with generated depth, these are visual
2.5D/shader effects. They are not skeletal motion of a true 3D mesh. A future
rigged GLB can be added if true side-view parallax, independent head/neck
rotation or full skeletal animation is required. The legacy
`public/models/character.glb` is retained as an unused backup and is not loaded
by the current Hero.

Reduced-motion preference disables automatic character and camera motion.
The hero scene remains lazy-loaded, the preloader waits for the first character
asset frame (or fallback), and the image fallback remains available when WebGL
is unavailable.

## Sections

1. **Preloader** — real readiness signals (bundled fonts + first rendered 3D
   frame or fallback ready) blended with a short minimum-time envelope and a
   hard timeout; never hangs.
2. **Hero** — as described above.
3. **About (01)** — summary, editable story placeholder, status card, domains.
4. **Tech Stack (02)** — languages (with status: Core / Currently Learning)
   and game tools (Tool of Interest) in floating glass cards.
5. **Software Development (03)** — category tabs (Web, Applications, Software
   Projects, Backend & APIs), work grid or labelled empty state.
6. **Game Development (04)** — category tabs (2D, 3D, Prototypes, Experiments),
   work grid or labelled empty state.
7. **Cybersecurity (05)** — discipline cards (with authorised/ethical scope
   note), live terminal + network/SOC visual, security work list or empty state.
8. **Featured Projects (08)** — circular 3D orbit carousel:
   continuous rotation, slows on hover, drag with inertia snap, ← → keys,
   arrow buttons, dots, click for the detail modal (Escape to close, focus
   returns to the card, page scroll locked), touch-friendly mobile
   scroll-snap carousel. Placeholder slots are labelled `RESERVED · PLACEHOLDER`.
9. **Learning Journey (06)** — alternating timeline (single column ≤ 900 px)
   with scroll-driven progress line; four real topics.
10. **Certifications (07)** — certificate cards when supplied, otherwise an
    editable placeholder panel with a code snippet.
11. **GitHub & Contributions (09)** — **live GitHub API data only** (profile,
    public repos, stars, forks, languages, recent repositories, contribution
    heatmap from the public jogruber contributions API). Cached in
    `sessionStorage` for 10 minutes. Loading skeleton, graceful error card with
    Retry + "View profile on GitHub", and rate-limit / offline handling.
    Nothing is hardcoded or faked.
12. **Contact (10)** — honest channels (email or pending placeholder with
    copy-to-clipboard, GitHub, socials, focus topics derived from roles), plus
    "Revisit the orbit" and "Back to top".

Plus: fixed glass navbar with scroll-spy + mobile drawer (focus/scroll lock,
Escape to close), footer, top scroll-progress bar, back-to-top ring button.

## GitHub section notes

- Endpoints: `api.github.com/users/Arslankhan-tech`,
  `api.github.com/users/Arslankhan-tech/repos?per_page=100&sort=updated`,
  and `https://github-contributions-api.jogruber.de/v4/Arslankhan-tech?y=last`.
- Unauthenticated GitHub API is limited to 60 requests/hour per IP. The section
  handles `403`/`429` (rate limit), other HTTP errors and network failures with
  an error card (with Retry). If cached data exists and a refresh fails, stale
  data is shown with a banner and Retry button.
- Contributions are optional: if the third-party contributions API fails, the
  rest of the section still renders with an empty contribution state.
- The GitHub profile currently has very little public activity — the UI is
  designed to degrade honestly (e.g. "No public repositories yet", "Language
  data will appear once repos have a detected language").

## Accessibility & UX

- Semantic landmarks (`header`, `main`, `nav`, `footer`), skip link, labelled
  tabs, carousel region with `aria-roledescription`, modal with
  `role="dialog"`, `aria-modal`, Escape close and focus return.
- Visible `:focus-visible` outlines; keyboard-operable orbit (tab to the orbit
  region or any card/dot and use ← →), arrow buttons, category filters
  (`aria-pressed`), mobile drawer and modal.
- `prefers-reduced-motion` respected globally and per component.
- Toast messages are `role="status"` / `aria-live="polite"`.
- No horizontal overflow from 320 px upward; verified in production preview at
  1440, 768, 390 and 320 px (skip link, orbit keys/drag, modal focus return,
  mobile drawer and GitHub live data included).

## Project structure

```
public/
  favicon.svg, robots.txt
  references/              supplied reference images + cutout used by 2.5D hero
  models/README.md         GLB specification (drop character.glb here)
src/
  App.tsx                  page composition, preloader state, deep-link hashes
  main.tsx                 entry, fonts, global CSS
  index.css                base design system + section styles + responsive rules
  data/
    portfolio.ts           ← all editable content
    types.ts
  lib/
    gsap.ts, scroll.ts     GSAP setup, Lenis instance, lockScroll/scrollToSection
  hooks/
    useScrollSpy, useTilt, useMagnetic, useResumeUrl, useToast,
    useMediaQuery (usePrefersReducedMotion, useIsMobile),
    useEnvironment (WebGL support, low-power detection)
  components/
    layout/  Preloader, Navbar, Footer, SmoothScroll, ScrollProgress, BackToTop
    ui/      Logo, SectionHeading, Reveal, Magnetic, TechIcon, ShowcaseIcon
  three/
    HeroCanvas (lazy + error boundary), HeroScene, HeroEnvironment,
    Character2D (temporary 2.5D cutout), GltfCharacter (final rigged model),
    HeroFallback (no-WebGL), textures, useCharacterModel
  sections/
    Hero, About, TechStack, ProjectShowcase, SoftwareDev, GameDev,
    CyberSecurity, FeaturedProjects, LearningJourney, Certifications,
    GitHubSection, Contact
```

## Deployment

`npm run build` outputs a static site to `dist/` (no server runtime). Host on
any static host (Netlify, Vercel, GitHub Pages, Cloudflare Pages, nginx…).
If hosting under a sub-path, set Vite's `base` in `vite.config.ts` and adjust
the absolute `public/` paths (`/models/character.glb`, `/references/…`,
`/resume.pdf`) in `src/three/useCharacterModel.ts`, `Character2D.tsx` and
`useResumeUrl.ts`.

No environment variables or secrets are required.

## Known limitations / honest notes

- The 2.5D illustration cutout is a **temporary** stand-in for the final rigged
  GLB. It has no skeleton or facial rig, so true chest/spine breathing, eye
  blinking and head/neck tracking are **not faked**; only the 2.5D parallax
  tilt, quiet hover and camera animations run. Those rig layers activate
  automatically with `character.glb`.
- `GltfCharacter` (breathing on chest/spine bones, blink morph targets /
  upper-eyelid bones, neck/head tracking, hair secondary motion, idle clip)
  has been exercised in headless Chrome against synthetic rig fixtures (bone /
  morph detection, morph-target blinking, eyelid-bone blinking and cursor head
  tracking), but not yet against the final character art or its idle clip.
  Eyelid-bone blinking is a best-effort fallback that assumes local-X rotation
  (overridable per bone with `blinkAxis` / `blinkAngle` extras); morph-target
  blinking is the recommended path.
- Projects, certifications, email, LinkedIn and X are empty on purpose; only
  supply real entries.
- The contribution heatmap depends on a third-party public API
  (`github-contributions-api.jogruber.de`), which may occasionally be rate
  limited or unavailable; the section handles that gracefully.
