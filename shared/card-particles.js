export const cardParticleTextures = [
  { id: 'petals', label: 'Sakura petals', texture: 'Silky petals with a bright center vein.' },
  { id: 'maple', label: 'Autumn leaves', texture: 'Small lobed leaves with a dry, papery edge.' },
  { id: 'ash', label: 'Volcanic ash', texture: 'Charcoal cinders with a faint warm core.' },
  { id: 'embers', label: 'Embers', texture: 'Wind-bent sparks with a short glowing tail.' },
  { id: 'snow', label: 'Snowflakes', texture: 'Six-armed flakes turning slowly in the air.' },
  { id: 'feathers', label: 'Feathers', texture: 'Fine feather silhouettes with a bright quill.' },
  { id: 'crystals', label: 'Orbiting crystals', texture: 'Faceted shards with a small orbiting light.' },
  { id: 'wind', label: 'Wind ribbons', texture: 'Long translucent gusts curling across the frame.' },
  { id: 'motes', label: 'Spirit motes', texture: 'Tiny luminous motes with a star-like glint.' },
];

export const cardParticleColors = [
  { id: 'sakura', label: 'Sakura pink', value: '#e99ac8' },
  { id: 'wisteria', label: 'Wisteria', value: '#b894df' },
  { id: 'jade', label: 'Jade green', value: '#64c69b' },
  { id: 'verdant', label: 'Verdant gust', value: '#36d68a' },
  { id: 'violet', label: 'Violet gale', value: '#9d72f2' },
  { id: 'autumn', label: 'Autumn amber', value: '#d88442' },
  { id: 'volcanic', label: 'Volcanic ash', value: '#77818e' },
  { id: 'ember', label: 'Ember orange', value: '#f08342' },
  { id: 'moon', label: 'Moon silver', value: '#d6e7f0' },
  { id: 'gold', label: 'Gilded gold', value: '#efbd58' },
];

export const defaultCardParticleTexture = 'petals';
export const defaultCardParticleColor = cardParticleColors[0].value;

export const cardParticlePresets = [
  {
    id: 'sakura-crosswind', label: 'Sakura crosswind', summary: 'Soft pink and lavender blossoms drift through the scene.',
    layers: {
      back: { texture: 'petals', color: '#b894df' }, smoke: { texture: 'petals', color: '#f1d5ff' },
      mid: { texture: 'petals', color: '#e99ac8' }, front: { texture: 'petals', color: '#ffc2e5' },
    },
  },
  {
    id: 'gilded-aura', label: 'Gilded aura', summary: 'Warm gold motes and sparks drift around the art.',
    layers: {
      back: { texture: 'motes', color: '#9b6b2f' }, smoke: { texture: 'motes', color: '#efbd58' },
      mid: { texture: 'embers', color: '#ffd77b' }, front: { texture: 'motes', color: '#fff0bd' },
    },
  },
  {
    id: 'aurora-gale', label: 'Aurora gale', summary: 'Green and violet ribbons sweep through the scene.',
    layers: {
      back: { texture: 'wind', color: '#36d68a' }, smoke: { texture: 'wind', color: '#9d72f2' },
      mid: { texture: 'wind', color: '#68e6b2' }, front: { texture: 'wind', color: '#b99aff' },
    },
  },
  {
    id: 'ash-and-embers', label: 'Ash & embers', summary: 'Volcanic cinders with a live orange edge.',
    layers: {
      back: { texture: 'ash', color: '#77818e' }, smoke: { texture: 'ash', color: '#9b7880' },
      mid: { texture: 'embers', color: '#f08342' }, front: { texture: 'embers', color: '#ffd06e' },
    },
  },
  {
    id: 'crystal-snowfall', label: 'Crystal snowfall', summary: 'Quiet snow becomes orbiting ice shards.',
    layers: {
      back: { texture: 'snow', color: '#d6e7f0' }, smoke: { texture: 'snow', color: '#b894df' },
      mid: { texture: 'crystals', color: '#83c9df' }, front: { texture: 'crystals', color: '#f3f7ff' },
    },
  },
  {
    id: 'featherfall', label: 'Featherfall', summary: 'Pale feathers and moonlit spirit motes.',
    layers: {
      back: { texture: 'motes', color: '#9d72f2' }, smoke: { texture: 'feathers', color: '#b894df' },
      mid: { texture: 'feathers', color: '#d6e7f0' }, front: { texture: 'feathers', color: '#f2e9ff' },
    },
  },
];

export function isCardParticleTexture(value) {
  return cardParticleTextures.some(texture => texture.id === value);
}

export function isCardParticleColor(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}
