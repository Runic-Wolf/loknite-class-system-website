export const sceneLayerPaths = {
  back: 'sceneBackPath',
  smoke: 'sceneSmokePath',
  mid: 'sceneMidPath',
  front: 'sceneFrontPath',
};

export const sceneLayerBounds = {
  x: [-50, 50],
  y: [-50, 50],
  zoom: [50, 200],
  opacity: [0, 100],
  depth: [-500, 500],
};

const depths = { back: 0, smoke: 75, mid: 160, front: 340 };

export function defaultSceneLayer(layer) {
  return { x: 0, y: 0, zoom: 100, opacity: 100, depth: depths[layer], visible: true };
}

export function validSceneSettings(settings) {
  if (settings == null) return true;
  if (typeof settings !== 'object' || Array.isArray(settings)) return false;
  return Object.entries(settings).every(([layer, values]) => {
    if (!Object.hasOwn(sceneLayerPaths, layer) || !values || typeof values !== 'object' || Array.isArray(values)) return false;
    const baseFields = [...Object.keys(sceneLayerBounds), 'visible'];
    const optionalFields = ['foilMaterial', 'foilMaskPath'];
    const keys = Object.keys(values);
    if (baseFields.some(key => !Object.hasOwn(values, key)) || keys.some(key => !baseFields.includes(key) && !optionalFields.includes(key))) return false;
    if (typeof values.visible !== 'boolean') return false;
    if (!Object.entries(sceneLayerBounds).every(([key, [min, max]]) =>
      Number.isInteger(values[key]) && values[key] >= min && values[key] <= max)) return false;
    if (Object.hasOwn(values, 'foilMaterial') && values.foilMaterial !== null && !['metallic', 'prism'].includes(values.foilMaterial)) return false;
    if (Object.hasOwn(values, 'foilMaskPath') && values.foilMaskPath != null && values.foilMaskPath !== '') {
      const path = values.foilMaskPath;
      if (typeof path !== 'string' || path.length > 1024 || !path.startsWith('media_vault/') || path.includes('\\') || path.includes(':')
        || path.split('/').some(part => !part || part === '.' || part === '..' || /[<>"|?*\x00-\x1f]/.test(part))) return false;
    }
    return true;
  });
}
