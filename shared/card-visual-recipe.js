import { cardEffectCatalog } from './card-effects.js';
import { defaultCardParticleColor, defaultCardParticleTexture, resolveCardParticleTexture } from './card-particles.js';
import { defaultSceneLayer, isCustomSceneLayer, normalizeLegacySceneFlair, sceneLayerPaths, validSceneSettings } from './card-scene.js';

export const visualRecipeVersion = 1;
const roles = { back: 'background', smoke: 'atmosphere', mid: 'subject', front: 'foreground' };

/** Normalize stored card presentation without bringing browser URLs or CSS into the recipe. */
export function normalizeCardVisualRecipe(card, { frameId, visualRevision }) {
  const storedSettings = card.sceneSettings ?? {};
  if (!validSceneSettings(storedSettings)) throw new Error('Invalid card scene settings.');
  if (!card.id || typeof frameId !== 'string' || !frameId || !Number.isInteger(visualRevision) || visualRevision < 1) {
    throw new Error('The visual recipe needs a card ID, frame ID and revision.');
  }
  const settings = normalizeLegacySceneFlair(storedSettings, {
    hasFrontSource: Boolean(card.sceneFrontPath?.trim()),
    bushiFrame: frameId === 'bushi.v1',
  });

  const ids = [...Object.keys(roles), ...Object.keys(settings).filter(isCustomSceneLayer).sort()];
  const layers = ids.flatMap(id => {
    const layer = { ...defaultSceneLayer(id), ...settings[id] };
    const asset = isCustomSceneLayer(id) ? layer.sourcePath : card[sceneLayerPaths[id]];
    if (!asset && (id !== 'back' || !card.artPath)) return [];
    if (!asset) return [{ id, asset: card.artPath, layer: {
      ...defaultSceneLayer(id), foilPasses: layer.foilPasses,
      foilMaterial: layer.foilMaterial, foilMaskPath: layer.foilMaskPath,
    } }];
    return [{ id, asset: asset || card.artPath, layer }];
  }).sort((a, b) => a.layer.depth - b.layer.depth);
  if (!layers.length) throw new Error('The visual recipe needs an artwork source.');

  const requestedFocus = settings.back?.focusLayer ?? 'mid';
  const focusPlaneId = layers.some(({ id }) => id === requestedFocus)
    ? requestedFocus : layers.find(({ id }) => id === 'back')?.id ?? layers[0].id;
  const sources = new Map();
  function assetId(path, role) {
    if (!path) return null;
    const key = role + ':' + path;
    if (!sources.has(key)) sources.set(key, { id: 'asset-' + (sources.size + 1), sourcePath: path, role });
    return sources.get(key).id;
  }

  const effects = [];
  const emitters = [];
  const planes = layers.map(({ id, asset, layer }, order) => {
    const breakout = layer.breakout ?? false;
    const anchorTo = breakout && layer.followFocusPlane !== false && id !== focusPlaneId ? focusPlaneId : null;
    const coverage = layer.foilPasses ?? (layer.foilMaterial ? {
      [layer.foilMaterial]: {
        intensity: cardEffectCatalog.find(effect => effect.id === layer.foilMaterial)?.intensity ?? 50,
        maskPath: layer.foilMaskPath,
      },
    } : {});

    for (const { id: material } of cardEffectCatalog) {
      const pass = coverage[material];
      if (!pass || pass.intensity === 0) continue;
      const { intensity, maskPath, phasePath, ...parameters } = pass;
      effects.push({
        materialId: material, target: id, strength: intensity / 100, parameters,
        coverage: maskPath ? { kind: 'assetAlpha', assetId: assetId(maskPath, 'coverage') } : { kind: 'sourceAlpha' },
        phaseAssetId: assetId(phasePath, 'phase'),
      });
    }
    if (layer.particles) emitters.push({
      target: id, clip: breakout ? 'breakout' : 'art-window',
      texture: resolveCardParticleTexture(layer.particleTexture ?? defaultCardParticleTexture),
      color: layer.particleColor ?? defaultCardParticleColor,
    });
    return {
      id, role: roles[id] ?? 'extra', assetId: assetId(asset, 'art'), order,
      depth: layer.depth / 500, offsetX: layer.x / 100, offsetY: layer.y / 100,
      scale: layer.zoom / 100, opacity: layer.opacity / 100, visible: layer.visible,
      clip: breakout ? 'breakout' : 'art-window', anchorTo,
      ...(breakout && layer.breakoutOverRules ? { breakoutOverRules: true } : {}),
      auraFrom: breakout && layer.inheritFocusAura && id !== focusPlaneId ? focusPlaneId : null,
    };
  });

  const frameFoil = settings.back?.frameFoil ?? 0;
  if (frameFoil > 0) effects.push({
    materialId: 'frame-holo', target: 'frame', strength: frameFoil / 100, coverage: { kind: 'frameGeometry' },
  });
  const posterAssetId = assetId(card.scenePosterPath || card.artPath, 'poster');
  return {
    recipeVersion: visualRecipeVersion, cardId: card.id, visualRevision,
    effectCatalogVersion: 1, layoutId: card.visualProfile ?? 'framed', frameId,
    canvas: { width: 1000, height: 1400, origin: 'top-left', pivotX: .5, pivotY: .5 },
    framing: {
      offsetX: (card.artOffsetXPercent ?? 0) / 100,
      offsetY: (card.artOffsetYPercent ?? 0) / 100,
      scale: (card.artZoomPercent ?? 100) / 100,
      ...(card.artFlipX ? { flipX: true } : {}),
    },
    focusPlaneId, planes, effects, emitters,
    framePetals: false,
    ...(frameId === 'arcanist.v1' && settings.back?.arcaneFlairSpeed > 0
      ? { arcaneFlair: { speed: settings.back.arcaneFlairSpeed / 100 } } : {}),
    posterAssetId, assets: [...sources.values()],
  };
}
