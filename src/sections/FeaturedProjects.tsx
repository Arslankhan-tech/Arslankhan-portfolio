import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from 'react';
import { FiArrowLeft, FiArrowRight, FiExternalLink, FiFolder, FiStar, FiX } from 'react-icons/fi';
import { portfolio } from '../data/portfolio';
import type { Domain, Project, ShowcaseCategory } from '../data/types';
import { SectionHeading } from '../components/ui/SectionHeading';
import { Reveal } from '../components/ui/Reveal';
import { ShowcaseIcon } from '../components/ui/ShowcaseIcon';
import { useIsMobile, usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { lockScroll } from '../lib/scroll';

interface OrbitSlot {
  key: string;
  project: Project | null;
  placeholder: boolean;
  index: number;
}

const pad = (n: number) => String(n).padStart(2, '0');
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

const DOMAIN_LABEL: Record<Domain, string> = {
  software: 'Software Development',
  game: 'Game Development',
  cyber: 'Cybersecurity',
};

function buildSlots(): OrbitSlot[] {
  const real = portfolio.projects.filter((project) => !project.placeholder);
  let featured = real.filter((project) => project.featured);
  if (featured.length === 0 && real.length > 0) {
    featured = real.slice(0, Math.max(1, portfolio.featuredSlotCount));
  }
  if (featured.length > 0) {
    return featured.map((project, index) => ({ key: project.id, project, placeholder: false, index }));
  }
  const count = Math.max(3, portfolio.featuredSlotCount);
  return Array.from({ length: count }, (_, index) => ({
    key: `slot-${index}`,
    project: null,
    placeholder: true,
    index,
  }));
}

function findCategory(project: Project): ShowcaseCategory | undefined {
  return portfolio.showcase[project.domain].find((category) => category.id === project.category);
}

function safeLinks(project: Project) {
  return (project.links ?? []).filter(
    (link): link is { label: string; url: string } =>
      typeof link.url === 'string' && /^https?:\/\//i.test(link.url.trim()),
  );
}

function slotTitle(slot: OrbitSlot): string {
  return slot.project ? slot.project.title : `Open Orbit Slot ${pad(slot.index + 1)}`;
}

/* -------------------------------------------------------------------------- */
/*  Card content                                                              */
/* -------------------------------------------------------------------------- */
function OrbitCardContent({ slot, total }: { slot: OrbitSlot; total: number }) {
  if (!slot.project) {
    return (
      <span className="orbit-card__inner orbit-card__inner--slot">
        <span className="orbit-card__top mono">
          <span>SLOT {pad(slot.index + 1)}</span>
          <span>{pad(total)} ORBITING</span>
        </span>
        <span className="orbit-card__slot-icon" aria-hidden="true">
          <FiFolder />
        </span>
        <span className="orbit-card__slot-copy">
          <span className="orbit-card__slot-kicker mono">RESERVED · PLACEHOLDER</span>
          <span className="orbit-card__title">Open Orbit Slot</span>
          <span className="orbit-card__summary">
            A real featured project will orbit here once it&apos;s added to{' '}
            <code>portfolio.ts</code>.
          </span>
        </span>
        <span className="orbit-card__cta mono">
          Preview slot <FiArrowRight aria-hidden="true" />
        </span>
      </span>
    );
  }

  const project = slot.project;
  const category = findCategory(project);

  return (
    <span className="orbit-card__inner">
      <span className="orbit-card__media">
        {project.image ? (
          <img src={project.image} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className={`orbit-card__art orbit-card__art--${project.domain}`} aria-hidden="true">
            <ShowcaseIcon name={category?.icon ?? 'box'} />
          </span>
        )}
        <span className="orbit-card__badge mono">
          <FiStar aria-hidden="true" /> FEATURED
        </span>
      </span>
      <span className="orbit-card__body">
        <span className="orbit-card__cat mono">
          {category?.name ?? project.category}
          {project.year ? ` · ${project.year}` : ''}
        </span>
        <span className="orbit-card__title">{project.title}</span>
        <span className="orbit-card__summary">{project.summary}</span>
        <span className="orbit-card__cta mono">
          View details <FiArrowRight aria-hidden="true" />
        </span>
      </span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Detail modal                                                              */
/* -------------------------------------------------------------------------- */
function ProjectModal({
  slot,
  total,
  onClose,
  closeRef,
}: {
  slot: OrbitSlot;
  total: number;
  onClose: () => void;
  closeRef: RefObject<HTMLButtonElement>;
}) {
  const project = slot.project;

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="project-modal-title">
      <button type="button" className="modal__backdrop" aria-label="Close details" tabIndex={-1} onClick={onClose} />
      <div className="modal__panel glass-card">
        <button ref={closeRef} type="button" className="modal__close" onClick={onClose} aria-label="Close details">
          <FiX aria-hidden="true" />
        </button>

        {!project ? (
          <div className="modal__body modal__body--slot">
            <span className="pill pill--placeholder">
              <FiFolder aria-hidden="true" /> Slot {pad(slot.index + 1)} of {pad(total)} · Placeholder
            </span>
            <h3 id="project-modal-title" className="modal__title">
              Open Orbit Slot
            </h3>
            <p className="modal__text">
              This position in the circular orbit is reserved for one of your real featured projects.
              Nothing is invented here — the orbit stays in this clearly labelled state until you add
              something worth showing.
            </p>
            <p className="modal__text">
              Add a project to <code>projects</code> in <code>src/data/portfolio.ts</code> and mark it
              with <code>featured: true</code>. The carousel picks it up automatically — no component
              changes needed.
            </p>
            <pre className="modal__code mono" aria-label="Example project entry for the orbit">
              <code>{`{
  id: 'my-featured-project',
  title: 'Project name',
  summary: 'One clear line about what it does.',
  domain: 'software',        // 'software' | 'game' | 'cyber'
  category: 'web',           // id from showcase categories
  tags: ['React', 'TypeScript'],
  image: '/projects/preview.webp',
  links: [{ label: 'Source', url: 'https://github.com/…' }],
  featured: true,
}`}</code>
            </pre>
            <div className="modal__actions">
              <button type="button" className="btn btn--primary btn--sm" onClick={onClose}>
                Got it
              </button>
            </div>
          </div>
        ) : (
          <div className="modal__body">
            <div className="modal__media">
              {project.image ? (
                <img src={project.image} alt="" decoding="async" />
              ) : (
                <div className={`modal__art modal__art--${project.domain}`} aria-hidden="true">
                  <ShowcaseIcon name={findCategory(project)?.icon ?? 'box'} />
                </div>
              )}
            </div>

            <div className="modal__meta mono">
              <span className="pill pill--accent">
                <FiStar aria-hidden="true" /> Featured
              </span>
              <span>{findCategory(project)?.name ?? project.category}</span>
              {project.year ? <span>· {project.year}</span> : null}
            </div>

            <h3 id="project-modal-title" className="modal__title">
              {project.title}
            </h3>
            <p className="modal__lead">{project.summary}</p>
            {project.description ? (
              <div className="modal__text">
                {project.description
                  .split(/\n{2,}/)
                  .filter(Boolean)
                  .map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
              </div>
            ) : null}

            <dl className="modal__facts mono">
              <div>
                <dt>Domain</dt>
                <dd>{DOMAIN_LABEL[project.domain]}</dd>
              </div>
              {project.role ? (
                <div>
                  <dt>Role</dt>
                  <dd>{project.role}</dd>
                </div>
              ) : null}
              <div>
                <dt>Area</dt>
                <dd>{findCategory(project)?.name ?? project.category}</dd>
              </div>
              {project.year ? (
                <div>
                  <dt>Year</dt>
                  <dd>{project.year}</dd>
                </div>
              ) : null}
            </dl>

            {project.tags.length > 0 ? (
              <ul className="tag-list" aria-label="Technologies and topics">
                {project.tags.map((tag) => (
                  <li key={tag} className="pill">
                    {tag}
                  </li>
                ))}
              </ul>
            ) : null}

            {safeLinks(project).length > 0 ? (
              <div className="modal__actions">
                {safeLinks(project).map((link, i) => (
                  <a
                    key={link.label}
                    className={`btn btn--sm ${i === 0 ? 'btn--primary' : 'btn--ghost'}`}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link.label} <FiExternalLink aria-hidden="true" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section                                                                   */
/* -------------------------------------------------------------------------- */
/**
 * 08 — Featured Projects orbit.
 * A circular 3D carousel: continuous auto-rotation, slows on hover, supports
 * drag, arrow keys, dots and click-to-open details. On phones it becomes a
 * horizontal scroll-snap carousel. Shows labelled placeholder slots until
 * real featured projects are added.
 */
export function FeaturedProjects() {
  const slots = useMemo(buildSlots, []);
  const count = slots.length;
  const step = (Math.PI * 2) / count;
  const isMobile = useIsMobile();
  const reduced = usePrefersReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardEls = useRef<Array<HTMLButtonElement | null>>([]);
  const trackRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const [active, setActive] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const rotRef = useRef(0);
  const activeRef = useRef(0);
  const radiusRef = useRef(300);
  const hoverRef = useRef(false);
  const visibleRef = useRef(true);
  const pausedRef = useRef(false);
  const tweenRef = useRef<{ from: number; to: number; start: number; dur: number } | null>(null);
  const dragRef = useRef({ active: false, startX: 0, lastX: 0, lastT: 0, moved: 0, velocity: 0 });
  const suppressClickRef = useRef(false);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  pausedRef.current = openIndex !== null;

  /* ---------------- open / close details ---------------- */
  const openSlot = useCallback((index: number) => {
    setOpenIndex(index);
  }, []);

  const closeModal = useCallback(() => {
    setOpenIndex((current) => {
      if (current !== null) {
        window.requestAnimationFrame(() => cardEls.current[current]?.focus({ preventScroll: true }));
      }
      return null;
    });
  }, []);

  /* ---------------- modal: lock scroll, Escape, focus ---------------- */
  useEffect(() => {
    if (openIndex === null) return;
    lockScroll(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => closeBtnRef.current?.focus({ preventScroll: true }), 30);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      lockScroll(false);
    };
  }, [openIndex, closeModal]);

  /* ---------------- snap helpers ---------------- */
  const goToIndex = useCallback(
    (index: number, immediate = false) => {
      const base = -index * step;
      const k = Math.round((rotRef.current - base) / (Math.PI * 2));
      const to = base + k * Math.PI * 2;
      if (immediate) {
        rotRef.current = to;
        tweenRef.current = null;
        return;
      }
      tweenRef.current = { from: rotRef.current, to, start: performance.now(), dur: 560 };
    },
    [step],
  );

  const stepBy = useCallback(
    (dir: 1 | -1) => {
      const to = rotRef.current - dir * step;
      tweenRef.current = { from: rotRef.current, to, start: performance.now(), dur: 580 };
    },
    [step],
  );

  const handleCardClick = useCallback(
    (index: number) => {
      if (suppressClickRef.current) return;
      if (!isMobile) goToIndex(index);
      openSlot(index);
    },
    [goToIndex, isMobile, openSlot],
  );

  /* ---------------- keep visibleRef in sync ---------------- */
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* ---------------- desktop 3D orbit engine ---------------- */
  useEffect(() => {
    if (isMobile) return;
    const stage = stageRef.current;
    if (!stage) return;

    const measure = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      radiusRef.current = Math.max(150, Math.min(w * 0.335, 330, h * 0.64));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      tweenRef.current = null;
      suppressClickRef.current = false;
      dragRef.current = {
        active: true,
        startX: e.clientX,
        lastX: e.clientX,
        lastT: performance.now(),
        moved: 0,
        velocity: 0,
      };
    };
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d.active) return;
      const dx = e.clientX - d.lastX;
      const now = performance.now();
      const dt = Math.max(1, now - d.lastT) / 1000;
      if (Math.abs(e.clientX - d.startX) > 6) suppressClickRef.current = true;
      d.lastX = e.clientX;
      d.lastT = now;
      d.moved += Math.abs(dx);
      const deltaRot = -dx * 0.0058;
      rotRef.current += deltaRot;
      d.velocity = d.velocity * 0.55 + (deltaRot / dt) * 0.45;
    };
    const onUp = () => {
      const d = dragRef.current;
      if (!d.active) return;
      d.active = false;
      if (d.moved > 6) {
        const v = Math.max(-5, Math.min(5, d.velocity));
        const projected = rotRef.current + v * 0.16;
        const target = Math.round(projected / step) * step;
        tweenRef.current = {
          from: rotRef.current,
          to: target,
          start: performance.now(),
          dur: 380 + Math.min(260, Math.abs(v) * 36),
        };
      }
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') hoverRef.current = true;
    };
    const onLeave = () => {
      hoverRef.current = false;
    };

    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointerenter', onEnter);
    stage.addEventListener('pointerleave', onLeave);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!visibleRef.current) return;

      const tw = tweenRef.current;
      if (tw) {
        const p = Math.min(1, (now - tw.start) / tw.dur);
        rotRef.current = tw.from + (tw.to - tw.from) * easeOutCubic(p);
        if (p >= 1) tweenRef.current = null;
      } else if (!dragRef.current.active && !pausedRef.current && !reducedRef.current) {
        // Continuous orbit; slows down dramatically while hovered.
        const speed = hoverRef.current ? 0.014 : 0.1;
        rotRef.current += speed * dt;
      }

      const R = radiusRef.current;
      const rot = rotRef.current;
      for (let i = 0; i < count; i += 1) {
        const el = cardEls.current[i];
        if (!el) continue;
        const phi = rot + i * step;
        const sin = Math.sin(phi);
        const cos = Math.cos(phi);
        const x = sin * R;
        const z = cos * R;
        const y = -cos * R * 0.2;
        const depth = (cos + 1) / 2; // 0 = back, 1 = front
        const scale = 0.8 + 0.2 * depth;
        const rotY = -sin * 22;
        el.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), ${z.toFixed(2)}px) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        el.style.opacity = (0.2 + 0.8 * depth).toFixed(3);
        el.style.zIndex = String(Math.round(120 + cos * 100));
        el.style.pointerEvents = cos < -0.25 ? 'none' : 'auto';
      }

      const nextActive = ((Math.round(-rot / step) % count) + count) % count;
      if (nextActive !== activeRef.current) {
        activeRef.current = nextActive;
        setActive(nextActive);
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      stage.removeEventListener('pointerdown', onDown);
      stage.removeEventListener('pointerenter', onEnter);
      stage.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [count, isMobile, step]);

  /* ---------------- mobile: scroll-snap track ---------------- */
  useEffect(() => {
    if (!isMobile) return;
    const track = trackRef.current;
    if (!track) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const center = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      Array.from(track.children).forEach((child, i) => {
        const el = child as HTMLElement;
        const c = el.offsetLeft + el.offsetWidth / 2;
        const d = Math.abs(c - center);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      if (best !== activeRef.current) {
        activeRef.current = best;
        setActive(best);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    track.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      track.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [isMobile, count]);

  const selectIndex = (index: number) => {
    activeRef.current = index;
    setActive(index);
    if (isMobile) {
      const track = trackRef.current;
      const card = track?.children[index] as HTMLElement | undefined;
      if (track && card) {
        track.scrollTo({ left: card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
      }
    } else {
      goToIndex(index, reduced);
    }
  };

  const onCarouselKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (!isMobile) stepBy(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (!isMobile) stepBy(-1);
    }
  };

  const openSlotData = openIndex !== null ? slots[openIndex] : null;

  return (
    <section id="projects" ref={sectionRef} className="section orbit-section tone-lavender">
      <div className="orbit-section__glow orbit-section__glow--a" aria-hidden="true" />
      <div className="orbit-section__glow orbit-section__glow--b" aria-hidden="true" />
      <div className="bg-grid" aria-hidden="true" />

      <div className="container-x">
        <SectionHeading
          center
          index="08"
          eyebrow="Featured Projects"
          title={
            <>
              A living orbit of <em>things I build.</em>
            </>
          }
          lead="A rotating 3D showcase for featured work. Real projects will take these places soon — until then every slot is clearly marked as a placeholder, never dressed up as a finished project."
        />

        <Reveal variant="fade" delay={100}>
          <div
            className="orbit"
            role="region"
            aria-roledescription="carousel"
            aria-label="Featured projects orbit"
            tabIndex={0}
            onKeyDown={onCarouselKeyDown}
          >
            {isMobile ? (
              /* ---------------- Mobile: horizontal scroll-snap ---------------- */
              <div className="orbit-mobile">
                <div ref={trackRef} className="orbit-mobile__track" tabIndex={-1}>
                  {slots.map((slot, i) => (
                    <button
                      key={slot.key}
                      type="button"
                      className={`orbit-mobile__card orbit-card${slot.placeholder ? ' orbit-card--slot' : ''}`}
                      aria-label={`${slotTitle(slot)} — open details`}
                      onClick={() => handleCardClick(i)}
                    >
                      <OrbitCardContent slot={slot} total={count} />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* ---------------- Desktop: circular 3D orbit ---------------- */
              <div ref={stageRef} className="orbit__stage">
                <div className="orbit__floor" aria-hidden="true" />
                <div className="orbit__track" aria-hidden="true" />
                {slots.map((slot, i) => (
                  <button
                    key={slot.key}
                    ref={(el) => {
                      cardEls.current[i] = el;
                    }}
                    type="button"
                    className={`orbit-card${slot.placeholder ? ' orbit-card--slot' : ''}`}
                    aria-label={`${slotTitle(slot)} — open details`}
                    aria-current={active === i ? 'true' : undefined}
                    onClick={() => handleCardClick(i)}
                  >
                    <OrbitCardContent slot={slot} total={count} />
                  </button>
                ))}
              </div>
            )}

            {/* ---------------- HUD: in focus + arrows + dots + counter ---------------- */}
            <div className="orbit__hud">
              <div className="orbit__now">
                <span className="orbit__now-label mono">IN FOCUS</span>
                <span className="orbit__now-title" aria-live="polite">
                  {slotTitle(slots[active] ?? slots[0])}
                </span>
              </div>

              <div className="orbit__nav">
                {!isMobile ? (
                  <button
                    type="button"
                    className="orbit__arrow"
                    onClick={() => stepBy(-1)}
                    aria-label="Previous project"
                  >
                    <FiArrowLeft aria-hidden="true" />
                  </button>
                ) : null}

                <div className="orbit__dots" role="group" aria-label="Choose a project slot">
                  {slots.map((slot, i) => (
                    <button
                      key={slot.key}
                      type="button"
                      className={`orbit__dot${active === i ? ' is-active' : ''}`}
                      onClick={() => selectIndex(i)}
                      aria-label={`Show ${slotTitle(slot)}`}
                      aria-current={active === i ? 'true' : undefined}
                    />
                  ))}
                </div>

                {!isMobile ? (
                  <button
                    type="button"
                    className="orbit__arrow"
                    onClick={() => stepBy(1)}
                    aria-label="Next project"
                  >
                    <FiArrowRight aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <span className="orbit__count mono">
                {pad(active + 1)} <i>/</i> {pad(count)}
              </span>
            </div>

            <p className="orbit__hint mono">
              {isMobile ? (
                <>SWIPE TO BROWSE · TAP A CARD FOR DETAILS</>
              ) : (
                <>
                  DRAG TO ORBIT <b>·</b> ← → KEYS <b>·</b> HOVER TO SLOW <b>·</b> CLICK A CARD FOR DETAILS
                </>
              )}
            </p>
          </div>
        </Reveal>

        {/* ---------------- How to populate the orbit ---------------- */}
        <Reveal className="orbit__legend" variant="up" delay={140}>
          <span className="orbit__legend-item mono">
            <FiFolder aria-hidden="true" /> {slots.filter((s) => s.placeholder).length} open slots ·{' '}
            {slots.filter((s) => !s.placeholder).length} real featured projects
          </span>
          <span className="orbit__legend-text">
            Add a project in <code>src/data/portfolio.ts</code> with <code>featured: true</code> and it
            replaces a slot automatically.
          </span>
        </Reveal>
      </div>

      {openSlotData ? (
        <ProjectModal slot={openSlotData} total={count} onClose={closeModal} closeRef={closeBtnRef} />
      ) : null}
    </section>
  );
}
