import { maxScenePlanes } from './card-scene.js';

export const artBriefLimits = { scene: 1000, gesture: 240, subject: 240, palette: 240, finishFocus: 240 };
export const maxExtraPlaneNames = maxScenePlanes - 4;
export const extraPlaneNameLimit = 100;
/** @type {{ scene: string, gesture: string, subject: string, palette: string, finishFocus: string, extraPlaneNames: string[] }} */
export const emptyArtBrief = { scene: '', gesture: '', subject: '', palette: '', finishFocus: '', extraPlaneNames: [] };

/** @typedef {typeof emptyArtBrief & { planeCount: number }} CardArtBrief */

export function validCardArtBrief(brief) {
  if (brief == null) return true;
  if (typeof brief !== 'object' || Array.isArray(brief)) return false;
  const { planeCount, extraPlaneNames, ...fields } = brief;
  const allowedFields = [...Object.keys(artBriefLimits), 'planeCount', 'extraPlaneNames'];
  return Number.isInteger(planeCount) && planeCount >= 1 && planeCount <= maxScenePlanes
    && Object.keys(brief).every(key => allowedFields.includes(key))
    && Object.keys(fields).length === Object.keys(artBriefLimits).length
    && Object.entries(artBriefLimits).every(([key, limit]) =>
      Object.hasOwn(fields, key) && typeof fields[key] === 'string' && fields[key].length <= limit)
    && (extraPlaneNames === undefined || (Array.isArray(extraPlaneNames)
      && extraPlaneNames.length <= maxExtraPlaneNames
      && extraPlaneNames.every(name => typeof name === 'string' && name.length <= extraPlaneNameLimit)));
}
