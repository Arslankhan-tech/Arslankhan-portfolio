/**
 * Portfolio content types.
 * All editable content lives in `src/data/portfolio.ts`.
 */

export type Domain = 'software' | 'game' | 'cyber';

export type TechIconKey =
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'dart'
  | 'rust'
  | 'unity'
  | 'godot'
  | 'blender';

export type TechStatus = 'core' | 'learning' | 'exploring';

export interface TechItem {
  name: string;
  icon: TechIconKey;
  /** Brand accent used for the glow + icon tint. */
  color: string;
  status: TechStatus;
  statusLabel: string;
}

export interface ProjectLink {
  label: string;
  url: string;
}

export interface Project {
  id: string;
  title: string;
  summary: string;
  description?: string;
  domain: Domain;
  /** Must match a category id from the matching showcase category list. */
  category: string;
  tags: string[];
  year?: string;
  role?: string;
  /** Optional thumbnail url / public path. Falls back to generated art. */
  image?: string;
  links?: ProjectLink[];
  /** Featured projects appear in the circular 3D orbit. */
  featured?: boolean;
  /** Internal flag used for empty orbit slots — never set this on real data. */
  placeholder?: boolean;
}

export interface ShowcaseCategory {
  id: string;
  name: string;
  description: string;
  /** Feather icon name resolved in `ShowcaseIcons`. */
  icon: string;
}

export interface LearningItem {
  id: string;
  title: string;
  subtitle: string;
  status: 'learning' | 'exploring' | 'planned';
  statusLabel: string;
  icon: TechIconKey;
  color: string;
  /** Optional notes. Leave empty to render an editable placeholder. */
  description?: string;
}

export interface Certification {
  id: string;
  title: string;
  issuer: string;
  /** Human readable date, e.g. "Mar 2026". */
  date: string;
  credentialId?: string;
  url?: string;
  /** Optional path to a certificate image in /public. */
  image?: string;
}

export type SocialIcon = 'github' | 'linkedin' | 'x' | 'link';

export interface SocialLink {
  label: string;
  /** Leave empty to hide / show as placeholder. */
  url: string;
  icon: SocialIcon;
  handle?: string;
}

export interface AboutFact {
  label: string;
  values: string[];
}

export interface PortfolioData {
  meta: {
    title: string;
    description: string;
  };
  owner: {
    name: string;
    firstName: string;
    lastName: string;
    githubUsername: string;
    githubUrl: string;
  };
  hero: {
    greeting: string;
    nameTop: string;
    nameBottom: string;
    motto: string;
    /** Short lead-in shown above the professional domains on the right. */
    roleLead: string;
    /** Professional technology domains stacked on the right of the hero. */
    roles: string[];
    characterAlt: string;
  };
  about: {
    label: string;
    headline: string;
    summary: string;
    /** Leave empty for an elegant editable placeholder. */
    story: string;
    facts: AboutFact[];
  };
  techStack: {
    languages: TechItem[];
    gameTools: TechItem[];
  };
  showcase: {
    software: ShowcaseCategory[];
    game: ShowcaseCategory[];
    cyber: ShowcaseCategory[];
  };
  projects: Project[];
  /** Number of placeholder slots shown in the featured orbit when no featured projects exist. */
  featuredSlotCount: number;
  learning: LearningItem[];
  certifications: Certification[];
  socials: SocialLink[];
  contact: {
    email: string;
    availabilityNote: string;
  };
  /**
   * Optional resume link. Leave empty to auto-detect `/resume.pdf` in /public.
   * Set a URL (e.g. Google Drive) to use an external resume instead.
   */
  resumeUrl: string;
}
