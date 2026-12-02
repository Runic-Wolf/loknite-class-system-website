import { cardMasks } from '../../../shared/card-masks.js';
import { cardParticlePresets, resolveCardParticleTexture } from '../../../shared/card-particles.js';
import { defaultSceneLayer, isCustomSceneLayer } from '../../../shared/card-scene.js';
import { foilOptions, layerFoilPasses, type SceneLayer, type SceneLayerDescriptor, type SceneLayerSettings, type SceneSettings } from './card-scene';
import type { CardEditorStepId } from './card-editor-workflow-model';

export function buildCardEditorFinishState({
  activeStep,
  planeSelection,
  finishPlanes,
  editableSceneLayers,
  activeSceneSettings,
}: {
  activeStep: CardEditorStepId;
  planeSelection: SceneLayer | null;
  finishPlanes: SceneLayerDescriptor[];
  editableSceneLayers: SceneLayerDescriptor[];
  activeSceneSettings: SceneSettings;
}) {
  const selectedLayer = activeStep === 'finish' && !finishPlanes.some(layer => layer.id === planeSelection)
    ? finishPlanes[0]?.id ?? null : planeSelection;
  const selectedSettings: SceneLayerSettings | null = selectedLayer
    ? {
      ...defaultSceneLayer(selectedLayer), ...activeSceneSettings[selectedLayer],
      ...(isCustomSceneLayer(selectedLayer) ? {
        custom: true as const,
        label: activeSceneSettings[selectedLayer]?.label ?? `Depth plane ${selectedLayer.slice(-2)}`,
      } : {}),
    } : null;
  const allParticlePlanesActive = finishPlanes.length > 0
    && finishPlanes.every(({ id }) => activeSceneSettings[id]?.particles ?? false);
  const activeParticlePreset = finishPlanes.length
    ? cardParticlePresets.find(preset => finishPlanes.every(({ id }) => {
      const current = activeSceneSettings[id];
      const material = preset.layers[id as keyof typeof preset.layers]
        ?? (isCustomSceneLayer(id) ? preset.layers.front : undefined);
      return current?.particles
        && resolveCardParticleTexture(current.particleTexture) === material?.texture
        && current.particleColor?.toLowerCase() === material?.color;
    }))?.id ?? null
    : null;
  const linkedMasks = new Map<string, string>();
  for (const { id, label } of editableSceneLayers) {
    const layer = activeSceneSettings[id];
    if (!layer || id !== selectedLayer) continue;
    const passes = layerFoilPasses(layer);
    for (const option of foilOptions) {
      const path = passes[option.id]?.maskPath;
      if (path && !cardMasks.some(mask => mask.path === path) && !linkedMasks.has(path)) {
        linkedMasks.set(path, label + ' · ' + option.label);
      }
    }
  }

  return { selectedLayer, selectedSettings, allParticlePlanesActive, activeParticlePreset, linkedMasks };
}
