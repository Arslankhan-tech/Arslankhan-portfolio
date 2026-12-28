import { BustCanvas } from './AiStudioBust';

interface AIStudioHeroSceneProps {
  reduced: boolean;
  onReady: () => void;
}

/**
 * The exact Google AI Studio bust animation is used as the portfolio hero
 * character. It is a shader-driven 2.5D portrait built from the exported PNG,
 * not a separate GLB rig. Its original breathing, blinking and hair motion are
 * preserved, with cursor and scroll camera movement added for the portfolio.
 */
export default function AIStudioHeroScene({ reduced, onReady }: AIStudioHeroSceneProps) {
  return (
    <div className="hero-canvas hero-canvas--aistudio" aria-hidden="true">
      <BustCanvas reduced={reduced} onReady={onReady} />
    </div>
  );
}
