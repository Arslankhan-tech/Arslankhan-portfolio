import { ProjectShowcase } from './ProjectShowcase';

/** 04 — Game Development: data-driven showcase with category tabs. */
export function GameDev() {
  return (
    <ProjectShowcase
      id="games"
      domain="game"
      index="04"
      eyebrow="Game Development"
      tone="violet"
      title={
        <>
          Worlds, mechanics and <em>playable ideas.</em>
        </>
      }
      lead="From 2D gameplay loops to 3D worlds and prototypes — this space is reserved for games I build while exploring Unity, Godot and Blender. No fake titles: only real projects will be listed here."
    />
  );
}
