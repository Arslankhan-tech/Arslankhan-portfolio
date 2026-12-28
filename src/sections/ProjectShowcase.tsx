import { useMemo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { FiArrowUpRight, FiImage, FiLayers, FiPlus } from 'react-icons/fi';
import { portfolio } from '../data/portfolio';
import type { Domain, Project } from '../data/types';
import { SectionHeading } from '../components/ui/SectionHeading';
import { Reveal } from '../components/ui/Reveal';
import { ShowcaseIcon } from '../components/ui/ShowcaseIcon';
import { useTilt } from '../hooks/useTilt';

type ShowcaseDomain = Extract<Domain, 'software' | 'game'>;

interface ProjectShowcaseProps {
  id: string;
  domain: ShowcaseDomain;
  index: string;
  eyebrow: string;
  title: ReactNode;
  lead: string;
  tone: 'blue' | 'violet';
}

function safeUrl(url: string | undefined): string | null {
  if (!url) return null;
  const value = url.trim();
  if (/^https?:\/\//i.test(value) || value.startsWith('/') || value.startsWith('mailto:')) return value;
  return null;
}

function WorkCard({ project, categoryName, categoryIcon, delay }: { project: Project; categoryName: string; categoryIcon: string; delay: number }) {
  const tiltRef = useTilt<HTMLElement>({ max: 5 });
  const links = (project.links ?? []).filter(
    (link): link is { label: string; url: string } => typeof safeUrl(link.url) === 'string',
  );

  return (
    <Reveal delay={delay}>
      <article ref={tiltRef} className="work-card glass-card tilt-card">
        <div className="work-card__media">
          {project.image ? (
            <img src={project.image} alt="" loading="lazy" decoding="async" />
          ) : (
            <div className={`work-card__art work-card__art--${project.domain}`} aria-hidden="true">
              <ShowcaseIcon name={categoryIcon} className="work-card__art-icon" />
              <span className="work-card__art-text mono">{categoryName}</span>
            </div>
          )}
          {project.featured ? <span className="pill pill--accent work-card__badge">★ Featured</span> : null}
        </div>
        <div className="work-card__body">
          <div className="work-card__meta mono">
            <span>{categoryName}</span>
            {project.year ? <span>{project.year}</span> : null}
          </div>
          <h3 className="work-card__title">{project.title}</h3>
          <p className="work-card__summary">{project.summary}</p>
          {project.tags.length > 0 ? (
            <ul className="tag-list" aria-label="Technologies">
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
                <a key={link.label} className="work-card__link" href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.label} <FiArrowUpRight aria-hidden="true" />
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </article>
    </Reveal>
  );
}

/**
 * Shared, data-driven showcase for the Software and Game Development sections.
 * Tabs filter by category. When there are no real projects, it shows clearly
 * labelled editable slots instead of invented content.
 */
export function ProjectShowcase({ id, domain, index, eyebrow, title, lead, tone }: ProjectShowcaseProps) {
  const [category, setCategory] = useState<string>('all');
  const categories = portfolio.showcase[domain];
  const projects = useMemo(
    () => portfolio.projects.filter((project) => project.domain === domain && !project.placeholder),
    [domain],
  );
  const filtered = category === 'all' ? projects : projects.filter((project) => project.category === category);
  const activeCategory = categories.find((item) => item.id === category);
  const domainLabel = domain === 'software' ? 'software' : 'game';
  const sampleCategory = categories[0]?.id ?? 'general';

  const categoryIcon = (categoryId: string) =>
    portfolio.showcase[domain].find((item) => item.id === categoryId)?.icon ?? 'box';
  const categoryName = (categoryId: string) =>
    portfolio.showcase[domain].find((item) => item.id === categoryId)?.name ?? 'Project';

  return (
    <section id={id} className={`section showcase showcase--${tone} ${tone === 'blue' ? 'tone-light' : 'tone-midnight'}`}>
      <div className="bg-grid" aria-hidden="true" />
      <div className={`glow-orb showcase__orb showcase__orb--${tone}`} aria-hidden="true" />
      <div className="container-x">
        <div className="showcase__head">
          <SectionHeading index={index} eyebrow={eyebrow} title={title} lead={lead} />
          <Reveal className="showcase__counter" variant="fade" delay={140}>
            <span className="showcase__counter-num">{String(filtered.length).padStart(2, '0')}</span>
            <span className="showcase__counter-label mono">
              {filtered.length === 1 ? 'project' : 'projects'}
              <br />
              in view
            </span>
          </Reveal>
        </div>

        {/* ---------------- Category filters ---------------- */}
        <Reveal className="tabs-wrap" variant="fade" delay={80}>
          <div className="tabs" role="group" aria-label={`Filter ${eyebrow} categories`}>
            <button
              type="button"
              className={`tabs__btn${category === 'all' ? ' is-active' : ''}`}
              aria-pressed={category === 'all'}
              onClick={() => setCategory('all')}
            >
              <FiLayers aria-hidden="true" />
              All Areas
            </button>
            {categories.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`tabs__btn${category === item.id ? ' is-active' : ''}`}
                aria-pressed={category === item.id}
                onClick={() => setCategory(item.id)}
              >
                <ShowcaseIcon name={item.icon} />
                {item.name}
              </button>
            ))}
          </div>
        </Reveal>

        <Reveal className="showcase__strip" variant="fade" delay={120}>
          <span className="showcase__strip-icon" aria-hidden="true">
            <ShowcaseIcon name={activeCategory?.icon ?? 'layers'} />
          </span>
          <p>
            <strong>{activeCategory ? activeCategory.name : 'Every area'}</strong>
            {' — '}
            {activeCategory
              ? activeCategory.description
              : `browse every ${domainLabel} development area above, or add real projects to see them appear here.`}
          </p>
        </Reveal>

        {/* ---------------- Real projects ---------------- */}
        {filtered.length > 0 ? (
          <div className="work-grid">
            {filtered.map((project, i) => (
              <WorkCard
                key={project.id}
                project={project}
                categoryName={categoryName(project.category)}
                categoryIcon={categoryIcon(project.category)}
                delay={i * 80}
              />
            ))}
          </div>
        ) : (
          /* ---------------- Empty state + editable slots ---------------- */
          <div className="showcase__empty">
            <Reveal className="empty-panel glass-card" variant="up" delay={80}>
              <div className="empty-panel__copy">
                <span className="pill pill--placeholder">
                  <FiImage aria-hidden="true" /> Placeholder · no projects added yet
                </span>
                <h3 className="empty-panel__title">
                  {category === 'all'
                    ? `No ${domainLabel} projects published yet.`
                    : `Nothing in “${activeCategory?.name}” yet.`}
                </h3>
                <p className="empty-panel__text">
                  Nothing is mocked up as a real project. Add your work to{' '}
                  <code>projects</code> in <code>src/data/portfolio.ts</code> and it will render here
                  automatically — with category filters, links, tags and an optional preview image.
                </p>
              </div>
              <pre className="empty-panel__code mono" aria-label="Example project entry">
                <code>{`{
  title: 'Your project',
  domain: '${domain}',
  category: '${category === 'all' ? sampleCategory : category}',
  summary: 'One line about it',
  tags: ['…'],
  links: [{ label: 'Source', url: 'https://…' }],
  featured: true,
}`}</code>
              </pre>
            </Reveal>

            <div className="slot-grid" style={{ '--slots': 3 } as CSSProperties}>
              {[0, 1, 2].map((slot) => (
                <Reveal key={slot} className="slot-card" variant="scale" delay={140 + slot * 90}>
                  <span className="slot-card__num mono">SLOT {String(slot + 1).padStart(2, '0')}</span>
                  <span className="slot-card__icon" aria-hidden="true">
                    <FiPlus />
                  </span>
                  <span className="slot-card__label mono">RESERVED FOR A REAL PROJECT</span>
                </Reveal>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
