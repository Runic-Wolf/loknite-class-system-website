import { maxScenePlanes } from './card-scene.js';

export const artBriefLimits = { scene: 1000, gesture: 240, subject: 240, palette: 240, finishFocus: 240 };
export const emptyArtBrief = { scene: '', gesture: '', subject: '', palette: '', finishFocus: '' };

/** @typedef {typeof emptyArtBrief & { planeCount: number }} CardArtBrief */

export function validCardArtBrief(brief) {
  if (brief == null) return true;
  if (typeof brief !== 'object' || Array.isArray(brief)) return false;
  const { planeCount, ...fields } = brief;
  return Number.isInteger(planeCount) && planeCount >= 1 && planeCount <= maxScenePlanes
    && Object.keys(fields).length === Object.keys(artBriefLimits).length
    && Object.entries(artBriefLimits).every(([key, limit]) =>
      Object.hasOwn(fields, key) && typeof fields[key] === 'string' && fields[key].length <= limit);
}
