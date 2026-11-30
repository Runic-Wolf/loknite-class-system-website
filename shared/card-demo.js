const root = 'media_vault/official/card-demos/veyr-living-full-art';

const path = fileName => `${root}/${fileName}`;

export const cardDemoAssetFiles = [
  'poster.webp',
  'land.webp',
  'mist.webp',
  'actor.webp',
  'breakout.webp',
  'depth.webp',
  'actor_depth.webp',
  'contour.webp',
  'phase.webp',
  'motes.webp',
  'rays.webp',
];

export const cardDemoArtMaps = [
  { id: 'scene-depth', label: 'Scene depth', detail: 'Background relief; keep it separate from the character.', fileName: 'depth.webp', path: path('depth.webp'), kind: 'depth' },
  { id: 'actor-depth', label: 'Actor relief', detail: 'Subject-only height map for the character plane.', fileName: 'actor_depth.webp', path: path('actor_depth.webp'), kind: 'relief' },
  { id: 'contour', label: 'Silhouette contour', detail: 'Author coverage for a metallic rim and aura.', fileName: 'contour.webp', path: path('contour.webp'), kind: 'contour' },
  { id: 'phase', label: 'Holo phase', detail: 'Tileable interference map for the art foil pass.', fileName: 'phase.webp', path: path('phase.webp'), kind: 'phase' },
  { id: 'mist', label: 'Mist plane', detail: 'Transparent atmosphere; this is a visual plane.', fileName: 'mist.webp', path: path('mist.webp'), kind: 'mist' },
  { id: 'rays', label: 'Light rays', detail: 'Transparent light texture, independent of the foil recipe.', fileName: 'rays.webp', path: path('rays.webp'), kind: 'rays' },
  { id: 'motes', label: 'Spirit motes', detail: 'Alpha marks for glints and drifting flairs.', fileName: 'motes.webp', path: path('motes.webp'), kind: 'motes' },
];

export const veyrLivingFullArt = {
  id: 'veyr-living-full-art',
  title: 'Veyr, Vigia da Bruma',
  type: 'Skill',
  element: 'Wind',
  cost: '2',
  ruleText: 'Mark an enemy. The next ally to hit it draws 1 card.',
  flavourText: 'The mist keeps the path he does not take.',
  paths: {
    poster: path('poster.webp'),
    back: path('land.webp'),
    smoke: path('mist.webp'),
    mid: path('actor.webp'),
    front: path('breakout.webp'),
  },
  maps: cardDemoArtMaps,
  settings: {
    back: {
      x: 0, y: 0, zoom: 108, opacity: 100, depth: -76, visible: true,
      focusLayer: 'mid',
      frameFoil: 28,
      particles: true, particleTexture: 'motes', particleColor: '#8cc9d0',
      foilPasses: {},
    },
    smoke: {
      x: 0, y: 0, zoom: 108, opacity: 78, depth: 56, visible: true,
      particles: false, particleTexture: 'wind', particleColor: '#72d8c5',
    },
    mid: {
      x: 0, y: 0, zoom: 110, opacity: 100, depth: 154, visible: true,
      particles: false, particleTexture: 'motes', particleColor: '#c3e3d4',
      foilPasses: {},
    },
    front: {
      x: 0, y: 0, zoom: 100, opacity: 100, depth: 430, visible: true,
      breakout: true, flair: true, followFocusPlane: true,
      particles: true, particleTexture: 'crystals', particleColor: '#f2d78b',
      foilPasses: {},
    },
  },
};
