import type { ClassLineageRoot, ClassRow } from '../classes/types';
import type { CardItem } from './types';
import type { SceneLayer } from './card-scene';

export const cardEditorSteps = [
  { id: 'brief', label: 'Art direction', short: 'Brief', heading: 'Write the art brief' },
  { id: 'card', label: 'Card details', short: 'Card', heading: 'Set the card details' },
  { id: 'artwork', label: 'Artwork planes', short: 'Artwork', heading: 'Arrange the artwork' },
  { id: 'finish', label: 'Materials and motion', short: 'Finish', heading: 'Shape the finish' },
  { id: 'review', label: 'Final review', short: 'Review', heading: 'Review before saving' },
] as const;

export type CardEditorStepId = typeof cardEditorSteps[number]['id'];

export type ArtworkChecklistEntry = {
  layer: SceneLayer | null;
  label: string;
  id: string;
  linked: boolean;
};

export type CardEditorStepProgress = Record<CardEditorStepId, {
  state: 'ready' | 'in-progress' | 'pending' | 'required' | 'optional' | 'current';
  label: string;
}>;

export function buildReviewArtworkChecklist({
  visualProfile,
  type,
  artworkChecklist,
  artPath,
}: {
  visualProfile?: string | undefined;
  type?: string | undefined;
  artworkChecklist: ArtworkChecklistEntry[];
  artPath?: string | undefined;
}): ArtworkChecklistEntry[] {
  return visualProfile === 'full-art-v1' && type !== 'Class Mechanic'
    ? artworkChecklist
    : [{ layer: null, label: 'Illustration', id: 'card-artwork-path', linked: Boolean(artPath?.trim()) }];
}

export function resolveCardIntentSummary({
  choice,
  ownerOptions,
  item,
}: {
  choice: string;
  ownerOptions: Array<ClassRow | ClassLineageRoot>;
  item?: Pick<CardItem, 'ownerId' | 'layoutClassId'> | undefined;
}): string {
  if (choice === 'independent') return 'Independent card · no class frame';
  const selectedClass = ownerOptions.find(option => option.id === choice);
  if (selectedClass) return selectedClass.name;
  if (item) {
    return item.ownerId || item.layoutClassId
      ? 'Linked class unavailable in this Vault'
      : 'Independent card · no class frame';
  }
  return 'Choose a class or mark this card independent';
}

export type CardClassIdentityState = 'linked' | 'independent' | 'unavailable' | 'missing';

export type CardClassIdentity = {
  state: CardClassIdentityState;
  label: string;
  familyName: string | null;
  icon: string | null;
  tier: ClassRow['tier'] | null;
};

export function resolveCardClassIdentity({ choice, ownerOptions, lineages, item }: {
  choice: string;
  ownerOptions: Array<ClassRow | ClassLineageRoot>;
  lineages: ClassLineageRoot[];
  item?: Pick<CardItem, 'ownerId' | 'layoutClassId'> | undefined;
}): CardClassIdentity {
  const selectedClass = ownerOptions.find(option => option.id === choice) ?? null;
  const selectedRoot = selectedClass
    ? lineages.find(root => selectedClass.slot === root.slot || selectedClass.slot.startsWith(`${root.slot}/`)) ?? null
    : null;
  const legacyIndependent = Boolean(item && !item.ownerId && !item.layoutClassId);
  const state: CardClassIdentityState = choice === 'independent' || legacyIndependent
    ? 'independent'
    : selectedClass ? 'linked' : choice ? 'unavailable' : 'missing';

  return {
    state,
    label: resolveCardIntentSummary({ choice, ownerOptions, item }),
    familyName: selectedRoot?.name ?? (selectedClass?.tier === 'C1' ? selectedClass.name : null),
    icon: selectedRoot?.icon ?? selectedClass?.icon ?? null,
    tier: selectedClass?.tier ?? null,
  };
}

export function buildCardEditorStepProgress({
  activeStep,
  hasCardTitle,
  hasBriefNotes,
  hasClassIntent,
  hasClassIdentity,
  artworkChecklist,
  activeFinishCount,
  activeFlairPlaneCount,
}: {
  activeStep: CardEditorStepId;
  hasCardTitle: boolean;
  hasBriefNotes: boolean;
  hasClassIntent: boolean;
  hasClassIdentity: boolean;
  artworkChecklist: ArtworkChecklistEntry[];
  activeFinishCount: number;
  activeFlairPlaneCount: number;
}) {
  const linkedArtworkCount = artworkChecklist.filter(entry => entry.linked).length;
  const allArtworkPathsLinked = artworkChecklist.length > 0 && linkedArtworkCount === artworkChecklist.length;
  const briefHasDirection = hasBriefNotes && hasClassIntent;
  const briefHasStarted = hasBriefNotes || hasClassIntent || activeStep === 'brief';
  const artworkHasStarted = linkedArtworkCount > 0 || activeStep === 'artwork';
  const hasFinish = activeFinishCount > 0 || activeFlairPlaneCount > 0;
  const reviewReady = hasCardTitle && hasClassIdentity;

  const stepProgress: CardEditorStepProgress = {
    brief: {
      state: briefHasDirection ? 'ready' : briefHasStarted ? 'in-progress' : 'pending',
      label: briefHasDirection ? 'Direction set' : briefHasStarted ? 'In progress' : 'Not started',
    },
    card: { state: hasCardTitle ? 'ready' : 'required', label: hasCardTitle ? 'Name set' : 'Name needed' },
    artwork: {
      state: allArtworkPathsLinked ? 'ready' : artworkHasStarted ? 'in-progress' : 'pending',
      label: allArtworkPathsLinked ? 'Paths linked' : linkedArtworkCount ? `${linkedArtworkCount}/${artworkChecklist.length} linked` : activeStep === 'artwork' ? 'Add artwork' : 'Not started',
    },
    finish: {
      state: hasFinish ? 'ready' : activeStep === 'finish' ? 'current' : 'optional',
      label: hasFinish ? 'Finish applied' : activeStep === 'finish' ? 'Explore effects' : 'Optional',
    },
    review: {
      state: activeStep === 'review' ? 'current' : reviewReady ? 'ready' : 'required',
      label: activeStep === 'review' ? 'Current step' : !hasCardTitle ? 'Name needed' : !hasClassIntent ? 'Class direction needed' : 'Ready to save',
    },
  };

  return { linkedArtworkCount, allArtworkPathsLinked, briefHasDirection, stepProgress };
}
