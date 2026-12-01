import { activeCardParticleTextures, cardParticleColors, cardParticlePresets } from './card-particles.js';

/**
 * Shared visual effect catalog. The effect recipe belongs to the game;
 * artwork planes and alpha masks belong to the card author.
 * Keep the author brief here so UI and AI-assisted creation can retrieve the
 * same requirements without duplicating effect knowledge.
 */
const artEffects = [
  {
    id: 'lacquer', label: 'Satin lacquer', category: 'Surface', intensity: 27, defaultMaskId: null,
    summary: 'Fine lacquer grain with a broad soft reflection. Use on lacquered armor or a wood detail.',
    authorInputs: ['Use the existing plane alpha or export a selective alpha mask for lacquered surfaces.'],
    promptHints: ['Bushi', 'lacquered armor', 'satin finish', 'wood grain', 'subtle directional light'],
  },
  {
    id: 'metallic', label: 'Metallic reflection', category: 'Surface', intensity: 58, defaultMaskId: null,
    summary: 'A directional metal reflection with a warm tier tint.',
    toneOptions: ['tier', 'bronze', 'silver', 'gold'],
    authorInputs: ['Uses the plane alpha. Add an aligned alpha mask to limit the reflection to a surface like a blade.'],
    promptHints: ['metallic edge light', 'bronze silver gold tier', 'silhouette contour'],
  },
  {
    id: 'shadow', label: 'Cutout shadow', category: 'Depth', intensity: 38, defaultMaskId: null,
    summary: 'A soft directional shadow follows the transparent silhouette to separate this plane from the one behind it.',
    authorInputs: ['Uses this plane’s real PNG alpha; no extra mask is needed. Keep the shadow subtle enough to preserve fine cutout edges.'],
    promptHints: ['layered depth shadow', 'silhouette cast shadow', 'soft contact shadow', 'plane separation'],
    defaultPass: { shadowColor: '#17111f', shadowBlur: 9, shadowDistance: 8, shadowAngle: 135 },
  },
  {
    id: 'aura', label: 'Golden aura', category: 'Light', intensity: 36, defaultMaskId: null,
    summary: 'A warm rim light and soft halo that follow the selected silhouette.',
    authorInputs: ['Uses the cutout alpha for a rim. Add an aligned alpha mask to direct the glow to a specific region.'],
    promptHints: ['golden aura', 'warm bloom', 'rim light', 'glowing silhouette'],
  },
  {
    id: 'prism', label: 'Prism foil', category: 'Hologram', intensity: 43, defaultMaskId: 'phase-source',
    summary: 'A broad spectral sheen that shifts with the viewing angle.',
    authorInputs: ['Alpha mask for the surfaces that should catch the spectrum.'],
    promptHints: ['rainbow foil', 'spectral reflection', 'iridescent surface'],
  },
  {
    id: 'glint', label: 'Glints', category: 'Light', intensity: 34, defaultMaskId: 'motes',
    summary: 'Small highlights that appear as light crosses the card.',
    authorInputs: ['Small alpha marks for gems, eyes, weapon edges or particles.'],
    promptHints: ['sparkle', 'pinpoint glint', 'moving highlight'],
  },
  {
    id: 'phase', label: 'Phase hologram', category: 'Hologram', intensity: 42, defaultMaskId: 'phase-source',
    summary: 'Fine interference bands over a spectral ramp, protected by a soft center mask.',
    authorInputs: ['Choose a catalog coverage mask or add an aligned alpha mask. A separate tileable grayscale phase texture is optional.'],
    promptHints: ['holo phase', 'interference bands', 'spectral ramp', 'central mask'],
  },
  {
    id: 'discs', label: 'Angular discs', category: 'Pattern', intensity: 42, defaultMaskId: 'motes',
    summary: 'A reflective dot field whose pattern shifts with the current view angle.',
    authorInputs: ['Choose a catalog dot mask or add an aligned motif mask for selective coverage.'],
    promptHints: ['angular discs', 'holo dots', 'angle-selected reflections'],
  },
  {
    id: 'dispersion', label: 'RGB dispersion', category: 'Light', intensity: 38, defaultMaskId: null,
    summary: 'Subtle cyan and rose color fringes around a reflective silhouette.',
    authorInputs: ['Character silhouette or separated prism fragments; the effect adds small opposing color offsets.'],
    promptHints: ['chromatic edge', 'RGB split', 'prism dispersion'],
  },
  {
    id: 'trail', label: 'Shimmer trail', category: 'Motion', intensity: 38, defaultMaskId: 'light-rays',
    summary: 'A delayed arc of light that follows the current reflection direction.',
    authorInputs: ['Optional arc or particle mask to constrain where the trail can appear.'],
    promptHints: ['delayed shimmer', 'semi-circular trail', 'light arc'],
  },
  {
    id: 'marble', label: 'Liquid marble', category: 'Surface', intensity: 48, defaultMaskId: 'mist-deep',
    summary: 'Layered, viscous color pools with damped movement for a Shimmer-like surface.',
    authorInputs: ['Background or atmosphere plane; keep the main character on a separate plane.'],
    promptHints: ['cellular marble', 'liquid shimmer', 'viscous color pools', 'damped motion'],
  },
  {
    id: 'soft-holo', label: 'Soft holo', category: 'Surface', intensity: 30, defaultMaskId: 'mist-soft',
    summary: 'A restrained silver sheen with a soft highlight that follows the viewing angle.',
    authorInputs: ['Choose a coverage mask for the surfaces that should catch the reflective sweep.'],
    promptHints: ['regular holo', 'basic holographic', 'soft gloss', 'silver sheen', 'single-color card foil'],
    referenceFamilies: ['Basic gloss', 'Regular holo', 'V regular'],
  },
  {
    id: 'reverse-field', label: 'Reverse field', category: 'Surface', intensity: 45, defaultMaskId: 'phase-source',
    summary: 'A reflective field cut away from the selected alpha mask, leaving that shape clear.',
    authorInputs: ['The built-in pattern previews the inverse. Upload a subject or protected-region alpha mask to refine the final foil boundary.'],
    promptHints: ['reverse holo', 'negative foil', 'foil background around subject', 'inverse mask'],
    referenceFamilies: ['Reverse holo'],
  },
  {
    id: 'cosmos', label: 'Cosmos field', category: 'Hologram', intensity: 38, defaultMaskId: 'motes',
    summary: 'A star-speckled foil with deep color bands and a shifting point light.',
    authorInputs: ['Use a motif or coverage mask; use a separate subject mask when the star field should avoid the character.'],
    promptHints: ['cosmos holo', 'starfield foil', 'space glitter', 'constellation texture'],
    referenceFamilies: ['Cosmos holo'],
  },
  {
    id: 'rainbow', label: 'Rainbow sweep', category: 'Hologram', intensity: 40, defaultMaskId: 'phase-source',
    summary: 'Broad spectral bands slide across a softly mirrored surface.',
    authorInputs: ['Choose the foil coverage mask; the rainbow itself is generated by the game material.'],
    promptHints: ['rainbow holo', 'alternate rainbow', 'sunpillar foil', 'spectral bands'],
    referenceFamilies: ['Rainbow foil', 'Rainbow alternate foil'],
  },
  {
    id: 'radiant', label: 'Radiant etching', category: 'Pattern', intensity: 47, defaultMaskId: 'light-rays',
    summary: 'Fine intersecting engraved lines catch a small, moving highlight.',
    authorInputs: ['Choose the area for the etched pattern. Keep large text and flat color fields outside the mask.'],
    promptHints: ['radiant holo', 'etched foil', 'crosshatch', 'engraved rays', 'microline foil'],
    referenceFamilies: ['Radiant etched foil'],
  },
  {
    id: 'gilded', label: 'Gilded secret', category: 'Surface', intensity: 44, defaultMaskId: 'phase-source',
    summary: 'Embossed gold and amber reflections with fine foil grain.',
    authorInputs: ['Use an alpha mask for the gold-stamped illustration or emblem.'],
    promptHints: ['secret rare gold', 'gilded foil', 'gold embossed art', 'gold grain'],
    referenceFamilies: ['Secret gold', 'Gallery secret foil'],
  },
  {
    id: 'amazing-spectrum', label: 'Prismatic field', category: 'Hologram', intensity: 38, defaultMaskId: 'motes',
    summary: 'Fine reflective flecks break into small spectral color shifts.',
    authorInputs: ['Choose the sparkle coverage mask; avoid text and high-contrast rules areas.'],
    promptHints: ['amazing rare', 'prismatic flecks', 'glitter foil', 'spectral grain'],
    referenceFamilies: ['Amazing spectral foil'],
  },
  {
    id: 'gallery-etch', label: 'Gallery etch', category: 'Pattern', intensity: 39, defaultMaskId: 'phase-source',
    summary: 'Fine linework and a quiet edge glint give an illustration a gallery-etched finish.',
    authorInputs: ['Choose the illustration region; preserve clean negative space for the rules panel.'],
    promptHints: ['trainer gallery', 'gallery holo', 'fine engraving', 'illustration foil'],
    referenceFamilies: ['Gallery holo', 'Gallery V', 'Gallery VMAX', 'Trainer full art'],
  },
  {
    id: 'shard-spectrum', label: 'Shard spectrum', category: 'Hologram', intensity: 42, defaultMaskId: 'motes',
    summary: 'Angular spectral fragments flare around the light source and shift with card tilt.',
    authorInputs: ['Use a shard or creature coverage mask; a separate silhouette mask keeps the subject treatment precise.'],
    promptHints: ['shiny rare', 'shiny V', 'shiny VMAX', 'angular shards', 'chromatic foil fragments'],
    referenceFamilies: ['Shiny rare', 'Shiny V', 'Shiny VMAX'],
  },
  {
    id: 'sunpillar-art', label: 'Sunpillar art', category: 'Hologram', intensity: 48, defaultMaskId: 'phase-source',
    summary: 'Long interference bands and a specular pass create a full-illustration finish.',
    authorInputs: ['Choose a coverage mask or author a texture for the interference rhythm. Keep the card UI on its own crisp plane.'],
    promptHints: ['V full art', 'V star', 'V max', 'full-art foil', 'sunpillar', 'parallel interference bands'],
    referenceFamilies: ['V full art', 'V MAX', 'V STAR', 'Gallery V', 'Gallery VMAX'],
  },
];

