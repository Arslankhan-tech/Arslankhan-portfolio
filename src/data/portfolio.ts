import type { PortfolioData } from './types';

/**
 * ============================================================================
 *  ARSLAN KHAN — PORTFOLIO CONTENT
 * ============================================================================
 *  Edit everything on this page to update the website. No component changes
 *  are needed. Only information confirmed by Arslan is filled in below —
 *  everything else is an intentional, clearly-marked placeholder.
 *
 *  QUICK GUIDE
 *  • Add a project      → `projects` array (set `domain`, `category`, `featured`)
 *  • Add a certification→ `certifications` array
 *  • Add your email     → `contact.email`
 *  • Add social links   → `socials` array
 *  • Update learning    → `learning` array
 *  • Replace the 3D hero→ `public/models/README.md`
 * ============================================================================
 */
export const portfolio: PortfolioData = {
  meta: {
    title: 'Arslan Khan — Software, Games & Cybersecurity',
    description:
      'The technology portfolio of Arslan Khan — software development, game development and cybersecurity. Built with React, Three.js and a lot of curiosity.',
  },

  owner: {
    name: 'Arslan Khan',
    firstName: 'Arslan',
    lastName: 'Khan',
    githubUsername: 'Arslankhan-tech',
    githubUrl: 'https://github.com/Arslankhan-tech',
  },

  hero: {
    greeting: "Hello! I'm",
    nameTop: 'ARSLAN',
    nameBottom: 'KHAN',
    motto: 'BUILD • LEARN • CREATE • INNOVATE',
    roleLead: 'Building in',
    // Professional technology domains stacked on the right side of the hero.
    roles: ['Software Development', 'Game Development', 'Cybersecurity'],
    characterAlt:
      'Anime-inspired male character with messy dark navy hair, violet eyes and a futuristic black tactical outfit with blue and purple accents',
  },

  about: {
    label: 'About Me',
    headline: 'A curious builder at the intersection of software, games and security.',
    summary:
      "I'm Arslan Khan — a developer focused on software development, game development and cybersecurity. I build with JavaScript, TypeScript, Python and Dart, and I'm currently learning Rust.",
    // Leave empty to show the editable placeholder. When you're ready, write 1–2 short paragraphs here.
    story: '',
    facts: [
      { label: 'Focus Areas', values: ['Software Development', 'Game Development', 'Cybersecurity'] },
      { label: 'Languages', values: ['JavaScript', 'TypeScript', 'Python', 'Dart', 'Rust (learning)'] },
      { label: 'Game Tools', values: ['Unity', 'Godot', 'Blender'] },
    ],
  },

  techStack: {
    languages: [
      { name: 'JavaScript', icon: 'javascript', color: '#F7DF1E', status: 'core', statusLabel: 'Core Language' },
      { name: 'TypeScript', icon: 'typescript', color: '#3178C6', status: 'core', statusLabel: 'Core Language' },
      { name: 'Python', icon: 'python', color: '#3776AB', status: 'core', statusLabel: 'Core Language' },
      { name: 'Dart', icon: 'dart', color: '#0175C2', status: 'core', statusLabel: 'Core Language' },
      { name: 'Rust', icon: 'rust', color: '#F74C00', status: 'learning', statusLabel: 'Currently Learning' },
    ],
    gameTools: [
      { name: 'Unity', icon: 'unity', color: '#C8D0E0', status: 'exploring', statusLabel: 'Tool of Interest' },
      { name: 'Godot', icon: 'godot', color: '#66B8F2', status: 'exploring', statusLabel: 'Tool of Interest' },
      { name: 'Blender', icon: 'blender', color: '#E87D0D', status: 'exploring', statusLabel: 'Tool of Interest' },
    ],
  },

  showcase: {
    software: [
      {
        id: 'web',
        name: 'Web Development',
        description: 'Responsive websites, interactive front-ends and full-stack web applications.',
        icon: 'globe',
      },
      {
        id: 'applications',
        name: 'Applications',
        description: 'Desktop and mobile applications designed around real people and real use.',
        icon: 'smartphone',
      },
      {
        id: 'software',
        name: 'Software Projects',
        description: 'Tools, scripts, libraries and standalone software built to solve problems.',
        icon: 'box',
      },
      {
        id: 'backend',
        name: 'Backend & APIs',
        description: 'Servers, REST APIs, databases and integrations that power products behind the scenes.',
        icon: 'server',
      },
    ],
    game: [
      {
        id: '2d-games',
        name: '2D Games',
        description: 'Gameplay systems, levels, sprites and mechanics crafted in two dimensions.',
        icon: 'grid',
      },
      {
        id: '3d-games',
        name: '3D Games',
        description: 'Immersive 3D worlds, character controllers, physics and interactive environments.',
        icon: 'box',
      },
      {
        id: 'prototypes',
        name: 'Game Prototypes',
        description: 'Playable prototypes that test new mechanics, loops and ideas early.',
        icon: 'target',
      },
      {
        id: 'experiments',
        name: 'Game Experiments',
        description: 'Small experiments with shaders, tools, visual effects and playful interactions.',
        icon: 'zap',
      },
    ],
    cyber: [
      {
        id: 'labs',
        name: 'Security Labs',
        description: 'Hands-on lab environments and exercises for practising defensive and offensive concepts.',
        icon: 'terminal',
      },
      {
        id: 'ctf',
        name: 'CTF Challenges',
        description: 'Capture-the-flag challenges, solution notes and key takeaways.',
        icon: 'flag',
      },
      {
        id: 'research',
        name: 'Security Research',
        description: 'Deep dives into vulnerabilities, protocols, tooling and defences.',
        icon: 'search',
      },
      {
        id: 'writeups',
        name: 'Technical Writeups',
        description: 'Documented walkthroughs and clear explanations of what was learned.',
        icon: 'file',
      },
      {
        id: 'learning',
        name: 'Learning Projects',
        description: 'Small builds created while studying security fundamentals.',
        icon: 'book',
      },
    ],
  },

  /**
   * Add your real projects here. Example:
   *
   * {
   *   id: 'my-web-app',
   *   title: 'My Web App',
   *   summary: 'One line about what it does.',
   *   description: 'Longer details shown in the details panel.',
   *   domain: 'software',            // 'software' | 'game' | 'cyber'
   *   category: 'web',               // id from `showcase` above
   *   tags: ['React', 'TypeScript'],
   *   year: '2026',
   *   role: 'Developer',
   *   image: '/projects/my-web-app.webp',
   *   links: [{ label: 'Live Demo', url: 'https://...' }, { label: 'Source', url: 'https://...' }],
   *   featured: true,                // shows in the circular 3D orbit
   * }
   */
  projects: [],

  featuredSlotCount: 6,

  // Only confirmed learning / exploring topics are listed. Edit notes as you progress.
  learning: [
    {
      id: 'rust',
      title: 'Rust',
      subtitle: 'Systems Programming',
      status: 'learning',
      statusLabel: 'Currently Learning',
      icon: 'rust',
      color: '#F74C00',
      description: '',
    },
    {
      id: 'unity',
      title: 'Unity',
      subtitle: 'Game Development',
      status: 'exploring',
      statusLabel: 'Currently Exploring',
      icon: 'unity',
      color: '#C8D0E0',
      description: '',
    },
    {
      id: 'godot',
      title: 'Godot',
      subtitle: 'Game Development',
      status: 'exploring',
      statusLabel: 'Currently Exploring',
      icon: 'godot',
      color: '#66B8F2',
      description: '',
    },
    {
      id: 'blender',
      title: 'Blender',
      subtitle: '3D Modelling & Art',
      status: 'exploring',
      statusLabel: 'Currently Exploring',
      icon: 'blender',
      color: '#E87D0D',
      description: '',
    },
  ],

  /**
   * Add real certifications only. Example:
   * { id: 'cert-1', title: 'Certificate Name', issuer: 'Issuing Organization', date: 'Mar 2026',
   *   credentialId: 'ABC-123', url: 'https://verify.example.com/ABC-123' }
   */
  certifications: [],

  socials: [
    {
      label: 'GitHub',
      url: 'https://github.com/Arslankhan-tech',
      icon: 'github',
      handle: '@Arslankhan-tech',
    },
    // Add your real profile URLs below — empty links are shown as tidy placeholders.
    { label: 'LinkedIn', url: '', icon: 'linkedin', handle: 'Add your profile URL' },
    { label: 'X / Twitter', url: '', icon: 'x', handle: 'Add your profile URL' },
  ],

  contact: {
    // Add your real email address here to activate the email actions.
    email: '',
    availabilityNote: 'Open to conversations about software, games, security and learning.',
  },

  // Resume: either drop your PDF at `public/resume.pdf` or paste an external URL here.
  resumeUrl: '',
};
