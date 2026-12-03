export type EffectUsageGroup = 'Material' | 'Frame' | 'Flair';

export type EffectUsage = {
  id: string;
  label: string;
  group: EffectUsageGroup;
  availability: 'active' | 'standby';
  count: number;
  targets: Record<string, number>;
  cardIds: string[];
};

export type StudioUsage = {
  total: number;
  decorated: number;
  cards: Record<string, { name: string; category: string }>;
  layouts: { id: string; label: string; cardIds: string[] }[];
  effects: EffectUsage[];
};
