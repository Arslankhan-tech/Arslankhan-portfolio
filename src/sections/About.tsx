import { FiArrowUpRight, FiBookOpen } from 'react-icons/fi';
import { portfolio } from '../data/portfolio';
import { SectionHeading } from '../components/ui/SectionHeading';
import { Reveal } from '../components/ui/Reveal';
import { useTilt } from '../hooks/useTilt';
import { scrollToSection } from '../lib/scroll';

/** 01 — About: confirmed summary + facts, with an honest story placeholder. */
export function About() {
  const { about, owner, hero } = portfolio;
  const tiltRef = useTilt<HTMLElement>({ max: 4 });

  return (
    <section id="about" className="section about tone-light">
      <div className="bg-grid" aria-hidden="true" />
      <div className="container-x">
        <div className="about__grid">
          {/* ---------------- Left: narrative ---------------- */}
          <div className="about__main">
            <SectionHeading index="01" eyebrow={about.label} title={about.headline} lead={about.summary} />

            <Reveal variant="up" delay={140}>
              {about.story ? (
                <div className="about__story">
                  {about.story
                    .split(/\n{2,}/)
                    .filter(Boolean)
                    .map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                </div>
              ) : (
                <div className="placeholder-note about__story-slot">
                  <span className="placeholder-note__icon" aria-hidden="true">
                    <FiBookOpen />
                  </span>
                  <div>
                    <p className="placeholder-note__title">Your story goes here</p>
                    <p className="placeholder-note__text">
                      This is an editable placeholder — nothing is invented for you. Add one or two
                      short paragraphs to <code>about.story</code> in{' '}
                      <code>src/data/portfolio.ts</code> and they will appear in this spot.
                    </p>
                  </div>
                </div>
              )}
            </Reveal>

            <Reveal className="about__domains" delay={220}>
              <span className="about__domains-label mono">Currently focused on</span>
              <ul className="about__domains-list">
                {hero.roles.map((role) => (
                  <li key={role}>
                    <span className="dot-pulse" aria-hidden="true" />
                    {role}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          {/* ---------------- Right: profile card ---------------- */}
          <Reveal variant="right" delay={160} className="about__aside">
            <article ref={tiltRef} className="glass-card tilt-card about-card">
              <div className="about-card__glare" aria-hidden="true" />

              <div className="about-card__head mono">
                <span>PROFILE · CARD</span>
                <span className="pill pill--accent">
                  <span className="dot-pulse" aria-hidden="true" /> AK
                </span>
              </div>

              <div className="about-card__identity">
                <div className="about-card__monogram" aria-hidden="true">
                  AK
                </div>
                <div>
                  <h3 className="about-card__name">{owner.name}</h3>
                  <p className="about-card__role mono">{hero.roles.join(' / ')}</p>
                </div>
              </div>

              <div className="divider-line" />

              <dl className="about-card__facts">
                {about.facts.map((fact) => (
                  <div key={fact.label} className="about-card__fact">
                    <dt className="mono">{fact.label}</dt>
                    <dd>
                      {fact.values.map((value) => (
                        <span
                          key={value}
                          className={`pill${
                            /learning|exploring/i.test(value) ? ' pill--placeholder' : ''
                          }`}
                        >
                          {value}
                        </span>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="about-card__foot">
                <span className="about-card__status mono">
                  <span className="dot-pulse" aria-hidden="true" /> Building · Learning · Exploring
                </span>
                <button
                  type="button"
                  className="about-card__link"
                  onClick={() => scrollToSection('projects', -72)}
                >
                  See the work <FiArrowUpRight aria-hidden="true" />
                </button>
              </div>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