const allArtPlanes = ['back', 'smoke', 'mid', 'front', 'custom'];
const environmentPlanes = ['back', 'smoke'];
const cutoutPlanes = ['smoke', 'mid', 'front', 'custom'];
const effectPlacement = new Map([
  ['marble', { defaultTarget: 'back', allowedTargets: environmentPlanes }],
  ['reverse-field', { defaultTarget: 'back', allowedTargets: environmentPlanes }],
  ['cosmos', { defaultTarget: 'smoke', allowedTargets: environmentPlanes }],
  ['shadow', { defaultTarget: 'mid', allowedTargets: cutoutPlanes }],
  ['aura', { defaultTarget: 'mid', allowedTargets: cutoutPlanes }],
  // Chromatic fringes describe a cutout silhouette; applying them to an opaque
  // plate splits the entire rectangle and weakens the intended depth cue.
  ['dispersion', { defaultTarget: 'mid', allowedTargets: cutoutPlanes }],
]);
const unityMaterialPreview = new Map([
  ['metallic', 'Prototype metal sweep with independent alpha coverage and bronze, silver, or gold tint.'],
  ['shadow', 'Prototype cutout shadow with tint, softness, distance, and direction.'],
  ['aura', 'Prototype rim from the plane alpha or warm light within a custom alpha mask.'],
  ['glint', 'Prototype glint with alpha coverage.'],
]);
const unityMaterialSupport = new Set(unityMaterialPreview.keys());
const skippedInUnity = 'The current Unity renderer omits this effect.';
const posterFallback = 'Collection uses the saved poster without a live effect.';

