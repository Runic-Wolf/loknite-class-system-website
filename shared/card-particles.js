export const cardParticleTextures = [
  { id: 'petals', label: 'Sakura petals', texture: 'Silky petals with a bright center vein.', status: 'standby' },
  { id: 'maple', label: 'Autumn leaves', texture: 'Small lobed leaves with a dry, papery edge.', status: 'standby' },
  { id: 'ash', label: 'Volcanic ash', texture: 'Charcoal cinders with a faint warm core.', status: 'standby' },
  { id: 'embers', label: 'Embers', texture: 'Wind-bent sparks with a short glowing tail.', status: 'standby' },
  { id: 'snow', label: 'Snowflakes', texture: 'Six-armed flakes turning slowly in the air.', status: 'standby' },
  { id: 'feathers', label: 'Feathers', texture: 'Fine feather silhouettes with a bright quill.', status: 'standby' },
  { id: 'crystals', label: 'Orbiting crystals', texture: 'Faceted shards with a small orbiting light.', status: 'standby' },
  { id: 'wind', label: 'Wind ribbons', texture: 'Long translucent gusts curling across the frame.', status: 'standby' },
  { id: 'motes', label: 'Spirit motes', texture: 'Tiny luminous motes with a star-like glint.', status: 'active' },
];

export const activeCardParticleTextures = cardParticleTextures.filter(texture => texture.status === 'active');
export const standbyCardParticleTextures = cardParticleTextures.filter(texture => texture.status === 'standby');

export const cardParticleColors = [
  { id: 'sakura', label: 'Sakura pink', value: '#e99ac8' },
  { id: 'wisteria', label: 'Wisteria', value: '#b894df' },
  { id: 'jade', label: 'Jade green', value: '#64c69b' },
  { id: 'verdant', label: 'Verdant green', value: '#36d68a' },
  { id: 'violet', label: 'Violet', value: '#9d72f2' },
  { id: 'autumn', label: 'Autumn amber', value: '#d88442' },
  { id: 'volcanic', label: 'Ash gray', value: '#77818e' },
  { id: 'ember', label: 'Ember orange', value: '#f08342' },
  { id: 'moon', label: 'Moon silver', value: '#d6e7f0' },
  { id: 'gold', label: 'Gilded gold', value: '#efbd58' },
];

export const defaultCardParticleTexture = 'motes';
export const defaultCardParticleColor = cardParticleColors[0].value;

export const cardParticlePresets = [
  {
    id: 'sakura-crosswind', label: 'Sakura motes', summary: 'Rose and lavender spirit motes drift through the scene.',
    layers: {
      back: { texture: 'motes', color: '#b894df' }, smoke: { texture: 'motes', color: '#f1d5ff' },
      mid: { texture: 'motes', color: '#e99ac8' }, front: { texture: 'motes', color: '#ffc2e5' },
    },
  },
  {
    id: 'gilded-aura', label: 'Gilded motes', summary: 'Warm gold spirit motes drift around the art.',
    layers: {
      back: { texture: 'motes', color: '#9b6b2f' }, smoke: { texture: 'motes', color: '#efbd58' },
      mid: { texture: 'motes', color: '#ffd77b' }, front: { texture: 'motes', color: '#fff0bd' },
    },
  },
  {
    id: 'aurora-gale', label: 'Verdant motes', summary: 'Jade and violet spirit motes lend the scene a cool glow.',
    layers: {
      back: { texture: 'motes', color: '#36d68a' }, smoke: { texture: 'motes', color: '#9d72f2' },
      mid: { texture: 'motes', color: '#68e6b2' }, front: { texture: 'motes', color: '#b99aff' },
    },
  },
  {
    id: 'ash-and-embers', label: 'Ashen motes', summary: 'Cool ash-gray motes with a restrained amber accent.',
    layers: {
      back: { texture: 'motes', color: '#77818e' }, smoke: { texture: 'motes', color: '#9b7880' },
      mid: { texture: 'motes', color: '#f08342' }, front: { texture: 'motes', color: '#ffd06e' },
    },
  },
  {
    id: 'crystal-snowfall', label: 'Frost motes', summary: 'Silver and pale-blue spirit motes soften the scene.',
    layers: {
      back: { texture: 'motes', color: '#d6e7f0' }, smoke: { texture: 'motes', color: '#b894df' },
      mid: { texture: 'motes', color: '#83c9df' }, front: { texture: 'motes', color: '#f3f7ff' },
    },
  },
  {
    id: 'featherfall', label: 'Moonlit motes', summary: 'Pale moon-silver and wisteria motes drift across the planes.',
    layers: {
      back: { texture: 'motes', color: '#9d72f2' }, smoke: { texture: 'motes', color: '#b894df' },
      mid: { texture: 'motes', color: '#d6e7f0' }, front: { texture: 'motes', color: '#f2e9ff' },
    },
  },
];

export function isCardParticleTexture(value) {
  return cardParticleTextures.some(texture => texture.id === value);
}

export function isActiveCardParticleTexture(value) {
  return activeCardParticleTextures.some(texture => texture.id === value);
}

export function resolveCardParticleTexture(value) {
  return isActiveCardParticleTexture(value) ? value : defaultCardParticleTexture;
}

export function isCardParticleColor(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}
