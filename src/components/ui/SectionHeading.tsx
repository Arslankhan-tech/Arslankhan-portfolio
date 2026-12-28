import type { ReactNode } from 'react';
import { Reveal } from './Reveal';

interface SectionHeadingProps {
  index: string;
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  center?: boolean;
  className?: string;
}

/** Shared section header: numbered eyebrow, display title and optional lead. */
export function SectionHeading({ index, eyebrow, title, lead, center = false, className }: SectionHeadingProps) {
  return (
    <Reveal className={`section-head ${center ? 'section-head--center' : ''} ${className ?? ''}`.trim()}>
      <span className="eyebrow">
        <span className="eyebrow__num">{index}</span>
        <span className="eyebrow__line" aria-hidden="true" />
        {eyebrow}
      </span>
      <h2 className="section-title">{title}</h2>
      {lead ? <p className="section-lead">{lead}</p> : null}
    </Reveal>
  );
}
