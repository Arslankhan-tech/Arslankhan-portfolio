import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { FiEdit3 } from 'react-icons/fi';
import { portfolio } from '../data/portfolio';
import { SectionHeading } from '../components/ui/SectionHeading';
import { Reveal } from '../components/ui/Reveal';
import { TechIcon } from '../components/ui/TechIcon';

/**
 * 06 — Learning Journey: vertical timeline whose glowing line draws in as you scroll.
 */
export function LearningJourney() {
  const { learning } = portfolio;
  const listRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = listRef.current;
      const fill = fillRef.current;
      if (!el || !fill) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the timeline top reaches 72% of the viewport, 1 near its end.
      const start = vh * 0.74;
      const span = Math.max(1, rect.height - vh * 0.22);
      const progress = Math.min(1, Math.max(0, (start - rect.top) / span));
      fill.style.transform = `scaleY(${progress.toFixed(4)})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [learning.length]);

  return (
    <section id="journey" className="section journey tone-navy">
      <div className="bg-grid" aria-hidden="true" />
      <div className="container-x">
        <SectionHeading
          center
          index="06"
          eyebrow="Learning Journey"
          title={
            <>
              Always learning. <em>Always building.</em>
            </>
          }
          lead="A living timeline of what I'm learning right now and the tools I'm exploring next. It grows as I grow — only real progress makes it onto this line."
        />

        {learning.length > 0 ? (
          <div ref={listRef} className="timeline">
            <div className="timeline__line" aria-hidden="true">
              <div ref={fillRef} className="timeline__line-fill" />
            </div>

            <ol className="timeline__list">
              {learning.map((item, i) => {
                const side = i % 2 === 0 ? 'left' : 'right';
                return (
                  <li
                    key={item.id}
                    className={`timeline__item timeline__item--${side}`}
                    style={{ '--brand': item.color } as CSSProperties}
                  >
                    <div className="timeline__node" aria-hidden="true">
                      <span className="timeline__node-ring" />
                      <TechIcon name={item.icon} className="timeline__node-icon" />
                    </div>

                    <Reveal className="timeline__card-wrap" variant={side === 'left' ? 'left' : 'right'} delay={60}>
                      <article className="glass-card timeline__card">
                        <div className="timeline__meta mono">
                          <span className={`pill ${item.status === 'learning' ? 'pill--learning' : 'pill--placeholder'}`}>
                            {item.statusLabel}
                          </span>
                          <span className="timeline__step">STEP {String(i + 1).padStart(2, '0')}</span>
                        </div>
                        <h3 className="timeline__title">
                          {item.title}
                          <span className="timeline__dot" aria-hidden="true" />
                        </h3>
                        <p className="timeline__subtitle mono">{item.subtitle}</p>
                        {item.description ? (
                          <p className="timeline__desc">{item.description}</p>
                        ) : (
                          <p className="timeline__slot mono">
                            <FiEdit3 aria-hidden="true" /> Notes coming soon — add what you&apos;re learning in{' '}
                            <code>learning[].description</code>.
                          </p>
                        )}
                      </article>
                    </Reveal>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <p className="empty-line mono">No learning items yet — edit learning[] in src/data/portfolio.ts.</p>
        )}
      </div>
    </section>
  );
}
