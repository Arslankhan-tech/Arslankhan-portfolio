import type { CSSProperties } from 'react';
import { FiArrowUpRight, FiFlag, FiLock, FiShield, FiTerminal } from 'react-icons/fi';
import { portfolio } from '../data/portfolio';
import { SectionHeading } from '../components/ui/SectionHeading';
import { Reveal } from '../components/ui/Reveal';
import { ShowcaseIcon } from '../components/ui/ShowcaseIcon';

function safeUrl(url: string | undefined): string | null {
  if (!url) return null;
  const value = url.trim();
  return /^https?:\/\//i.test(value) || value.startsWith('/') ? value : null;
}

const TERMINAL_LINES: Array<{ prompt?: string; text: string; tone?: 'accent' | 'muted' | 'success' }> = [
  { prompt: '$', text: 'whoami' },
  { text: 'arslan_khan', tone: 'accent' },
  { prompt: '$', text: 'focus --domains' },
  { text: 'software · games · security', tone: 'muted' },
  { prompt: '$', text: 'ls ~/security-journey' },
  { text: 'labs/  ctf-notes/  research/  writeups/', tone: 'muted' },
  { prompt: '$', text: 'echo "curious · careful · always learning"' },
  { text: 'curious · careful · always learning', tone: 'success' },
];

const CATS = portfolio.showcase.cyber;
const CYBER_PROJECTS = portfolio.projects.filter((p) => p.domain === 'cyber' && !p.placeholder);

