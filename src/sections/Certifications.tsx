import { FiArrowUpRight, FiAward, FiCheckCircle } from 'react-icons/fi';
import { portfolio } from '../data/portfolio';
import type { Certification } from '../data/types';
import { SectionHeading } from '../components/ui/SectionHeading';
import { Reveal } from '../components/ui/Reveal';
import { useTilt } from '../hooks/useTilt';

function CertCard({ cert, index }: { cert: Certification; index: number }) {
  const tiltRef = useTilt<HTMLElement>({ max: 5 });
  const url = cert.url && /^https?:\/\//i.test(cert.url) ? cert.url : null;

  return (
    <Reveal delay={index * 80}>
      <article ref={tiltRef} className="glass-card tilt-card cert-card">
        <div className="cert-card__glare" aria-hidden="true" />
        <div className="cert-card__top">
          <span className="cert-card__badge" aria-hidden="true">
            <FiAward />
          </span>
          <span className="pill pill--accent">Verified credential</span>
        </div>
        {cert.image ? (
          <div className="cert-card__image">
            <img src={cert.image} alt={`${cert.title} certificate`} loading="lazy" decoding="async" />
          </div>
        ) : null}
        <h3 className="cert-card__title">{cert.title}</h3>
        <p className="cert-card__issuer">{cert.issuer}</p>
        <dl className="cert-card__meta mono">
          <div>
            <dt>Issued</dt>
            <dd>{cert.date}</dd>
          </div>
          {cert.credentialId ? (
            <div>
              <dt>Credential ID</dt>
              <dd>{cert.credentialId}</dd>
            </div>
          ) : null}
        </dl>
        {url ? (
          <a className="cert-card__verify" href={url} target="_blank" rel="noopener noreferrer">
            Verify credential <FiArrowUpRight aria-hidden="true" />
          </a>
        ) : null}
      </article>
    </Reveal>
  );
}

/** 07 — Certifications: real credentials only, with a polished empty state. */
export function Certifications() {
  const { certifications } = portfolio;

  return (
    <section id="certifications" className="section certs tone-light">
      <div className="certs__glow" aria-hidden="true" />
      <div className="container-x">
        <SectionHeading
          index="07"
          eyebrow="Certifications"
          title={
            <>
              Proof of learning, <em>verified.</em>
            </>
          }
          lead="Only real, verifiable certifications belong here. This gallery stays in an honest empty state until there is a credential worth showing — no mock badges, no invented issuers."
        />

        {certifications.length > 0 ? (
          <div className="certs__grid">
            {certifications.map((cert, i) => (
              <CertCard key={cert.id} cert={cert} index={i} />
            ))}
          </div>
        ) : (
          <div className="certs__empty">
            <Reveal className="certs-empty glass-card" variant="up">
              <span className="certs-empty__icon" aria-hidden="true">
                <FiAward />
              </span>
              <div className="certs-empty__copy">
                <span className="pill pill--placeholder">
                  <FiCheckCircle aria-hidden="true" /> Empty state · nothing to verify yet
                </span>
                <h3 className="certs-empty__title">No certifications added yet</h3>
                <p className="certs-empty__text">
                  When a certification is completed, add it to <code>certifications</code> in{' '}
                  <code>src/data/portfolio.ts</code> with its title, issuer, date, credential ID and
                  verification link. It will appear here as a tilt card automatically.
                </p>
              </div>
              <pre className="certs-empty__code mono" aria-label="Example certification entry">
                <code>{`{
  title: 'Certification name',
  issuer: 'Issuing organization',
  date: 'Mon YYYY',
  credentialId: 'ABC-123',
  url: 'https://verify…',
}`}</code>
              </pre>
            </Reveal>

            <div className="slot-grid cert-slots">
              {[0, 1, 2].map((slot) => (
                <Reveal key={slot} className="slot-card slot-card--cert" variant="scale" delay={120 + slot * 90}>
                  <span className="slot-card__num mono">SLOT {String(slot + 1).padStart(2, '0')}</span>
                  <span className="slot-card__icon" aria-hidden="true">
                    <FiAward />
                  </span>
                  <span className="slot-card__label mono">RESERVED FOR A REAL CERTIFICATION</span>
                </Reveal>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
