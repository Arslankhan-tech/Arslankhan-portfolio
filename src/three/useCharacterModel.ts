import { useEffect, useState } from 'react';

/** Drop your custom model here: public/models/character.glb (see README in that folder). */
export const CHARACTER_MODEL_URL = '/models/character.glb';

export type CharacterMode = '2d' | 'glb';

/**
 * Auto-detects whether a custom GLB exists at `CHARACTER_MODEL_URL`.
 * Until it does (or when it is unreachable / the dev server answers with an
 * HTML fallback page), the hero uses the supplied 2.5D illustration cutout.
 */
export function useCharacterModel(): CharacterMode {
  const [mode, setMode] = useState<CharacterMode>('2d');

  useEffect(() => {
    let cancelled = false;
    const detect = async () => {
      try {
        const res = await fetch(CHARACTER_MODEL_URL, { method: 'HEAD', cache: 'no-store' });
        const type = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok || type.includes('text/html')) return;
        if (!cancelled) setMode('glb');
      } catch {
        /* keep the 2.5D illustration fallback */
      }
    };
    void detect();
    return () => {
      cancelled = true;
    };
  }, []);

  return mode;
}