/** 05 — Cybersecurity: category cards, an illustrative (clearly labelled) terminal + network art. */
export function CyberSecurity() {
  return (
    <section id="security" className="section security tone-graphite">
      <div className="security__bg" aria-hidden="true" />
      <div className="container-x">
        <div className="security__grid">
          {/* ---------------- Left: copy + categories ---------------- */}
          <div className="security__copy">
            <SectionHeading
              index="05"
              eyebrow="Cybersecurity"
              title={
                <>
                  Think like an attacker. <em>Build like a defender.</em>
                </>
              }
              lead="Cybersecurity is the third pillar of my focus. This space is reserved for hands-on labs, CTF notes, research and write-ups — real work will be published here as it is completed. Nothing on this page claims certifications, findings or experience that doesn't exist yet."
            />

            <Reveal className="security__disclaimer" variant="up" delay={100}>
              <FiShield aria-hidden="true" />
              <p>
                The terminal and network below are <strong>illustrative interface art</strong> — not
                live telemetry or a record of real activity.
              </p>
            </Reveal>

            <div className="cyber-cats">
              {CATS.map((cat, i) => (
                <Reveal key={cat.id} as="article" className="cyber-cat glass-card" delay={60 + i * 70}>
                  <span className="cyber-cat__icon" aria-hidden="true">
                    <ShowcaseIcon name={cat.icon} />
                  </span>
                  <div>
                    <h3 className="cyber-cat__name">{cat.name}</h3>
                    <p className="cyber-cat__desc">{cat.description}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          {/* ---------------- Right: illustrative terminal + network ---------------- */}
          <Reveal className="security__visual" variant="right" delay={140}>
            <div className="cyber-panel glass-card">
              <div className="cyber-panel__bar mono">
                <span className="cyber-panel__dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="cyber-panel__title">secure-shell — preview</span>
                <FiLock aria-hidden="true" />
              </div>

              <div
                className="cyber-panel__terminal mono"
                role="img"
                aria-label="Decorative terminal: whoami returns arslan_khan, focus domains lists software, games and security, and the security journey folders list labs, ctf notes, research and writeups."
              >
                {TERMINAL_LINES.map((line, i) => (
                  <p
                    key={i}
                    className={`cyber-line${line.tone ? ` cyber-line--${line.tone}` : ''}`}
                    style={{ '--i': i } as CSSProperties}
                  >
                    {line.prompt ? <span className="cyber-line__prompt">{line.prompt} </span> : null}
                    {!line.prompt ? <span className="cyber-line__indent" aria-hidden="true" /> : null}
                    {line.text}
                  </p>
                ))}
                <p className="cyber-line cyber-line--cursor" style={{ '--i': TERMINAL_LINES.length } as CSSProperties}>
                  <span className="cyber-line__prompt">$ </span>
                  <span className="cyber-cursor" aria-hidden="true" />
                </p>
              </div>

              <div className="cyber-panel__network" aria-hidden="true">
                <svg viewBox="0 0 520 190" preserveAspectRatio="xMidYMid slice">
                  <defs>
                    <linearGradient id="cyber-link" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0" stopColor="#7186B8" stopOpacity="0.2" />
                      <stop offset="0.5" stopColor="#E9EAF2" stopOpacity="0.85" />
                      <stop offset="1" stopColor="#7186B8" stopOpacity="0.2" />
                    </linearGradient>
                    <radialGradient id="cyber-core" cx="0.5" cy="0.5" r="0.5">
                      <stop offset="0" stopColor="#E9EAF2" />
                      <stop offset="0.55" stopColor="#A18AE4" />
                      <stop offset="1" stopColor="#3A405C" />
                    </radialGradient>
                  </defs>
                  <g className="cyber-net__links" stroke="url(#cyber-link)" strokeWidth="1.1" fill="none">
                    <path d="M40 148 L150 92 L260 95 L372 70 L480 42" />
                    <path d="M150 92 L182 32" />
                    <path d="M260 95 L300 152" />
                    <path d="M372 70 L420 138" />
                    <path d="M40 148 L95 60 L150 92" />
                    <path d="M260 95 L330 26 L372 70" />
                    <path d="M95 60 L182 32" />
                    <path d="M420 138 L480 42" />
                  </g>
                  <g className="cyber-net__pulses">
                    <circle r="3.2" fill="#E9EAF2" />
                    <circle r="3.2" fill="#C5CCDA" />
                    <circle r="3.2" fill="#E9EAF2" />
                    <circle r="3.2" fill="#C5CCDA" />
                  </g>
                  <g>
                    {[
                      [40, 148],
                      [95, 60],
                      [150, 92],
                      [182, 32],
                      [260, 95],
                      [300, 152],
                      [330, 26],
                      [372, 70],
                      [420, 138],
                      [480, 42],
                    ].map(([x, y], i) => (
                      <g key={i}>
                        <circle cx={x} cy={y} r="11" fill="#C5CCDA" opacity="0.12" className="cyber-net__halo" style={{ animationDelay: `${i * 0.45}s` }} />
                        <circle cx={x} cy={y} r="3.4" fill={i % 3 === 0 ? '#A18AE4' : '#C5CCDA'} />
                      </g>
                    ))}
                  </g>
                  {/* central shield node */}
                  <g className="cyber-net__shield" transform="translate(260 95)">
                    <circle r="25" fill="#171A32" stroke="#C5CCDA" strokeOpacity="0.55" />
                    <circle r="32" fill="none" stroke="#C5CCDA" strokeOpacity="0.25" strokeDasharray="3 5" className="cyber-net__orbit" />
                    <path
                      d="M0 -12 L11 -7.5 V1.5 C11 8.5 6.2 12.6 0 14.6 C-6.2 12.6 -11 8.5 -11 1.5 V-7.5 Z"
                      fill="url(#cyber-core)"
                      stroke="#E9EAF2"
                      strokeOpacity="0.7"
                      strokeWidth="0.8"
                    />
                    <path d="M-4.2 1.6 L-1 4.8 L4.6 -2" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                </svg>
              </div>

              <div className="cyber-panel__legend mono">
                <span>
                  <FiTerminal aria-hidden="true" /> ILLUSTRATIVE UI
                </span>
                <span>NOT LIVE DATA</span>
              </div>
            </div>
          </Reveal>
        </div>

        {/* ---------------- Cyber projects / honest empty state ---------------- */}
        <div className="cyber-work">
          <Reveal className="cyber-work__head" variant="up">
            <span className="eyebrow">
              <span className="eyebrow__line" aria-hidden="true" />
              Security work &amp; notes
            </span>
            <span className="pill pill--placeholder">
              <FiFlag aria-hidden="true" /> {CYBER_PROJECTS.length === 0 ? 'Awaiting first entry' : `${CYBER_PROJECTS.length} published`}
            </span>
          </Reveal>

          {CYBER_PROJECTS.length > 0 ? (
            <div className="work-grid">
              {CYBER_PROJECTS.map((project, i) => {
                const links = (project.links ?? []).filter(
                  (link): link is { label: string; url: string } => typeof safeUrl(link.url) === 'string',
                );
                return (
                  <Reveal key={project.id} delay={i * 80}>
                    <article className="work-card glass-card cyber-work-card">
                      <div className="work-card__body">
                        <div className="work-card__meta mono">
                          <span>{project.category}</span>
                          {project.year ? <span>{project.year}</span> : null}
                        </div>
                        <h3 className="work-card__title">{project.title}</h3>
                        <p className="work-card__summary">{project.summary}</p>
                        {project.tags.length > 0 ? (
                          <ul className="tag-list">
                            {project.tags.map((tag) => (
                              <li key={tag} className="pill">
                                {tag}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                        {links.length > 0 ? (
                          <div className="work-card__links">
                            {links.map((link) => (
                              <a
                                key={link.label}
                                className="work-card__link"
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                {link.label} <FiArrowUpRight aria-hidden="true" />
                              </a>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          ) : (
            <Reveal className="cyber-empty glass-card" variant="up" delay={80}>
              <span className="cyber-empty__icon" aria-hidden="true">
                <FiFlag />
              </span>
              <div>
                <h3 className="cyber-empty__title">No security write-ups published yet</h3>
                <p className="cyber-empty__text">
                  When there are real labs, CTF solutions or research notes to share, add them to{' '}
                  <code>projects</code> in <code>src/data/portfolio.ts</code> with{' '}
                  <code>domain: &apos;cyber&apos;</code> and they will be listed here. Nothing is
                  fabricated in the meantime.
                </p>
              </div>
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}
