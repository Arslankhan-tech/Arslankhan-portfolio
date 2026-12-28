export type BackdropPreset = 'studio' | 'black' | 'white' | 'transparent';

export type AnimationPreset = 'subtle' | 'neon' | 'idle';

export type FrameRateMode = 24 | 60;

export interface BustSettings {
  preset: AnimationPreset;
  playing: boolean;
  fps: FrameRateMode;
  backdrop: BackdropPreset;
  breathing: number; // 0..1.5
  headTurn: number; // 0..1.5
  hairWind: number; // 0..1.5
  rimLight: number; // 0..1.5
  blinkRate: number; // 0..1.5
}

export const PRESET_CONFIGS: Record<
  AnimationPreset,
  {
    label: string;
    description: string;
    backdrop: BackdropPreset;
    breathing: number;
    headTurn: number;
    hairWind: number;
    rimLight: number;
    blinkRate: number;
  }
> = {
  subtle: {
    label: 'Subtle',
    description: 'Portfolio & avatar',
    backdrop: 'studio',
    breathing: 1.0,
    headTurn: 1.0,
    hairWind: 1.0,
    rimLight: 1.0,
    blinkRate: 1.0,
  },
  neon: {
    label: 'Neon',
    description: 'Moody volumetric sweeps',
    backdrop: 'studio',
    breathing: 0.9,
    headTurn: 1.15,
    hairWind: 0.9,
    rimLight: 1.35,
    blinkRate: 0.95,
  },
  idle: {
    label: 'Idle Loop',
    description: 'Seamless 4s game loop',
    backdrop: 'studio',
    breathing: 0.8,
    headTurn: 0.35,
    hairWind: 0.3,
    rimLight: 1.05,
    blinkRate: 1.0,
  },
};

export const DEFAULT_SETTINGS: BustSettings = {
  preset: 'subtle',
  playing: true,
  fps: 24,
  backdrop: PRESET_CONFIGS.subtle.backdrop,
  breathing: PRESET_CONFIGS.subtle.breathing,
  headTurn: PRESET_CONFIGS.subtle.headTurn,
  hairWind: PRESET_CONFIGS.subtle.hairWind,
  rimLight: PRESET_CONFIGS.subtle.rimLight,
  blinkRate: PRESET_CONFIGS.subtle.blinkRate,
};