export const cardEffectCatalog = artEffects.map(effect => ({
  ...effect,
  ...(effectPlacement.get(effect.id) ?? { defaultTarget: 'mid', allowedTargets: allArtPlanes }),
  status: 'experimental',
  availability: { studio: 'live', collection: 'poster', unity: unityMaterialSupport.has(effect.id) ? 'prototype' : 'pending' },
  runtime: { web: 'Live Studio preview', collection: posterFallback, unity: unityMaterialPreview.get(effect.id) ?? skippedInUnity },
}));

export function cardEffectSupportsPlane(effect, plane) {
  return effect.allowedTargets.includes(plane.startsWith('extra-') ? 'custom' : plane);
}

export const cardEffectPresets = [
  { id: 'bronze-reflection', label: 'Bronze reflection', summary: 'One warm metal pass, kept close to the illustration.', effects: ['metallic'], tone: 'bronze' },
  { id: 'silver-reflection', label: 'Silver reflection', summary: 'A clean silver sweep with no added glow.', effects: ['metallic'], tone: 'silver' },
  { id: 'gilded-portrait', label: 'Gilded portrait', summary: 'Gold reflection and a restrained silhouette aura.', effects: ['metallic', 'aura'], tone: 'gold' },
  { id: 'gallery-etch', label: 'Gallery etch', summary: 'Fine engraving as a single surface treatment.', effects: ['gallery-etch'] },
  { id: 'soft-holo', label: 'Soft holo', summary: 'A quiet silver sheen for a clean card surface.', effects: ['soft-holo'] },
  { id: 'living-full-art', label: 'Living full art', summary: 'Depth shadow, warm rim and a few controlled glints.', effects: ['shadow', 'aura', 'glint'] },
];

