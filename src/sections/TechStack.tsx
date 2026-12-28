import type { CSSProperties } from 'react';
import { portfolio } from '../data/portfolio';
import type { TechItem } from '../data/types';
import { SectionHeading } from '../components/ui/SectionHeading';
import { Reveal } from '../components/ui/Reveal';
import { TechIcon } from '../components/ui/TechIcon';

type FloatStyle = CSSProperties & {
  '--amp': string;
  '--dur': string;
  '--delay': string;
  '--rot': string;
  '--brand': string;
};

// Varied float envelopes so the icons drift like separate objects in space.
const FLOATS = [
  { amp: 9, dur: 5.4, delay: -0.2, rot: 1.6 },
  { amp: 13, dur: 6.6, delay: -2.1, rot: 2.2 },
  { amp: 8, dur: 4.9, delay: -1.2, rot: 1.2 },
  { amp: 11, dur: 6.1, delay: -3.4, rot: 1.9 },
  { amp: 10, dur: 5.8, delay: -0.9, rot: 1.5 },
  { amp: 12, dur: 6.8, delay: -2.7, rot: 2.1 },
  { amp: 9, dur: 5.1, delay: -1.7, rot: 1.3 },
  { amp: 11, dur: 6.3, delay: -0.5, rot: 1.8 },
];

function statusPillClass(status: TechItem['status']): string {
  if (status === 'learning') return 'pill pill--learning';
  if (status === 'exploring') return 'pill pill--placeholder';
  return 'pill';
}

function TechGroup({
  items,
  offset,
  groupLabel,
}: {
  items: TechItem[];
  offset: number;
  groupLabel: string;
}) {
  return (
    <div className="stack__grid">
      {items.map((item, i) => {
        const f = FLOATS[(i + offset) % FLOATS.length];
        const style: FloatStyle = {
          '--amp': `${f.amp}px`,
          '--dur': `${f.dur}s`,
          '--delay': `${f.delay}s`,
          '--rot': `${f.rot}deg`,
          '--brand': item.color,
        };
        return (
          <div
            key={item.name}
            className="tech-float"
            style={{ ...style, animationDelay: f.delay + 's' }}
          >
            <article className="tech-card glass-card" style={{ '--brand': item.color } as CSSProperties}>
              <div className="tech-card__top">
                <span className="tech-card__glyph" style={{ '--brand': item.color } as CSSProperties}>
                  <TechIcon name={item.icon} />
                </span>
                <span className={`${statusPillClass(item.status)} tech-card__status`}>
                  {item.statusLabel}
                </span>
              </div>
              <h3 className="tech-card__name">{item.name}</h3>
              <div className="tech-card__meta mono">
                <span>{groupLabel}</span>
                <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              </div>
            </article>
          </div>
        );
      })}
    </div>
  );
}

/** 02 — Tech Stack: floating 3D-tilt icon cards, status shown without invented proficiency. */
export function TechStack() {
  const { languages, gameTools } = portfolio.techStack;

  return (
    <section id="stack" className="section stack tone-navy">
      <div className="stack__glow stack__glow--a" aria-hidden="true" />
      <div className="stack__glow stack__glow--b" aria-hidden="true" />
      <div className="container-x">
        <SectionHeading
          index="02"
          eyebrow="Tech Stack"
          title={
            <>
              Languages and tools I&apos;m <em>building with.</em>
            </>
          }
          lead="Floating through the languages I work with and the tools I'm exploring — from web and software to games. Proficiency meters and percentages are left out on purpose; only honest status labels are shown."
        />

        <div className="stack__groups">
          <Reveal className="stack__group" variant="up">
            <div className="stack__group-head">
              <div>
                <span className="stack__group-kicker mono">A · Languages</span>
                <h3 className="stack__group-title">Languages</h3>
              </div>
              <p className="stack__group-note">
                Core languages in use — with Rust marked as currently learning.
              </p>
            </div>
            {languages.length > 0 ? (
              <TechGroup items={languages} offset={0} groupLabel="Language" />
            ) : (
              <p className="empty-line mono">No languages added yet — edit techStack.languages.</p>
            )}
          </Reveal>

          <Reveal className="stack__group" variant="up" delay={120}>
            <div className="stack__group-head">
              <div>
                <span className="stack__group-kicker mono">B · Game Tools</span>
                <h3 className="stack__group-title">Game Development Tools</h3>
              </div>
              <p className="stack__group-note">
                Engines and 3D tools I&apos;m exploring for game development and art.
              </p>
            </div>
            {gameTools.length > 0 ? (
              <TechGroup items={gameTools} offset={5} groupLabel="Game Tool" />
            ) : (
              <p className="empty-line mono">No game tools added yet — edit techStack.gameTools.</p>
            )}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
