const root = 'media_vault/official/card-masks/';

export const cardMasks = [
  { id: 'mist-soft', label: 'Soft mist', group: 'Atmosphere' },
  { id: 'mist-deep', label: 'Deep mist', group: 'Atmosphere' },
  { id: 'arcane-mist', label: 'Arcane mist', group: 'Atmosphere' },
  { id: 'light-rays', label: 'Light rays', group: 'Atmosphere' },
  { id: 'motes', label: 'Light motes', group: 'Patterns' },
  { id: 'phase-source', label: 'Phase pattern (alpha)', group: 'Patterns' },
].map(mask => ({ ...mask, path: root + mask.id + '.webp' }));