export const cardEffectEngineNotes = [
  {
    id: 'pointer-sheen', label: 'Pointer-reactive sheen', status: 'CSS live',
    summary: 'Card tilt, light position, phase angle and delayed glints follow a smoothed pointer pose; CSS gradients, blend modes and filters build the material layers.',
  },
  {
    id: 'mask-composition', label: 'Mask composition', status: 'CSS live',
    summary: 'Each selected artwork plane can carry independent alpha-masked foil passes; reverse-field subtracts a protected alpha region from the foil coverage.',
  },
  {
    id: 'foil-reference-families', label: 'Foil family recipes', status: 'CSS live',
    summary: 'Soft holo, reverse, cosmos, rainbow, radiant, gilded, prismatic, gallery, shard and sunpillar recipes combine as cards rather than one hard-coded rarity skin.',
  },
  {
    id: 'shadowbox', label: 'Shadowbox relief · 64×64', status: 'WebGL engine',
    summary: 'Needs a depth map and disjoint depth ranges for background and subject planes.',
  },
  {
    id: 'stencil-breakout', label: 'True stencil breakout', status: 'WebGL engine',
    summary: 'Needs an authored breakout plane and a GPU stencil aperture; the current class frames use SVG ornaments and CSS masks.',
  },
  {
    id: 'cellular-marble', label: 'Cellular marble + PD', status: 'CSS approximation live',
    summary: 'The live recipe uses layered color pools with damped motion; exact cellular noise belongs in GLSL.',
  },
  {
    id: 'oklab-discs', label: 'Indexed discs + OkLab prisms', status: 'CSS approximation live',
    summary: 'The live dot field shifts with tilt; per-disc angle selection and OkLab interpolation belong in GLSL.',
  },
  {
    id: 'depth-flairs', label: 'Depth-aware Living Flair', status: 'CSS live',
    summary: 'Procedural particles are interleaved with the back, atmosphere, subject and front planes. A separate overflow pass crosses the ornamental frame; reduced-motion preferences keep the particles still.',
  },
  {
    id: 'arcanist-runic-orbits', label: 'Arcanist runic orbits', status: 'CSS live',
    summary: 'The Arcanist frame draws a rune ring around the fixed mana-crystal socket and separate rear/front orbital passes around the art. Orbit speed is controllable; no image or mask upload is required, and reduced-motion preferences stop the animation.',
  },
  {
    id: 'plane-shadow', label: 'Per-plane cutout shadow', status: 'CSS live',
    summary: 'A directional drop shadow reads the source PNG alpha, so every cutout plane can cast its own restrained contact shadow without asking the artist for a duplicate mask.',
  },
  {
    id: 'ui-plane', label: 'Depth-safe card UI', status: 'DOM and SVG live',
    summary: 'Name, rules and frame remain crisp above the artwork; CanvasTexture is only needed if the UI moves into a WebGL scene.',
  },
];

