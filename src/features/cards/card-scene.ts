import { defaultSceneLayer, isCustomSceneLayer, maxScenePlanes, normalizeLegacySceneFlair } from '../../../shared/card-scene.js';
import { cardEffectCatalog, cardEffectPresets } from '../../../shared/card-effects.js';
import { cardParticleTextures } from '../../../shared/card-particles.js';
import { uploadMedia } from '../../app/api';

export type SceneLayer = string;
export type SceneFoil = typeof cardEffectCatalog[number]['id'];
export type SceneFoilPass = {
  maskPath: string | null;
  phasePath?: string | null;
  intensity: number;
  tone?: 'tier' | 'bronze' | 'silver' | 'gold';
  shadowColor?: string;
  shadowBlur?: number;
  shadowDistance?: number;
  shadowAngle?: number;
};

export type SceneLayerSettings = {
  x: number;
  y: number;
  zoom: number;
  opacity: number;
  depth: number;
  visible: boolean;
  foilMaterial?: 'metallic' | 'prism' | null;
  foilMaskPath?: string | null;
  foilPasses?: Partial<Record<SceneFoil, SceneFoilPass>>;
  breakout?: boolean;
  breakoutOverRules?: boolean;
  /** @deprecated Read only for migrating legacy card records; write breakout instead. */
  flair?: boolean;
  followFocusPlane?: boolean;
  particles?: boolean;
  particleTexture?: typeof cardParticleTextures[number]['id'];
  particleColor?: string;
  frameFoil?: number;
  framePetals?: boolean;
  arcaneFlairSpeed?: number;
  inheritFocusAura?: boolean;
  focusLayer?: SceneLayer;
  tilt?: boolean;
  custom?: true;
  sourcePath?: string | null;
  label?: string;
};

export const foilOptions = cardEffectCatalog.map(effect => ({
  ...effect,
  hint: effect.authorInputs.join(' '),
}));
export const foilPresets = cardEffectPresets;

export function layerFoilPasses(layer: SceneLayerSettings): NonNullable<SceneLayerSettings['foilPasses']> {
  if (layer.foilPasses) return layer.foilPasses;
  const option = foilOptions.find(({ id }) => id === layer.foilMaterial);
  return option ? { [option.id]: { maskPath: layer.foilMaskPath ?? null, intensity: option.intensity } } : {};
}

export type SceneSettings = Partial<Record<SceneLayer, SceneLayerSettings>>;
export type FinishPreviewTarget = { scope: 'art'; layer: SceneLayer } | { scope: 'frame' | 'flairs' };

/** Keep the art and transforms intact while hiding unrelated finishes in the preview. */
export function isolateSceneFinish(settings: SceneSettings, target: FinishPreviewTarget): SceneSettings {
  const snapshot: SceneSettings = {};
  for (const [id, layer] of Object.entries(settings)) {
    if (!layer) continue;
    const showMaterial = target.scope === 'art' && target.layer === id;
    snapshot[id] = {
      ...layer,
      particles: target.scope === 'flairs' && Boolean(layer.particles),
      ...(showMaterial ? {} : { foilPasses: {}, foilMaterial: null, foilMaskPath: null }),
      // Linked lighting is a deliberate two-plane treatment, so suppress it during isolation.
      ...(layer.inheritFocusAura ? { inheritFocusAura: false } : {}),
    };
  }
  if (target.scope !== 'flairs' && snapshot.back) {
    snapshot.back = { ...snapshot.back, arcaneFlairSpeed: 0 };
  }
  if (target.scope !== 'frame') {
    snapshot.back = { ...defaultSceneLayer('back'), ...snapshot.back, frameFoil: 0, framePetals: false };
  }
  return snapshot;
}
export type SceneSources = Partial<Record<SceneLayer, string | null>>;
export type ScenePathField = 'sceneBackPath' | 'sceneSmokePath' | 'sceneMidPath' | 'sceneFrontPath';
export type ScenePathValues = Partial<Record<ScenePathField, string | null>>;
export type SceneLayerDescriptor = { id: SceneLayer; field?: ScenePathField; label: string; hint: string; custom?: boolean };
export type SceneBaseLayerDescriptor = SceneLayerDescriptor & { field: ScenePathField };
export type ScenePlaneSource = SceneLayerDescriptor & { source: string | null; settings: SceneLayerSettings };

export const sceneLayers: readonly SceneBaseLayerDescriptor[] = [
  { id: 'back', field: 'sceneBackPath', label: 'Background', hint: 'The complete background behind the other layers.' },
  { id: 'smoke', field: 'sceneSmokePath', label: 'Smoke and atmosphere', hint: 'Optional transparent layer behind the subjects.' },
  { id: 'mid', field: 'sceneMidPath', label: 'Subjects', hint: 'Characters and other midground elements.' },
  { id: 'front', field: 'sceneFrontPath', label: 'Foreground', hint: 'Elements closest to the viewer.' },
];

