export const cardLivingPresets = [
  { id: 'sakura-crosswind', title: 'Moonlit Sakura', note: 'Violet Spirit motes and soft frame foil.', color: '#e6acd8', frame: 'bushi.v1', foil: 24 },
  { id: 'ash-and-embers', title: 'Last Bastion', note: 'Warm spirit motes, restrained glow and aged metal.', color: '#efab76', frame: 'fighter.v1', foil: 32 },
  { id: 'crystal-snowfall', title: 'Celestial Gate', note: 'Cool spirit motes, frame foil and arcane circles.', color: '#c7b4ff', frame: 'arcanist.v1', foil: 38, arcaneFlairSpeed: 38 },
  { id: 'gilded-aura', title: 'Golden Hour', note: 'Gold spirit motes and a warm frame reflection.', color: '#eac76d', frame: null, foil: 44 },
] as const;

export type CardLivingPreset = typeof cardLivingPresets[number];
