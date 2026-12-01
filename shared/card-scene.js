import { cardEffectCatalog, cardEffectSupportsPlane } from './card-effects.js';
import { defaultCardParticleTexture, isActiveCardParticleTexture, isCardParticleColor, isCardParticleTexture } from './card-particles.js';

export const sceneLayerPaths = {
  back: 'sceneBackPath',
  smoke: 'sceneSmokePath',
  mid: 'sceneMidPath',
  front: 'sceneFrontPath',
};

export const maxScenePlanes = 11;

export function isCustomSceneLayer(layer) {
  if (typeof layer !== 'string' || !/^extra-\d{2}$/.test(layer)) return false;
  const index = Number(layer.slice(-2));
  return index >= 5 && index <= maxScenePlanes;
}

export const sceneLayerBounds = {
  x: [-50, 50],
  y: [-50, 50],
  zoom: [50, 200],
  opacity: [0, 100],
  depth: [-500, 500],
};

/** Screen-space offsets used only while visually inspecting the scene stack. */
export function sceneStackFanOffset(depthOffset, pinned = false) {
  const factor = pinned ? 0 : Math.max(-1, Math.min(1, depthOffset / 160));
  // Percentages keep the exploded stack proportional to the card at every preview size.
  return { x: factor * 21.5, y: factor * 4.5 };
}

const depths = { back: 0, smoke: 75, mid: 160, front: 340 };

export const sceneFoilMaterials = cardEffectCatalog.map(({ id }) => id);
const cardEffectsById = new Map(cardEffectCatalog.map(effect => [effect.id, effect]));

/** @typedef {{ sceneBackPath?: string | null, sceneSmokePath?: string | null, sceneMidPath?: string | null, sceneFrontPath?: string | null, sceneSettings?: object | null }} SceneSourcePaths */

/** @param {SceneSourcePaths} paths */
function hasCutoutSource({ sceneSmokePath, sceneMidPath, sceneFrontPath, sceneSettings }) {
  const hasExtra = Object.entries(sceneSettings ?? {}).some(([id, settings]) =>
    isCustomSceneLayer(id) && typeof settings?.sourcePath === 'string' && settings.sourcePath.trim());
  return hasExtra || [sceneSmokePath, sceneMidPath, sceneFrontPath].some(path => path?.trim());
}

/** @param {SceneSourcePaths} paths */
export function hasSceneSources(paths) {
  return Boolean(paths.sceneBackPath?.trim()) || hasCutoutSource(paths);
}

/** @param {SceneSourcePaths} paths */
export function hasLayeredScene(paths) {
  return Boolean(paths.sceneBackPath?.trim()) && hasCutoutSource(paths);
}