export const cardFrameEffect = {
  id: 'frame-holo', label: 'Frame foil', category: 'Frame',
  summary: 'A separate reflective pass clipped to the frame geometry.',
  authorInputs: ['No image mask; the selected card frame supplies its own trim mask.'],
  promptHints: ['foil frame', 'holographic trim', 'frame-only reflection'],
  defaultTarget: 'frame', allowedTargets: ['frame'], status: 'experimental',
  availability: { studio: 'live', collection: 'poster', unity: 'prototype' },
  runtime: { web: 'Live Studio preview', collection: posterFallback, unity: 'Prototype foil on the generic Unity frame.' },
};

export const cardMotionEffect = {
  id: 'living-flair', label: 'Living Flair', category: 'Motion',
  summary: 'Optional Spirit motes drift independently between selected depth planes. No other particle silhouette is currently active.',
  activation: 'Persistent card cosmetic: stays visible whenever the equipped card is rendered. Triggered battle-only animations are a separate effect type.',
  authorInputs: ['Choose a color and target planes for the active Spirit motes. The mote texture is game-generated; no particle raster or mask is required. Other particle silhouettes are unavailable until their visual remakes pass independent review. Add a transparent author layer only when the scene needs a unique authored silhouette or gesture.'],
  promptHints: ['living full art', 'depth-aware Spirit motes', 'soft luminous motes', 'multi-plane ambient motion', 'back and foreground motes', 'card cosmetic', 'crossing the frame'],
  textureOptions: activeCardParticleTextures.map(({ id, label }) => ({ id, label })),
  colorOptions: cardParticleColors.map(({ id, label, value }) => ({ id, label, value })),
  presets: cardParticlePresets,
  planes: ['back', 'smoke', 'mid', 'front'],
  defaultTarget: 'front', allowedTargets: allArtPlanes, status: 'experimental',
  availability: { studio: 'live', collection: 'poster', unity: 'partial' },
  runtime: { web: 'Live Studio preview', collection: posterFallback, unity: 'The inspection prototype draws procedural streams by depth. Bushi frame petals and arcane circles are pending.' },
};

export function retrieveCardEffects(query = '') {
  const terms = String(query).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (!terms.length) return cardEffectCatalog;
  return [...cardEffectCatalog, cardFrameEffect, cardMotionEffect]
    .map(effect => ({ effect, score: [effect.id, effect.label, effect.category, effect.summary, ...effect.promptHints, ...effect.authorInputs, ...(effect.referenceFamilies ?? []), effect.availability?.unity, ...Object.values(effect.runtime ?? {})]
      .join(' ').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
      .reduce((score, word) => score + (terms.includes(word) ? 1 : 0), 0) }))
    .filter(result => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(result => result.effect);
}
