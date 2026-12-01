import { cardEffectCatalog } from '../../../shared/card-effects.js';
import { cardMasks } from '../../../shared/card-masks.js';
import { cardParticleColors, cardParticleTextures, defaultCardParticleColor, resolveCardParticleTexture } from '../../../shared/card-particles.js';
import { defaultSceneLayer } from '../../../shared/card-scene.js';
import { layerFoilPasses, type SceneLayer, type SceneSettings } from './card-scene';

export type ArtPromptPlane = { id: SceneLayer; label: string };

function maskRecipe(maskPath: string | null) {
  if (!maskPath) return { mode: 'whole artwork plane', source: 'the plane PNG alpha' };
  const catalogMask = cardMasks.find(mask => mask.path === maskPath);
  return catalogMask
    ? { mode: 'selected catalog mask', label: catalogMask.label, assignedInStudio: true }
    : { mode: 'author-uploaded mask', assignedInStudio: true };
}

export function activeArtEffectRecipes(settings: SceneSettings, planes: ArtPromptPlane[]) {
  return cardEffectCatalog.flatMap(effect => {
    const placements = planes.flatMap(({ id, label }) => {
      const layer = settings[id];
      const pass = layer ? layerFoilPasses(layer)[effect.id] : undefined;
      if (!pass) return [];

      return [{
        plane: id,
        planeLabel: label,
        intensityPercent: pass.intensity,
        coverage: maskRecipe(pass.maskPath),
        ...(effect.id === 'metallic' ? { metalTone: pass.tone ?? 'tier' } : {}),
        ...(effect.id === 'phase' ? {
          phaseTexture: pass.phasePath
            ? { source: 'custom tileable texture', assignedInStudio: true }
            : { source: 'game material default', assignedInStudio: false },
        } : {}),
        ...(effect.id === 'shadow' ? {
          shadow: {
            tint: pass.shadowColor ?? '#17111f',
            softnessPx: pass.shadowBlur ?? 9,
            distancePx: pass.shadowDistance ?? 8,
            directionDegrees: pass.shadowAngle ?? 135,
          },
        } : {}),
      }];
    });

    return placements.length ? [{ ...effect, placements, layers: placements.map(placement => placement.plane) }] : [];
  });
}

export function activeParticleRecipes(settings: SceneSettings, planes: ArtPromptPlane[]) {
  return planes.flatMap(({ id, label }) => {
    const layer = settings[id];
    if (!layer?.particles) return [];
    const textureId = resolveCardParticleTexture(layer.particleTexture);
    const texture = cardParticleTextures.find(option => option.id === textureId);
    const colorHex = layer.particleColor ?? defaultCardParticleColor;
    const color = cardParticleColors.find(option => option.value === colorHex);
    return [{
      plane: id,
      planeLabel: label,
      texture: texture?.label ?? 'Spirit motes',
      color: color?.label ?? colorHex,
      colorHex,
    }];
  });
}

export function artPlaneRecipe(settings: SceneSettings, planes: ArtPromptPlane[]) {
  return planes.map(({ id, label }, index) => {
    const defaults = defaultSceneLayer(id);
    const layer = settings[id];
    const plane: Record<string, unknown> = {
      id,
      label,
      orderBackToFront: index + 1,
      depth: layer?.depth ?? defaults.depth,
      transform: {
        xPercent: layer?.x ?? defaults.x,
        yPercent: layer?.y ?? defaults.y,
        zoomPercent: layer?.zoom ?? defaults.zoom,
        opacityPercent: layer?.opacity ?? defaults.opacity,
      },
      visibleInPreview: layer?.visible ?? defaults.visible,
    };

    if (id === 'front' || id.startsWith('extra-')) {
      plane.frameBreakout = {
        enabled: layer?.breakout ?? false,
        followsFocusPlane: layer?.followFocusPlane ?? (id === 'front'),
        mayOverlapRules: layer?.breakoutOverRules ?? false,
      };
    }

    return plane;
  });
}
