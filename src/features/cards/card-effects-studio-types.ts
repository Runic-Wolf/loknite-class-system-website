import type { SceneFoil } from './card-scene';

export type CardEffectPass = {
  maskPath: string | null;
  phasePath?: string | null;
  intensity: number;
  tone?: 'tier' | 'bronze' | 'silver' | 'gold';
  shadowColor?: string;
  shadowBlur?: number;
  shadowDistance?: number;
  shadowAngle?: number;
};

export type LinkedEffectMask = { path: string; label: string };
