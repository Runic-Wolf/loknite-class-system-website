import { defaultSceneLayer, isCustomSceneLayer } from '../../../shared/card-scene.js';
import { veyrLivingFullArt } from '../../../shared/card-demo.js';
import { sceneLayerId, type SceneFoil, type SceneLayer, type SceneLayerSettings, type SceneSettings } from './card-scene';

const demoAssetPrefix = 'media_vault/official/card-demos/veyr-living-full-art/';

/** Merge a plane's defaults with its authored settings, including custom-plane identity. */
export function defaultSceneSettingsFor(layer: SceneLayer, current?: SceneLayerSettings): SceneLayerSettings {
  return {
    ...defaultSceneLayer(layer),
    ...(isCustomSceneLayer(layer) ? {
      custom: true as const,
      label: current?.label ?? `Depth plane ${layer.slice(-2)}`,
      sourcePath: current?.sourcePath ?? null,
    } : {}),
    ...current,
  };
}

/** Merge explicit author choices over reusable preview changes, per scene plane. */
export function mergeSceneSettings(base: SceneSettings, overrides: SceneSettings): SceneSettings {
  return Object.fromEntries(Object.entries({ ...base, ...overrides }).map(([key, layer]) => {
    const id = key as SceneLayer;
    return [id, { ...defaultSceneSettingsFor(id, base[id]), ...layer }];
  })) as SceneSettings;
}

/** Apply one layer patch without dropping its required defaults or metadata. */
export function patchSceneLayerSettings(settings: SceneSettings, layer: SceneLayer, patch: Partial<SceneLayerSettings>): SceneSettings {
  return { ...settings, [layer]: { ...defaultSceneSettingsFor(layer, settings[layer]), ...patch } };
}

/** Reset effects and transforms while retaining a custom plane's name and image. */
export function resetSceneSettingsFor(
  layer: SceneLayer,
  current: SceneLayerSettings | undefined,
  keepComposition = false,
): SceneLayerSettings {
  const defaults = defaultSceneSettingsFor(layer);
  if (!current) return defaults;
  return {
    ...defaults,
    ...(isCustomSceneLayer(layer) ? {
      custom: true as const,
      label: current.label ?? defaults.label,
      sourcePath: current.sourcePath ?? null,
    } : {}),
    ...(keepComposition ? {
      x: current.x, y: current.y, zoom: current.zoom, opacity: current.opacity, depth: current.depth, visible: current.visible,
    } : {}),
  };
}

/** Keep only authored changes from the Veyr preview, removing demo-specific mask paths. */
export function reusableDemoSceneSettings(
  settings: SceneSettings,
  originals: SceneSettings = veyrLivingFullArt.settings as SceneSettings,
): SceneSettings {
  const changed = (value: unknown, original: unknown) => JSON.stringify(value) !== JSON.stringify(original);
  return Object.fromEntries(Object.entries(settings).flatMap(([key, layer]) => {
    if (!layer) return [];
    const id = key as SceneLayer;
    const original = originals[id];
    const { foilPasses, foilMaskPath, ...fields } = layer;
    const changes = Object.fromEntries(Object.entries(fields).filter(([field, value]) =>
      changed(value, original?.[field as keyof SceneLayerSettings])));
    const passes = Object.entries(foilPasses ?? {}).flatMap(([key, value]) => {
      if (!value || !changed(value, original?.foilPasses?.[key as SceneFoil])) return [];
      return [[key, {
        ...value,
        maskPath: value.maskPath?.startsWith(demoAssetPrefix) ? null : value.maskPath,
        phasePath: value.phasePath?.startsWith(demoAssetPrefix) ? null : value.phasePath,
      }]];
    });
    const mask = changed(foilMaskPath, original?.foilMaskPath) && foilMaskPath && !foilMaskPath.startsWith(demoAssetPrefix)
      ? { foilMaskPath } : {};
    if (!Object.keys(changes).length && !passes.length && !Object.keys(mask).length) return [];
    return [[id, {
      ...defaultSceneSettingsFor(id), ...changes, ...mask,
      ...(passes.length ? { foilPasses: Object.fromEntries(passes) } : {}),
    }]];
  })) as SceneSettings;
}

/** Remove one custom plane, compact remaining IDs, and keep the focus plane valid. */
export function removeCustomSceneLayer(settings: SceneSettings, removedLayer: SceneLayer): SceneSettings {
  const entries = Object.entries(settings).filter(([id]) => !isCustomSceneLayer(id) || id !== removedLayer)
    .sort(([left], [right]) => Number(left.slice(-2)) - Number(right.slice(-2)));
  const remap = new Map<string, string>();
  entries.filter(([id]) => isCustomSceneLayer(id)).forEach(([id], index) => remap.set(id, sceneLayerId(index + 5)));
  const next = Object.fromEntries(entries.map(([id, layer]) => [remap.get(id) ?? id, layer])) as SceneSettings;
  const focus = next.back?.focusLayer;
  if (focus === removedLayer) next.back = { ...next.back!, focusLayer: 'mid' };
  else if (focus) {
    const nextFocus = remap.get(focus);
    if (nextFocus) next.back = { ...next.back!, focusLayer: nextFocus };
  }
  return next;
}