function validMaskPath(path) {
  return typeof path === 'string' && path.length <= 1024 && path.startsWith('media_vault/')
    && !path.includes('\\') && !path.includes(':')
    && !path.split('/').some(part => !part || part === '.' || part === '..' || /[<>"|?*\x00-\x1f]/.test(part));
}

export function defaultSceneLayer(layer) {
  const extraIndex = isCustomSceneLayer(layer) ? Number(layer.slice(-2)) : null;
  const depth = depths[layer] ?? (extraIndex == null ? 220 : 160 + (extraIndex - 4) * 30);
  return { x: 0, y: 0, zoom: 100, opacity: 100, depth, visible: true, ...(layer === 'front' ? { followFocusPlane: true } : {}) };
}

/**
 * Split the retired front.flair flag into its two historical meanings.
 * A legacy card keeps its foreground breakout, and Bushi artwork keeps its
 * frame petals when both were visible before the fields became independent.
 * New writes should use breakout and back.framePetals explicitly.
 */
export function normalizeLegacySceneFlair(settings, { hasFrontSource = false, bushiFrame = false } = {}) {
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) return settings;
  const legacyFront = settings.front;
  if (!legacyFront || typeof legacyFront !== 'object' || !Object.hasOwn(legacyFront, 'flair')) return settings;

  const legacyFlair = legacyFront.flair === true;
  const front = { ...legacyFront, breakout: legacyFront.breakout ?? legacyFlair };
  delete front.flair;
  const next = { ...settings, front };
  if (legacyFlair && hasFrontSource && bushiFrame && legacyFront.visible
    && !Object.hasOwn(settings.back ?? {}, 'framePetals')) {
    next.back = { ...defaultSceneLayer('back'), ...settings.back, framePetals: true };
  }
  return next;
}

/**
 * New effect assignments must follow the catalog's plane contract. Unchanged
 * legacy assignments remain writable so unrelated edits do not strand cards;
 * the author must remove an incompatible pass before moving or retuning it.
 */
export function validNewSceneEffectTargets(settings, previousSettings = null) {
  if (settings == null) return true;
  return Object.entries(settings).every(([layer, values]) =>
    Object.entries(values?.foilPasses ?? {}).every(([material, pass]) => {
      const effect = cardEffectsById.get(material);
      if (!effect || cardEffectSupportsPlane(effect, layer)) return true;
      const previous = previousSettings?.[layer]?.foilPasses?.[material];
      if (!previous || Object.keys(previous).length !== Object.keys(pass).length) return false;
      return Object.entries(pass).every(([key, value]) => previous[key] === value);
    }));
}

/** New Flair assignments use active particle textures; unchanged legacy textures remain editable. */
export function validNewSceneParticleTextures(settings, previousSettings = null) {
  if (settings == null) return true;
  if (settings.back?.framePetals === true && previousSettings?.back?.framePetals !== true) return false;
  return Object.entries(settings).every(([layer, values]) => {
    if (!values?.particles) return true;
    const texture = values.particleTexture ?? defaultCardParticleTexture;
    if (isActiveCardParticleTexture(texture)) return true;
    const previous = previousSettings?.[layer];
    return previous?.particles === true && previous.particleTexture === texture;
  });
}

export function validSceneSettings(settings) {
  if (settings == null) return true;
  if (typeof settings !== 'object' || Array.isArray(settings) || Object.keys(settings).length > maxScenePlanes) return false;
  return Object.entries(settings).every(([layer, values]) => {
    const custom = isCustomSceneLayer(layer);
    if ((!Object.hasOwn(sceneLayerPaths, layer) && !custom) || !values || typeof values !== 'object' || Array.isArray(values)) return false;
    const baseFields = [...Object.keys(sceneLayerBounds), 'visible'];
    const optionalFields = ['foilMaterial', 'foilMaskPath', 'foilPasses', 'breakout', 'breakoutOverRules', 'flair', 'followFocusPlane', 'particles', 'particleTexture', 'particleColor', 'frameFoil', 'framePetals', 'arcaneFlairSpeed', 'inheritFocusAura', 'focusLayer', 'tilt', 'custom', 'sourcePath', 'label'];
    const keys = Object.keys(values);
    if (baseFields.some(key => !Object.hasOwn(values, key)) || keys.some(key => !baseFields.includes(key) && !optionalFields.includes(key))) return false;
    if (custom && (values.custom !== true || typeof values.label !== 'string' || !values.label.trim() || values.label.length > 48
      || !(values.sourcePath == null || values.sourcePath === '' || validMaskPath(values.sourcePath)))) return false;
    if (!custom && ['custom', 'sourcePath', 'label'].some(key => Object.hasOwn(values, key))) return false;
    if (typeof values.visible !== 'boolean') return false;
    if (Object.hasOwn(values, 'flair') && (layer !== 'front' || typeof values.flair !== 'boolean')) return false;
    if (Object.hasOwn(values, 'breakout') && ((layer !== 'front' && !custom) || typeof values.breakout !== 'boolean')) return false;
    if (Object.hasOwn(values, 'breakoutOverRules') && ((layer !== 'front' && !custom) || typeof values.breakoutOverRules !== 'boolean')) return false;
    if (Object.hasOwn(values, 'followFocusPlane') && ((layer !== 'front' && !custom) || typeof values.followFocusPlane !== 'boolean')) return false;
    if (Object.hasOwn(values, 'particles') && typeof values.particles !== 'boolean') return false;
    if (Object.hasOwn(values, 'particleTexture') && !isCardParticleTexture(values.particleTexture)) return false;
    if (Object.hasOwn(values, 'particleColor') && !isCardParticleColor(values.particleColor)) return false;
    if (Object.hasOwn(values, 'tilt') && (layer !== 'back' || typeof values.tilt !== 'boolean')) return false;
    if (Object.hasOwn(values, 'framePetals') && (layer !== 'back' || typeof values.framePetals !== 'boolean')) return false;
    if (Object.hasOwn(values, 'inheritFocusAura') && ((layer !== 'front' && !custom) || typeof values.inheritFocusAura !== 'boolean')) return false;
    if (Object.hasOwn(values, 'arcaneFlairSpeed') && (layer !== 'back' || !Number.isInteger(values.arcaneFlairSpeed) || values.arcaneFlairSpeed < 0 || values.arcaneFlairSpeed > 100)) return false;
    if (Object.hasOwn(values, 'frameFoil') && (layer !== 'back' || !Number.isInteger(values.frameFoil) || values.frameFoil < 0 || values.frameFoil > 100)) return false;
    if (Object.hasOwn(values, 'focusLayer') && (layer !== 'back' || (!Object.hasOwn(sceneLayerPaths, values.focusLayer) && !isCustomSceneLayer(values.focusLayer)))) return false;
    if (!Object.entries(sceneLayerBounds).every(([key, [min, max]]) =>
      Number.isInteger(values[key]) && values[key] >= min && values[key] <= max)) return false;
    if (Object.hasOwn(values, 'foilMaterial') && values.foilMaterial !== null && !['metallic', 'prism'].includes(values.foilMaterial)) return false;
    if (Object.hasOwn(values, 'foilMaskPath') && values.foilMaskPath != null && values.foilMaskPath !== '') {
      if (!validMaskPath(values.foilMaskPath)) return false;
    }
    if (Object.hasOwn(values, 'foilPasses')) {
      if (!values.foilPasses || typeof values.foilPasses !== 'object' || Array.isArray(values.foilPasses)) return false;
      if (!Object.entries(values.foilPasses).every(([material, pass]) => {
        if (!sceneFoilMaterials.includes(material) || !pass || typeof pass !== 'object' || Array.isArray(pass)) return false;
        const keys = Object.keys(pass);
        if (keys.some(key => !['maskPath', 'phasePath', 'intensity', 'tone', 'shadowColor', 'shadowBlur', 'shadowDistance', 'shadowAngle'].includes(key)) || keys.length < 2 || keys.length > 8) return false;
        if (pass.maskPath !== null && !validMaskPath(pass.maskPath)) return false;
        if (Object.hasOwn(pass, 'phasePath') && material !== 'phase') return false;
        if (Object.hasOwn(pass, 'phasePath') && pass.phasePath !== null && !validMaskPath(pass.phasePath)) return false;
        if (!Number.isInteger(pass.intensity) || pass.intensity < 0 || pass.intensity > 100) return false;
        if (Object.hasOwn(pass, 'tone') && (material !== 'metallic' || !['tier', 'bronze', 'silver', 'gold'].includes(pass.tone))) return false;
        if (Object.hasOwn(pass, 'shadowColor') && (material !== 'shadow' || typeof pass.shadowColor !== 'string' || !/^#[\da-f]{6}$/i.test(pass.shadowColor))) return false;
        if (Object.hasOwn(pass, 'shadowBlur') && (material !== 'shadow' || !Number.isInteger(pass.shadowBlur) || pass.shadowBlur < 0 || pass.shadowBlur > 24)) return false;
        if (Object.hasOwn(pass, 'shadowDistance') && (material !== 'shadow' || !Number.isInteger(pass.shadowDistance) || pass.shadowDistance < 0 || pass.shadowDistance > 24)) return false;
        if (Object.hasOwn(pass, 'shadowAngle') && (material !== 'shadow' || !Number.isInteger(pass.shadowAngle) || pass.shadowAngle < 0 || pass.shadowAngle > 359)) return false;
        return true;
      })) return false;
    }
    return true;
  });
}
