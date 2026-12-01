import { cardMasks } from '../../../shared/card-masks.js';
import {
  cardParticlePresets, defaultCardParticleColor, defaultCardParticleTexture, resolveCardParticleTexture,
} from '../../../shared/card-particles.js';
import { defaultSceneSettingsFor } from './card-editor-scene-model';
import { foilOptions, layerFoilPasses, type SceneFoil, type SceneFoilPass, type SceneLayer, type SceneLayerSettings, type SceneSettings } from './card-scene';

type FinishPlane = { id: SceneLayer };
type ParticlePreset = typeof cardParticlePresets[number];
type LivingFinish = { foil: number; arcaneFlairSpeed?: number };

export function toggleSceneParticleFlight(settings: SceneSettings, planes: readonly FinishPlane[], enabled: boolean): SceneSettings {
  return {
    ...settings,
    ...Object.fromEntries(planes.map(({ id }) => {
      const layer = defaultSceneSettingsFor(id, settings[id]);
      return [id, {
        ...layer,
        particles: enabled,
        ...(enabled ? {
          particleTexture: resolveCardParticleTexture(layer.particleTexture ?? defaultCardParticleTexture),
          particleColor: layer.particleColor ?? defaultCardParticleColor,
        } : {}),
      }];
    })),
  };
}

export function applySceneParticlePreset(
  settings: SceneSettings,
  planes: readonly FinishPlane[],
  preset: ParticlePreset,
  living?: LivingFinish,
): SceneSettings {
  const next: SceneSettings = { ...settings };
  for (const { id } of planes) {
    const material = preset.layers[id as keyof typeof preset.layers] ?? preset.layers.front;
    const layer = defaultSceneSettingsFor(id, settings[id]);
    next[id] = {
      ...layer,
      particles: true,
      particleTexture: material.texture,
      particleColor: material.color,
    };
    if (living && id === 'mid') {
      const passes = layerFoilPasses(layer);
      next[id] = { ...next[id], foilMaterial: null, foilMaskPath: null, foilPasses: {
        ...passes, shadow: passes.shadow ?? { intensity: 32, maskPath: null },
      } };
    }
  }
  if (living) next.back = {
    ...defaultSceneSettingsFor('back', next.back), frameFoil: living.foil, framePetals: false,
    ...('arcaneFlairSpeed' in living ? { arcaneFlairSpeed: living.arcaneFlairSpeed } : {}),
  };
  return next;
}

export function changeSceneFoilPass(
  settings: SceneSettings,
  layer: SceneLayer,
  material: SceneFoil,
  intensity: number,
  patch: Partial<SceneFoilPass>,
): SceneSettings {
  const current = defaultSceneSettingsFor(layer, settings[layer]);
  const passes = layerFoilPasses(current);
  return { ...settings, [layer]: {
    ...current, foilMaterial: null, foilMaskPath: null,
    foilPasses: { ...passes, [material]: { maskPath: null, ...passes[material], ...patch, intensity } },
  } };
}

export function toggleSceneFoilPass(settings: SceneSettings, layer: SceneLayer, material: SceneFoil): SceneSettings {
  const current = defaultSceneSettingsFor(layer, settings[layer]);
  const passes = layerFoilPasses(current);
  if (passes[material]) {
    const nextPasses = { ...passes };
    delete nextPasses[material];
    return { ...settings, [layer]: { ...current, foilMaterial: null, foilMaskPath: null, foilPasses: nextPasses } };
  }
  const option = foilOptions.find(entry => entry.id === material);
  const maskPath = cardMasks.find(mask => mask.id === option?.defaultMaskId)?.path ?? null;
  return { ...settings, [layer]: {
    ...current, foilMaterial: null, foilMaskPath: null,
    foilPasses: { ...passes, [material]: {
      maskPath, intensity: option?.intensity ?? 50,
      ...(material === 'metallic' ? { tone: 'tier' as const } : {}),
      ...(option && 'defaultPass' in option ? option.defaultPass : {}),
    } },
  } };
}

export function applySceneFoilPreset(
  settings: SceneSettings,
  layer: SceneLayer,
  materials: readonly SceneFoil[],
  tone?: SceneFoilPass['tone'],
): SceneSettings {
  const current: SceneLayerSettings = defaultSceneSettingsFor(layer, settings[layer]);
  const passes = Object.fromEntries(materials.map(material => {
    const option = foilOptions.find(entry => entry.id === material);
    return [material, {
      maskPath: cardMasks.find(mask => mask.id === option?.defaultMaskId)?.path ?? null,
      intensity: option?.intensity ?? 50,
      ...(material === 'metallic' ? { tone: tone ?? 'tier' as const } : {}),
      ...(option && 'defaultPass' in option ? option.defaultPass : {}),
    }];
  })) as Partial<Record<SceneFoil, SceneFoilPass>>;
  return { ...settings, [layer]: { ...current, foilMaterial: null, foilMaskPath: null, foilPasses: passes } };
}
