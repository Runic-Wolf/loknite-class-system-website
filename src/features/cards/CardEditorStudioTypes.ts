import type { Ref } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { SceneFoil, SceneFoilPass, SceneLayer, SceneLayerDescriptor, SceneLayerSettings, SceneSettings } from './card-scene';
import type { CardLivingPreset } from './card-living-presets';
import type { FinishTargetScope } from './CardFinishTargets';
import type { PlaneImageCheck } from './CardEditorPlaneLibrary';
import type { CardRow } from './types';
import type { FormValues } from './card-editor-form';

export type CardEditorStudioState = {
  hasPartialScene: boolean;
  demoPreview: boolean;
  activeSceneSettings: SceneSettings;
  finishScope: FinishTargetScope;
  finishTrial: SceneSettings | null;
  finishPlanes: SceneLayerDescriptor[];
  editableSceneLayers: SceneLayerDescriptor[];
  plannedLayerIds: SceneLayer[];
  planeImageChecks: Record<string, PlaneImageCheck>;
  selectedLayer: SceneLayer | null;
  selectedSettings: SceneLayerSettings | null | undefined;
  focusLayerId: SceneLayer;
  plannedPlaneCount: number;
  activeParticlePreset: string | null;
  allParticlePlanesActive: boolean;
  linkedMasks: { path: string; label: string }[];
  mageFullArt: boolean;
  isolateFinish: boolean;
  frameId: string;
  canUndoFinish: boolean;
};

export type CardEditorStudioActions = {
  planePath: (id: SceneLayer, showDemo?: boolean) => string | undefined;
  changeLayer: (layer: SceneLayer, patch: Partial<SceneLayerSettings>) => void;
  updateScene: (update: (current: SceneSettings) => SceneSettings) => void;
  setPosterError: (message: string) => void;
  markUpload: (field: string, active: boolean) => void;
  showScene: () => void;
  showMotion: () => void;
  setSelectedLayer: (layer: SceneLayer | null) => void;
  selectLibraryLayer: (layer: SceneLayer) => void;
  setPlannedPlaneCount: (count: number | ((current: number) => number)) => void;
  setImageCheck: (layer: SceneLayer, path: string, issue: PlaneImageCheck['issue'] | null, available: boolean) => void;
  addLayer: () => void;
  resetSelectedPlane: () => void;
  removeSelectedPlane: () => void;
  applyParticlePreset: (presetId: string, living?: CardLivingPreset) => void;
  toggleParticleFlight: () => void;
  undoFinish: () => void;
  cancelProof: () => void;
  applyProof: () => void;
  selectFrame: () => void;
  selectPlane: (layer: SceneLayer) => void;
  selectFlairs: () => void;
  toggleIsolation: (isolate: boolean) => void;
  changeFoilPass: (layer: SceneLayer, material: SceneFoil, intensity: number, patch: Partial<SceneFoilPass>) => void;
  toggleFoilPass: (layer: SceneLayer, material: SceneFoil) => void;
  applyFoilPreset: (layer: SceneLayer, materials: readonly SceneFoil[], tone?: SceneFoilPass['tone']) => void;
};

export type CardEditorFullArtStudioProps = {
  step: 'artwork' | 'finish';
  visible: boolean;
  card: CardRow;
  values: Partial<FormValues>;
  form: UseFormReturn<FormValues>;
  sceneControls: Ref<HTMLDetailsElement>;
  visualOnly: boolean;
  saving: boolean;
  uploading: boolean;
  state: CardEditorStudioState;
  actions: CardEditorStudioActions;
};

export type CardEditorArtworkStageProps = Pick<CardEditorFullArtStudioProps,
  'values' | 'form' | 'saving' | 'uploading' | 'state' | 'actions'>;

export type CardEditorFinishStageProps = Pick<CardEditorFullArtStudioProps,
  'card' | 'values' | 'saving' | 'uploading' | 'state' | 'actions'>;
