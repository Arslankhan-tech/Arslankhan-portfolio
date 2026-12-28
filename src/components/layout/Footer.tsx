import { FiArrowUp, FiGithub, FiLinkedin, FiMail, FiTwitter } from 'react-icons/fi';
import type { ReactNode } from 'react';
import { portfolio } from '../../data/portfolio';
import { scrollToSection, scrollToTop } from '../../lib/scroll';

const EXPLORE = [
  { id: 'about', label: 'About' },
  { id: 'stack', label: 'Tech Stack' },
  { id: 'software', label: 'Software Development' },
  { id: 'games', label: 'Game Development' },
];

const MORE = [
  { id: 'security', label: 'Cybersecurity' },
  { id: 'projects', label: 'Featured Projects' },
  { id: 'journey', label: 'Learning Journey' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'github', label: 'GitHub' },
  { id: 'contact', label: 'Contact' },
];

const SOCIAL_ICONS: Record<string, ReactNode> = {
  github: <FiGithub aria-hidden="true" />,
  linkedin: <FiLinkedin aria-hidden="true" />,
  x: <FiTwitter aria-hidden="true" />,
};

export function Footer() {
  const { owner, socials, contact, hero } = portfolio;

  const handleNav = (id: string) => {
    scrollToSection(id, -64);
  };

  return (
    <footer className="site-footer">
      <div className="container-x">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <p className="site-footer__name">{owner.name}</p>
            <p className="site-footer__blurb">
              Software development, game development and cybersecurity — built, learned and explored
              with curiosity and code.
            </p>
            <p className="site-footer__motto mono">{hero.motto}</p>
          </div>

          <div className="site-footer__cols">
            <nav className="site-footer__col" aria-label="Explore">
              <h3 className="site-footer__col-title mono">Explore</h3>
              <ul>
                {EXPLORE.map((link) => (
                  <li key={link.id}>
                    <button type="button" onClick={() => handleNav(link.id)}>
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            <nav className="site-footer__col" aria-label="More sections">
              <h3 className="site-footer__col-title mono">More</h3>
              <ul>
                {MORE.map((link) => (
                  <li key={link.id}>
                    <button type="button" onClick={() => handleNav(link.id)}>
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="site-footer__col" aria-label="Connect">
              <h3 className="site-footer__col-title mono">Connect</h3>
              <ul className="site-footer__social-list">
                {socials.map((social) =>
                  social.url ? (
                    <li key={social.label}>
                      <a href={social.url} target="_blank" rel="noopener noreferrer">
                        {SOCIAL_ICONS[social.icon] ?? <FiMail aria-hidden="true" />}
                        <span>{social.label}</span>
                      </a>
                    </li>
                  ) : (
                    <li key={social.label}>
                      <span className="site-footer__pending" title="Link coming soon — add it in portfolio.ts">
                        {SOCIAL_ICONS[social.icon] ?? <FiMail aria-hidden="true" />}
                        <span>
                          {social.label} <em>· soon</em>
                        </span>
                      </span>
                    </li>
                  ),
                )}
                <li>
                  {contact.email ? (
                    <a href={`mailto:${contact.email}`}>
                      <FiMail aria-hidden="true" />
                      <span>{contact.email}</span>
                    </a>
                  ) : (
                    <span className="site-footer__pending" title="Add contact.email in portfolio.ts">
                      <FiMail aria-hidden="true" />
                      <span>
                        Email <em>· soon</em>
                      </span>
                    </span>
                  )}
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>© {new Date().getFullYear()} Arslan Khan. All rights reserved.</span>
          <span className="site-footer__built mono">Built with React · Three.js · curiosity</span>
          <button type="button" className="site-footer__top-btn mono" onClick={scrollToTop}>
            Back to top <FiArrowUp aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="site-footer__watermark" aria-hidden="true">
        ARSLAN KHAN
      </div>
    </footer>
  );
}
