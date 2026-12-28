import { useCallback, useEffect, useState } from 'react';
import { FiArrowUpRight, FiFileText } from 'react-icons/fi';
import { portfolio } from '../../data/portfolio';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useScrollSpy } from '../../hooks/useScrollSpy';
import { useResumeUrl } from '../../hooks/useResumeUrl';
import { useToast } from '../../hooks/useToast';
import { lockScroll, scrollToSection, scrollToTop } from '../../lib/scroll';
import { Logo } from '../ui/Logo';

const NAV_LINKS = [
  { id: 'about', label: 'About' },
  { id: 'stack', label: 'Stack' },
  { id: 'software', label: 'Work' },
  { id: 'security', label: 'Security' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
];

const DRAWER_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'stack', label: 'Tech Stack' },
  { id: 'software', label: 'Software Development' },
  { id: 'games', label: 'Game Development' },
  { id: 'security', label: 'Cybersecurity' },
  { id: 'projects', label: 'Featured Projects' },
  { id: 'journey', label: 'Learning Journey' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'github', label: 'GitHub & Contributions' },
  { id: 'contact', label: 'Contact' },
];

const SPY_IDS = [
  'home',
  'about',
  'stack',
  'software',
  'games',
  'security',
  'projects',
  'journey',
  'certifications',
  'github',
  'contact',
];

interface NavbarProps {
  /** True once the preloader has started lifting. */
  ready: boolean;
}

/** Fixed top navigation with glass-on-scroll, scroll-spy and a mobile drawer. */
export function Navbar({ ready }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const compact = useMediaQuery('(max-width: 1023px)');
  const resumeUrl = useResumeUrl();
  const { message, showToast } = useToast(3000);
  const spy = useScrollSpy(SPY_IDS);
  const active = spy === 'games' ? 'software' : spy === 'home' ? '' : spy;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the drawer if the viewport grows into desktop.
  useEffect(() => {
    if (!compact) setOpen(false);
  }, [compact]);

  // Lock page scroll + close on Escape while the drawer is open.
  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      lockScroll(false);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const go = useCallback((id: string) => {
    setOpen(false);
    if (id === 'home') {
      scrollToTop();
      return;
    }
    // Wait one frame so the scroll lock is released before Lenis scrolls.
    window.requestAnimationFrame(() => scrollToSection(id, -64));
  }, []);

  return (
    <>
      <header
        className={`site-header${scrolled ? ' is-scrolled' : ''}${ready ? ' is-ready' : ''}${
          open ? ' is-open' : ''
        }`}
      >
        <div className="site-header__inner">
          <button
            type="button"
            className="site-header__brand"
            onClick={() => go('home')}
            aria-label="Arslan Khan — back to top"
          >
            <Logo />
          </button>

          <span className="site-header__handle mono" aria-hidden="true">
            github.com/Arslankhan-tech
          </span>

          <nav className="site-nav" aria-label="Primary">
            {NAV_LINKS.map((link) => {
              const isActive = active === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  className={`site-nav__link${isActive ? ' is-active' : ''}`}
                  onClick={() => go(link.id)}
                  aria-current={isActive ? 'true' : undefined}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            className={`site-header__toggle${open ? ' is-open' : ''}`}
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            <span />
            <span />
          </button>
        </div>
      </header>

      <div
        id="mobile-menu"
        className={`mobile-menu${open ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        aria-hidden={!open}
      >
        <button
          type="button"
          className="mobile-menu__scrim"
          tabIndex={open ? 0 : -1}
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
        <div className="mobile-menu__panel">
          <p className="mobile-menu__kicker mono">
            <span className="dot-pulse" /> NAVIGATION
          </p>
          <nav className="mobile-menu__nav" aria-label="Mobile">
            {DRAWER_LINKS.map((link, i) => {
              const isActive = (spy === 'games' ? 'software' : spy) === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  className={`mobile-menu__link${isActive ? ' is-active' : ''}`}
                  style={{ '--i': i } as React.CSSProperties}
                  tabIndex={open ? 0 : -1}
                  onClick={() => go(link.id)}
                >
                  <span className="mobile-menu__num mono">{String(i + 1).padStart(2, '0')}</span>
                  <span>{link.label}</span>
                  <FiArrowUpRight aria-hidden="true" />
                </button>
              );
            })}
          </nav>

          <div className="mobile-menu__footer">
            <p className="mobile-menu__motto mono">{portfolio.hero.motto}</p>
            {resumeUrl ? (
              <a
                className="btn btn--primary btn--sm"
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={open ? 0 : -1}
              >
                <FiFileText aria-hidden="true" /> View Resume
              </a>
            ) : (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                tabIndex={open ? 0 : -1}
                onClick={() =>
                  showToast("Resume isn't uploaded yet — add public/resume.pdf or set resumeUrl in portfolio.ts")
                }
              >
                <FiFileText aria-hidden="true" /> Resume · Soon
              </button>
            )}
          </div>
        </div>
      </div>

      <div className={`toast mono${message ? ' is-visible' : ''}`} role="status" aria-live="polite">
        {message}
      </div>
    </>
  );
}
