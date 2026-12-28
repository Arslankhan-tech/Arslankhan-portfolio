import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { FiFileText, FiGithub, FiLinkedin, FiMail } from 'react-icons/fi';
import { SiX } from 'react-icons/si';
import { portfolio } from '../data/portfolio';
import { gsap } from '../lib/gsap';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { useResumeUrl } from '../hooks/useResumeUrl';
import { useToast } from '../hooks/useToast';
import { HeroCanvas } from '../three/HeroCanvas';

interface HeroProps {
  /** True once the preloader starts lifting — triggers the entrance timeline. */
  started: boolean;
  /** Called from the 3D layer when the first real frames are on screen (or fallback). */
  onSceneReady: () => void;
}

const SOCIAL_ICONS: Record<string, ReactNode> = {
  github: <FiGithub aria-hidden="true" />,
  linkedin: <FiLinkedin aria-hidden="true" />,
  x: <SiX aria-hidden="true" />,
};

/**
 * Hero — approved reference composition, Midnight Violet finish:
 *   • character large in the centre (3D canvas behind the UI)
 *   • greeting + name on the left
 *   • professional technology domains on the right
 *   • vertical social links bottom-left, Resume CTA bottom-right
 *   • cinematic 110deg Midnight Violet gradient with restrained violet / steel-blue lighting
 *
 * The background scene is deliberately quiet so the character, the name and
 * the domains carry the composition.
 */
export function Hero({ started, onSceneReady }: HeroProps) {
  const rootRef = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const resumeUrl = useResumeUrl();
  const { message, showToast } = useToast();

  const { hero, socials, contact } = portfolio;

  useEffect(() => {
    if (!started) return;
    const root = rootRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set('.hero-char', { yPercent: 0 });
        gsap.set('[data-hero-fade], .hero__social', { opacity: 1, y: 0, x: 0 });
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.fromTo(
        '.hero__hello',
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out' },
        0.1,
      )
        .fromTo(
          '.hero-char',
          { yPercent: 112 },
          { yPercent: 0, duration: 1.25, stagger: 0.045, ease: 'expo.out' },
          0.22,
        )
        .fromTo(
          '.hero__domains-lead',
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out' },
          0.6,
        )
        .fromTo(
          '.hero__domain',
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.95, stagger: 0.1, ease: 'power3.out' },
          0.68,
        )
        .fromTo(
          '.hero__social',
          { opacity: 0, x: -10 },
          { opacity: 1, x: 0, duration: 0.8, stagger: 0.06, ease: 'power3.out' },
          0.95,
        )
        .fromTo(
          '.hero__resume',
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out' },
          1.05,
        );
    }, root);

    return () => ctx.revert();
  }, [started, reduced]);

  const socialButtons = socials.map((social) => {
    const icon = SOCIAL_ICONS[social.icon] ?? <FiMail aria-hidden="true" />;
    if (social.url) {
      return (
        <a
          key={social.label}
          className="hero__social"
          href={social.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${social.label}${social.handle ? ` — ${social.handle}` : ''}`}
          title={`${social.label}${social.handle ? ` · ${social.handle}` : ''}`}
        >
          {icon}
        </a>
      );
    }
    return (
      <button
        key={social.label}
        type="button"
        className="hero__social hero__social--pending"
        aria-label={`${social.label} — profile link not added yet`}
        title={`${social.label} · link coming soon`}
        onClick={() =>
          showToast(`${social.label} isn't linked yet — add your real URL in src/data/portfolio.ts`)
        }
      >
        {icon}
      </button>
    );
  });

  const emailButton = contact.email ? (
    <a
      className="hero__social"
      href={`mailto:${contact.email}`}
      aria-label={`Email ${contact.email}`}
      title={`Email · ${contact.email}`}
    >
      <FiMail aria-hidden="true" />
    </a>
  ) : (
    <button
      type="button"
      className="hero__social hero__social--pending"
      aria-label="Email — not added yet"
      title="Email · coming soon"
      onClick={() => showToast("Email isn't added yet — set contact.email in src/data/portfolio.ts")}
    >
      <FiMail aria-hidden="true" />
    </button>
  );

  return (
    <section id="home" ref={rootRef} className="hero" aria-label="Introduction">
      <HeroCanvas intro={started} reduced={reduced} onReady={onSceneReady} />
      <div className="hero__veil" aria-hidden="true" />

      <div className="hero__inner">
        {/* ---------------- Left: greeting + name ---------------- */}
        <div className="hero__intro">
          <p className="hero__hello" data-hero-fade>
            {hero.greeting}
          </p>
          <h1 className="hero__name" aria-label={`${hero.nameTop} ${hero.nameBottom}`}>
            <span className="hero__line" aria-hidden="true">
              {hero.nameTop.split('').map((char, i) => (
                <span key={`${char}-${i}`} className="hero-char">
                  {char}
                </span>
              ))}
            </span>
            <span className="hero__line hero__line--grad" aria-hidden="true">
              {hero.nameBottom.split('').map((char, i) => (
                <span key={`${char}-${i}`} className="hero-char">
                  {char}
                </span>
              ))}
            </span>
          </h1>
        </div>

        {/* ---------------- Right: professional technology domains ---------------- */}
        <div className="hero__domains">
          <p className="hero__domains-lead" data-hero-fade>
            {hero.roleLead}
          </p>
          <ul className="hero__domains-list" aria-label="Professional domains">
            {hero.roles.map((role, i) => (
              <li key={role} className={`hero__domain hero__domain--${i}`} data-hero-fade>
                {role}
              </li>
            ))}
          </ul>
        </div>

        {/* ---------------- Bottom-left: vertical social links ---------------- */}
        <div className="hero__socials" aria-label="Social links">
          {socialButtons}
          {emailButton}
        </div>

        {/* ---------------- Bottom-right: Resume CTA ---------------- */}
        <div className="hero__resume" data-hero-fade>
          {resumeUrl ? (
            <a
              className="hero__resume-link mono"
              href={resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open résumé (PDF)"
            >
              <span>Resume</span>
              <FiFileText aria-hidden="true" />
            </a>
          ) : (
            <button
              type="button"
              className="hero__resume-link mono"
              onClick={() =>
                showToast(
                  "Resume isn't uploaded yet — drop resume.pdf in /public or set resumeUrl in src/data/portfolio.ts",
                )
              }
              aria-label="Resume — not uploaded yet"
            >
              <span>Resume</span>
              <FiFileText aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className={`toast mono ${message ? 'is-visible' : ''}`} role="status" aria-live="polite">
        {message}
      </div>
    </section>
  );
}