export function sceneLayerId(index: number) {
  return `extra-${String(index).padStart(2, '0')}`;
}

export function scenePlanLayerIds(count: number): SceneLayer[] {
  const base: SceneLayer[] = count <= 1 ? ['back']
    : count === 2 ? ['back', 'mid']
      : count === 3 ? ['back', 'mid', 'front']
        : ['back', 'smoke', 'mid', 'front'];
  if (count <= 4) return base;
  return [...base, ...Array.from({ length: Math.min(maxScenePlanes, count) - 4 }, (_, index) => sceneLayerId(index + 5))];
}

export function sceneLayersFor(settings: SceneSettings = {}, minimumCount = 4): SceneLayerDescriptor[] {
  const customIds = Object.keys(settings).filter(isCustomSceneLayer);
  const maxCustomIndex = customIds.reduce((max, id) => Math.max(max, Number(id.slice(-2))), 4);
  const count = Math.min(maxScenePlanes, Math.max(4, minimumCount, maxCustomIndex));
  const custom = Array.from({ length: count - 4 }, (_, index): SceneLayerDescriptor => {
    const id = sceneLayerId(index + 5);
    return {
      id,
      label: settings[id]?.label?.trim() || `Depth plane ${String(index + 5).padStart(2, '0')}`,
      hint: 'Optional transparent visual plane. Keep the full canvas aligned with every other asset.',
      custom: true,
    };
  });
  return [...sceneLayers, ...custom].sort((left, right) => {
    const leftDepth = settings[left.id]?.depth ?? defaultSceneLayer(left.id).depth;
    const rightDepth = settings[right.id]?.depth ?? defaultSceneLayer(right.id).depth;
    return leftDepth - rightDepth || sceneLayers.findIndex(layer => layer.id === left.id) - sceneLayers.findIndex(layer => layer.id === right.id);
  });
}

export function scenePlanesFor(paths: ScenePathValues, settings: SceneSettings = {}, minimumCount = 4): ScenePlaneSource[] {
  return sceneLayersFor(settings, minimumCount).map(layer => {
    const layerSettings = (settings[layer.id] ?? defaultSceneLayer(layer.id)) as SceneLayerSettings;
    const source = layer.field ? paths[layer.field] ?? null : layerSettings.sourcePath ?? null;
    return { ...layer, label: layer.custom ? layerSettings.label?.trim() || layer.label : layer.label, source, settings: layerSettings };
  });
}

export function sceneMediaUrl(path: string | null | undefined) {
  return path ? '/media/' + path.split('/').map(encodeURIComponent).join('/') : null;
}

export async function uploadScenePoster(sources: SceneSources, settings: SceneSettings) {
  const scene = normalizeLegacySceneFlair(settings) as SceneSettings;
  const focusLayerId = scene.back?.focusLayer ?? 'mid';
  const focusLayer = scene[focusLayerId] ?? defaultSceneLayer(focusLayerId) as SceneLayerSettings;
  const planes = await Promise.all(sceneLayersFor(scene).map(async ({ id, label, field }) => {
    const source = field ? sources[id] : scene[id]?.sourcePath ? sceneMediaUrl(scene[id].sourcePath) : null;
    const layer: SceneLayerSettings = scene[id] ?? defaultSceneLayer(id);
    if (!source || !layer.visible || !layer.opacity) return null;
    const image = new Image();
    image.src = source;
    try {
      await image.decode();
    } catch {
      throw new Error(`Could not load the ${label.toLowerCase()} image. Check its path before saving.`);
    }
    return { id, image, layer };
  }));

  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 1400;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize the scene poster.');
  for (const plane of planes) {
    if (!plane) continue;
    const { id, image, layer } = plane;
    const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    const isBreakout = layer.breakout ?? false;
    const followsFocus = isBreakout && (layer.followFocusPlane ?? true) && id !== focusLayerId;
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    if (followsFocus) {
      ctx.translate(canvas.width * focusLayer.x / 100, canvas.height * focusLayer.y / 100);
      ctx.scale(focusLayer.zoom / 100, focusLayer.zoom / 100);
    }
    ctx.translate(canvas.width * layer.x / 100, canvas.height * layer.y / 100);
    ctx.scale(layer.zoom / 100, layer.zoom / 100);
    ctx.globalAlpha = layer.opacity / 100;
    ctx.drawImage(image, -width / 2, -height / 2, width, height);
    ctx.restore();
  }
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(value => value ? resolve(value) : reject(new Error('Could not generate the scene poster.')), 'image/webp', 0.92);
  });
  const result = await uploadMedia(new File([blob], 'scene-poster.webp', { type: blob.type }));
  return result.path;
}
