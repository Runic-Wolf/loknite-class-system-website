import type { ClassLineageRoot, ClassRow } from '../classes/types';
import { cardFrameId } from '../../../shared/card-frame-id.js';
import { veyrLivingFullArt } from '../../../shared/card-demo.js';
import type { FormValues } from './card-editor-form';
import type { CardItem, CardRow } from './types';
import type { SceneSettings } from './card-scene';

type BuildCardEditorPreviewInput = {
  item?: CardItem | undefined;
  values: Partial<FormValues>;
  ownerOptions: Array<ClassRow | ClassLineageRoot>;
  lineages: ClassLineageRoot[];
  initialSlot?: number | undefined;
  demoPreview: boolean;
  previewSettings: SceneSettings;
  isolating: boolean;
};

export function buildCardEditorPreview({
  item,
  values,
  ownerOptions,
  lineages,
  initialSlot,
  demoPreview,
  previewSettings,
  isolating,
}: BuildCardEditorPreviewInput) {
  const requestedOwnerId = values.ownerId || item?.layoutClassId || item?.ownerId;
  const previewOwner = ownerOptions.find(option => option.id === requestedOwnerId)
    ?? lineages.find(root => root.id === requestedOwnerId)
    ?? null;
  const previewRoot = previewOwner?.tier === 'C1'
    ? previewOwner
    : previewOwner
      ? ownerOptions.find(option => option.tier === 'C1' && previewOwner.slot.startsWith(option.slot)) ?? null
      : item
        ? lineages.find(option => Number(option.slot.slice(3)) === item.slot) ?? null
        : null;
  // A new, unassigned class card must stay visually neutral until its class is chosen.
  const previewCategory = values.category ?? item?.category ?? 'class';
  const previewSlot = Number(previewRoot?.slot.slice(3) ?? item?.slot ?? (previewCategory === 'class' ? -1 : initialSlot ?? -1));
  const previewRow: CardRow = {
    id: item?.id ?? 'live-card-preview', name: values.name || '', category: values.category ?? item?.category ?? 'class',
    type: values.type ?? item?.type ?? 'Skill', element: values.element ?? item?.element ?? 'Neutral', cost: values.cost ?? item?.cost ?? '0',
    status: item?.status ?? 'RASCUNHO', workflowStatus: values.workflowStatus ?? item?.workflowStatus ?? 'draft',
    ruleTextPreview: values.ruleText?.slice(0, 280) ?? '', artPath: values.artPath || null,
    visualProfile: values.visualProfile ?? 'framed',
    goldMaskPath: isolating ? null : values.goldMaskPath || null, prismMaskPath: isolating ? null : values.prismMaskPath || null,
    sceneSettings: previewSettings, scenePosterPath: item?.scenePosterPath ?? null,
    sceneBackPath: values.sceneBackPath?.trim() || null, sceneMidPath: values.sceneMidPath?.trim() || null,
    sceneFrontPath: values.sceneFrontPath?.trim() || null, sceneSmokePath: values.sceneSmokePath?.trim() || null,
    ownerId: values.ownerId || item?.ownerId || null, layoutClassId: previewOwner?.id ?? item?.layoutClassId ?? null,
    slot: previewSlot, ownerName: previewOwner?.name ?? previewRoot?.name ?? null,
    ownerTier: previewOwner?.tier ?? (previewRoot ? 'C1' : null),
    ownerSlot: previewOwner?.slot ?? previewRoot?.slot ?? null,
    ownerIcon: previewRoot?.icon ?? null, ownerArtwork: previewRoot?.artwork ?? null,
    nameFontSize: values.nameFontSize ?? 17, typeFontSize: values.typeFontSize ?? 6, elementFontSize: values.elementFontSize ?? 6,
    ruleFontSize: values.ruleFontSize ?? 10, flavourFontSize: values.flavourFontSize ?? 7,
    ruleTextOffsetY: values.ruleTextOffsetY ?? 0, flavourTextOffsetY: values.flavourTextOffsetY ?? 0,
    artZoomPercent: values.artZoomPercent ?? 100, artOffsetXPercent: values.artOffsetXPercent ?? 0, artOffsetYPercent: values.artOffsetYPercent ?? 0,
    artFlipX: values.artFlipX ?? false,
  };
  const mageFullArt = previewRow.visualProfile === 'full-art-v1' && (previewRow.ownerSlot
    ? /^C1_4(?:\/|$)/.test(previewRow.ownerSlot) : previewRow.category === 'class' && previewRow.slot === 4);
  const livePreviewRow: CardRow = demoPreview ? {
    ...previewRow,
    name: values.name || veyrLivingFullArt.title,
    category: values.ownerId ? previewRow.category : 'neutral',
    type: (values.type || veyrLivingFullArt.type) as CardRow['type'],
    element: (values.element || veyrLivingFullArt.element) as CardRow['element'],
    cost: (values.cost || veyrLivingFullArt.cost) as CardRow['cost'],
    ruleTextPreview: (values.ruleText || veyrLivingFullArt.ruleText).slice(0, 280),
    flavourTextPreview: values.flavourText || veyrLivingFullArt.flavourText,
    artPath: null,
    ...(!values.ownerId ? {
      ownerId: null, layoutClassId: null, ownerName: null, ownerTier: null, ownerSlot: null, ownerIcon: null, ownerArtwork: null,
    } : {}),
    visualProfile: 'full-art-v1',
    sceneSettings: previewSettings,
    scenePosterPath: veyrLivingFullArt.paths.poster,
    sceneBackPath: veyrLivingFullArt.paths.back,
    sceneSmokePath: veyrLivingFullArt.paths.smoke,
    sceneMidPath: veyrLivingFullArt.paths.mid,
    sceneFrontPath: veyrLivingFullArt.paths.front,
  } : previewRow;

  return {
    previewRow,
    livePreviewRow,
    mageFullArt,
    previewFrameId: cardFrameId(previewRow.ownerSlot),
  };
}
