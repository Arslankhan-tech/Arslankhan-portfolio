import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  FiArrowUpRight,
  FiCheck,
  FiClock,
  FiCopy,
  FiGithub,
  FiLinkedin,
  FiMail,
  FiMessageCircle,
} from 'react-icons/fi';
import { SiX } from 'react-icons/si';
import { portfolio } from '../data/portfolio';
import { SectionHeading } from '../components/ui/SectionHeading';
import { Reveal } from '../components/ui/Reveal';
import { useToast } from '../hooks/useToast';
import { scrollToSection } from '../lib/scroll';

const SOCIAL_ICONS: Record<string, ReactNode> = {
  github: <FiGithub aria-hidden="true" />,
  linkedin: <FiLinkedin aria-hidden="true" />,
  x: <SiX aria-hidden="true" />,
};

/** 10 — Contact: honest direct channels, click-to-copy email, no fake form endpoint. */
export function Contact() {
  const { contact, socials, owner, hero } = portfolio;
  const { message, showToast } = useToast(3200);
  const [copied, setCopied] = useState(false);

  const pendingSocials = socials.filter((social) => !social.url).length;

  const copyEmail = async () => {
    if (!contact.email) {
      showToast("Email isn't added yet — set contact.email in src/data/portfolio.ts");
      return;
    }
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      showToast(`Copied ${contact.email} to clipboard`);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      showToast(`Couldn't access the clipboard — the email is ${contact.email}`);
    }
  };

  return (
    <section id="contact" className="section contact tone-lavender">
      <div className="contact__glow contact__glow--a" aria-hidden="true" />
      <div className="contact__glow contact__glow--b" aria-hidden="true" />
      <div className="bg-grid" aria-hidden="true" />

      <div className="container-x">
        <SectionHeading
          center
          index="10"
          eyebrow="Contact"
          title={
            <>
              Let&apos;s build something <em>worth remembering.</em>
            </>
          }
          lead="Have a project, an idea or just want to talk about software, games or security? The channels below reach me directly — no contact form sitting in front of a mailbox that isn't wired up."
        />

        <div className="contact__grid">
          {/* ---------------- Primary card ---------------- */}
          <Reveal className="contact__main glass-card" variant="left">
            <div className="contact__main-top">
              <span className="contact__status mono">
                <span className="dot-pulse" aria-hidden="true" />
                AVAILABLE FOR CONVERSATIONS
              </span>
              <span className="contact__monogram" aria-hidden="true">
                AK
              </span>
            </div>

            <h3 className="contact__headline">
              Say hello — <span className="text-gradient">I reply as Arslan.</span>
            </h3>
            <p className="contact__note">{contact.availabilityNote}</p>

            <div className="contact__channels">
              <div className="contact__channel">
                <span className="contact__channel-icon" aria-hidden="true">
                  <FiMail />
                </span>
                <div className="contact__channel-copy">
                  <span className="contact__channel-label mono">EMAIL</span>
                  {contact.email ? (
                    <a className="contact__channel-value" href={`mailto:${contact.email}`}>
                      {contact.email}
                    </a>
                  ) : (
                    <span className="contact__channel-value contact__channel-value--pending">
                      Not added yet
                    </span>
                  )}
                </div>
                {contact.email ? (
                  <button
                    type="button"
                    className="contact__copy mono"
                    onClick={() => void copyEmail()}
                    aria-label={`Copy email address ${contact.email}`}
                  >
                    {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                ) : (
                  <span className="pill pill--placeholder contact__channel-tag">Placeholder</span>
                )}
              </div>

              <div className="contact__channel">
                <span className="contact__channel-icon" aria-hidden="true">
                  <FiGithub />
                </span>
                <div className="contact__channel-copy">
                  <span className="contact__channel-label mono">GITHUB</span>
                  <a
                    className="contact__channel-value"
                    href={owner.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    github.com/{owner.githubUsername}
                  </a>
                </div>
                <span className="pill pill--accent contact__channel-tag">Live</span>
              </div>
            </div>

            {!contact.email ? (
              <p className="contact__hint mono">
                To activate email actions, set <code>contact.email</code> in{' '}
                <code>src/data/portfolio.ts</code>. Until then this card shows an honest placeholder
                instead of a dead mailto link.
              </p>
            ) : null}

            <div className="contact__actions">
              {contact.email ? (
                <a className="btn btn--primary" href={`mailto:${contact.email}`}>
                  <FiMail aria-hidden="true" /> Send an email
                </a>
              ) : (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() =>
                    showToast("Email isn't added yet — set contact.email in src/data/portfolio.ts")
                  }
                >
                  <FiMail aria-hidden="true" /> Email · coming soon
                </button>
              )}
              <a
                className="btn btn--ghost"
                href={owner.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <FiGithub aria-hidden="true" /> Open GitHub
              </a>
            </div>
          </Reveal>

          {/* ---------------- Side: socials + focus ---------------- */}
          <div className="contact__side">
            <Reveal className="glass-card contact__socials" variant="right" delay={90}>
              <div className="contact__side-head">
                <h3 className="contact__side-title">Find me online</h3>
                <span className="contact__side-count mono">
                  {socials.length - pendingSocials}/{socials.length} linked
                </span>
              </div>

              <ul className="contact__social-list">
                {socials.map((social) => {
                  const icon = SOCIAL_ICONS[social.icon] ?? <FiMail aria-hidden="true" />;
                  return (
                    <li key={social.label}>
                      {social.url ? (
                        <a
                          className="contact__social"
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span className="contact__social-icon" aria-hidden="true">
                            {icon}
                          </span>
                          <span className="contact__social-copy">
                            <span className="contact__social-name">{social.label}</span>
                            <span className="contact__social-handle mono">
                              {social.handle ?? social.url.replace(/^https?:\/\//i, '')}
                            </span>
                          </span>
                          <FiArrowUpRight className="contact__social-arrow" aria-hidden="true" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          className="contact__social contact__social--pending"
                          onClick={() =>
                            showToast(
                              `${social.label} isn't linked yet — add your real URL in src/data/portfolio.ts`,
                            )
                          }
                        >
                          <span className="contact__social-icon" aria-hidden="true">
                            {icon}
                          </span>
                          <span className="contact__social-copy">
                            <span className="contact__social-name">{social.label}</span>
                            <span className="contact__social-handle mono">
                              {social.handle || 'Link coming soon'}
                            </span>
                          </span>
                          <span className="pill pill--placeholder contact__social-pill">Soon</span>
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Reveal>

            <Reveal className="glass-card contact__focus" variant="right" delay={170}>
              <div className="contact__side-head">
                <h3 className="contact__side-title">Good topics to start with</h3>
                <FiMessageCircle aria-hidden="true" className="contact__focus-icon" />
              </div>
              <ul className="contact__topics">
                {hero.roles.map((role) => (
                  <li key={role}>
                    <span className="dot-pulse" aria-hidden="true" />
                    {role}
                  </li>
                ))}
                <li>
                  <span className="dot-pulse" aria-hidden="true" />
                  Learning Rust, Unity, Godot &amp; Blender
                </li>
              </ul>
              <div className="contact__focus-foot">
                <span className="mono contact__focus-note">
                  <FiClock aria-hidden="true" /> Replies happen when the timezone lines up
                </span>
                <button
                  type="button"
                  className="contact__back"
                  onClick={() => scrollToSection('projects', -72)}
                >
                  Revisit the orbit <FiArrowUpRight aria-hidden="true" />
                </button>
              </div>
            </Reveal>
          </div>
        </div>
      </div>

      <div className={`toast mono${message ? ' is-visible' : ''}`} role="status" aria-live="polite">
        {message}
      </div>
    </section>
  );
}
