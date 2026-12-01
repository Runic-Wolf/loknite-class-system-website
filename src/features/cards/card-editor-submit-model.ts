import type { CardArtBrief } from '../../../shared/card-art-brief.js';
import type { SceneSettings } from './card-scene';
import type { CardCategory, CardCost, CardElement, CardType, CardWorkflowStatus, CardWrite } from './types';
import type { FormValues } from './card-editor-form';

type CardWriteInput = {
  values: FormValues;
  artBrief: Omit<CardArtBrief, 'planeCount'>;
  includeArtBrief: boolean;
  plannedPlaneCount: number;
  sceneSettings: SceneSettings;
  scenePosterPath: string | null;
  originalArtFlipX: boolean;
  isNew: boolean;
  initialSlot: number | undefined;
};

/** Serialize the validated wizard form into the card write contract. */
export function buildCardWrite({
  values, artBrief, includeArtBrief, plannedPlaneCount, sceneSettings, scenePosterPath,
  originalArtFlipX, isNew, initialSlot,
}: CardWriteInput): CardWrite {
  return {
    ...(includeArtBrief ? { artBrief: { ...artBrief, planeCount: plannedPlaneCount } } : {}),
    name: values.name,
    type: values.type as CardType,
    element: values.element as CardElement,
    cost: values.cost as CardCost,
    workflowStatus: values.workflowStatus as CardWorkflowStatus,
    ruleText: values.ruleText,
    flavourText: values.flavourText,
    artPath: values.artPath.trim() || null,
    goldMaskPath: values.goldMaskPath.trim() || null,
    prismMaskPath: values.prismMaskPath.trim() || null,
    sceneSettings: Object.keys(sceneSettings).length ? sceneSettings : null,
    scenePosterPath,
    sceneBackPath: values.sceneBackPath || null,
    sceneMidPath: values.sceneMidPath || null,
    sceneFrontPath: values.sceneFrontPath || null,
    sceneSmokePath: values.sceneSmokePath || null,
    ...(values.type !== 'Class Mechanic' ? { visualProfile: values.visualProfile } : {}),
    tags: values.tags,
    nameFontSize: values.nameFontSize,
    typeFontSize: values.typeFontSize,
    elementFontSize: values.elementFontSize,
    ruleFontSize: values.ruleFontSize,
    flavourFontSize: values.flavourFontSize,
    ruleTextOffsetY: values.ruleTextOffsetY,
    flavourTextOffsetY: values.flavourTextOffsetY,
    artZoomPercent: values.artZoomPercent,
    artOffsetXPercent: values.artOffsetXPercent,
    artOffsetYPercent: values.artOffsetYPercent,
    ...(values.artFlipX !== originalArtFlipX ? { artFlipX: values.artFlipX } : {}),
    ...(isNew ? {
      category: values.category as CardCategory,
      ownerId: values.ownerId || null,
      ...(initialSlot !== undefined ? { slot: initialSlot } : {}),
    } : {}),
  };
}
