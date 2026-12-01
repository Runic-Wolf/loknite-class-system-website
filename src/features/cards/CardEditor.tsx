import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { ClassLineageRoot, ClassRow } from '../classes/types';
import type { CardItem, CardRow, CardWrite } from './types';
import styles from './cards.module.css';
import { MediaUploadField } from '../../ui/MediaUploadField';
import { checkArtwork } from '../../ui/artwork-files';
import { TagPickerField } from '../tags/TagPickerField';
import { CardFace } from './CardFace';
import { defaultSceneLayer, hasLayeredScene, hasSceneSources, isCustomSceneLayer, maxScenePlanes, normalizeLegacySceneFlair, sceneLayerBounds } from '../../../shared/card-scene.js';
import { cardMasks } from '../../../shared/card-masks.js';
import { cardFrameEffect, cardMotionEffect } from '../../../shared/card-effects.js';
import { foilOptions, isolateSceneFinish, layerFoilPasses, sceneLayerId, sceneLayers, sceneLayersFor, sceneMediaUrl, scenePlanLayerIds, uploadScenePoster, type SceneFoil, type SceneFoilPass, type SceneLayer, type SceneLayerDescriptor, type SceneLayerSettings, type SceneSettings } from './card-scene';
import { CardCreationBrief } from './CardCreationBrief';
import { CardClassPicker } from './class-picker/CardClassPicker';
import { artBriefLimits, emptyArtBrief } from '../../../shared/card-art-brief.js';
import { ArtworkPlanePreview } from './ArtworkPlanePreview';
import { CardEffectsStudio } from './CardEffectsStudio';
import { CardFinishTargets, type FinishTargetScope } from './CardFinishTargets';
import { cardParticlePresets, defaultCardParticleColor, defaultCardParticleTexture, resolveCardParticleTexture } from '../../../shared/card-particles.js';
import { ParticleMaterialPicker } from './ParticleMaterialPicker';
import { CardParticlePresetPicker, CardParticleTargetMap } from './CardParticlePresetPicker';
import { CardArtMapShelf } from './CardArtMapShelf';
import { veyrLivingFullArt } from '../../../shared/card-demo.js';
import { cardFrameId } from '../../../shared/card-frame-id.js';

const livingPresets = [
  { id: 'sakura-crosswind', title: 'Moonlit Sakura', note: 'Violet Spirit motes and soft frame foil.', color: '#e6acd8', frame: 'bushi.v1', foil: 24 },
  { id: 'ash-and-embers', title: 'Last Bastion', note: 'Warm spirit motes, restrained glow and aged metal.', color: '#efab76', frame: 'fighter.v1', foil: 32 },
  { id: 'crystal-snowfall', title: 'Celestial Gate', note: 'Cool spirit motes, frame foil and arcane circles.', color: '#c7b4ff', frame: 'arcanist.v1', foil: 38, arcaneFlairSpeed: 38 },
  { id: 'gilded-aura', title: 'Golden Hour', note: 'Gold spirit motes and a warm frame reflection.', color: '#eac76d', frame: null, foil: 44 },
] as const;

const cardTypes = ['Attack', 'Skill', 'Power', 'Other', 'Class Mechanic'] as const;
const cardElements = ['Neutral', 'Fire', 'Earth', 'Water', 'Wind', 'Nature', 'Spiritual', 'Arcane', 'Profane', 'Holy'] as const;
const cardCosts = ['0', '1', '2', '3', '4', '5', 'X'] as const;
const materialMasks = [
  { field: 'goldMaskPath', label: 'Gold outline mask', hint: 'Export the outline as a thin, opaque band on a transparent canvas.' },
  { field: 'prismMaskPath', label: 'Prism foil mask', hint: 'Use opacity to choose where the prism foil appears.' },
] as const;
const emptyScene = { sceneBackPath: '', sceneMidPath: '', sceneFrontPath: '', sceneSmokePath: '' };

function sceneUploadId(layer: SceneLayerDescriptor) {
  return layer.field ? `card-${layer.field}` : `card-${layer.id}-path`;
}

function RuntimeSupportBadge({ support }: { support: string | undefined }) {
  const label = support === 'prototype' ? 'Unity prototype' : support === 'partial' ? 'Unity partial' : 'Unity pending';
  return <small className={styles.effectSupportStatus} data-support={support ?? 'pending'}>{label}</small>;
}

function defaultSettingsFor(layer: SceneLayer, current?: SceneLayerSettings): SceneLayerSettings {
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

function resetSettingsFor(layer: SceneLayer, current: SceneLayerSettings | undefined, keepComposition = false): SceneLayerSettings {
  const defaults = defaultSettingsFor(layer);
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
const workflowStatuses = [['draft', 'Draft'], ['review', 'In review'], ['completed', 'Completed'], ['audited', 'Audited']] as const;
const editorSteps = [
  { id: 'brief', label: 'Art direction', short: 'Brief' },
  { id: 'card', label: 'Card details', short: 'Card' },
  { id: 'artwork', label: 'Artwork planes', short: 'Artwork' },
  { id: 'finish', label: 'Materials and motion', short: 'Finish' },
  { id: 'review', label: 'Final review', short: 'Review' },
] as const;

type EditorStep = typeof editorSteps[number]['id'];

function reusableDemoSettings(settings: SceneSettings): SceneSettings {
  const demoPath = 'media_vault/official/card-demos/veyr-living-full-art/';
  const originals = veyrLivingFullArt.settings as SceneSettings;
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
        maskPath: value.maskPath?.startsWith(demoPath) ? null : value.maskPath,
        phasePath: value.phasePath?.startsWith(demoPath) ? null : value.phasePath,
      }]];
    });
    const mask = changed(foilMaskPath, original?.foilMaskPath) && foilMaskPath && !foilMaskPath.startsWith(demoPath)
      ? { foilMaskPath } : {};
    if (!Object.keys(changes).length && !passes.length && !Object.keys(mask).length) return [];
    return [[id, {
      ...defaultSettingsFor(id), ...changes, ...mask,
      ...(passes.length ? { foilPasses: Object.fromEntries(passes) } : {}),
    }]];
  })) as SceneSettings;
}

const categories = [
  ['class', 'Class'], ['enemy', 'Enemy'], ['neutral', 'Neutral'],
  ['equipment', 'Equipment'], ['species', 'Species'], ['status', 'Status'],
] as const;

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a card name.').max(160),
  type: z.enum(['', 'Attack', 'Skill', 'Power', 'Other', 'Class Mechanic']),
  element: z.enum(['', 'Neutral', 'Fire', 'Earth', 'Water', 'Wind', 'Nature', 'Spiritual', 'Arcane', 'Profane', 'Holy']),
  cost: z.enum(['', '0', '1', '2', '3', '4', '5', 'X']),
  workflowStatus: z.enum(['draft', 'review', 'completed', 'audited']),
  ruleText: z.string().max(12000),
  flavourText: z.string().max(12000),
  artPath: z.string().max(1024),
  goldMaskPath: z.string().max(1024),
  prismMaskPath: z.string().max(1024),
  sceneBackPath: z.string().trim().max(1024),
  sceneMidPath: z.string().trim().max(1024),
  sceneFrontPath: z.string().trim().max(1024),
  sceneSmokePath: z.string().trim().max(1024),
  visualProfile: z.enum(['framed', 'full-art-v1']),
  tags: z.array(z.string().max(80)).max(40),
  category: z.enum(['class', 'enemy', 'neutral', 'equipment', 'species', 'status']),
  ownerId: z.string(),
  nameFontSize: z.number().int().min(8).max(32),
  typeFontSize: z.number().int().min(4).max(24),
  elementFontSize: z.number().int().min(4).max(24),
  ruleFontSize: z.number().int().min(4).max(32),
  flavourFontSize: z.number().int().min(4).max(32),
  ruleTextOffsetY: z.number().int().min(-50).max(50),
  flavourTextOffsetY: z.number().int().min(-50).max(50),
  artZoomPercent: z.number().int().min(50).max(200),
  artFlipX: z.boolean(),
  artOffsetXPercent: z.number().int().min(-50).max(50),
  artOffsetYPercent: z.number().int().min(-50).max(50),
}).superRefine((values, context) => {
  if (new Set(values.tags).size !== values.tags.length) context.addIssue({ code: 'custom', path: ['tags'], message: 'Tags must be unique.' });
});

type FormValues = z.infer<typeof schema>;

type Props = {
  item?: CardItem | undefined;
  lineages: ClassLineageRoot[];
  classOptions?: ClassRow[] | undefined;
  classCatalogState?: 'loading' | 'error' | 'empty' | 'ready';
  onRetryClassCatalog?: (() => void) | undefined;
  initialCategory?: CardItem['category'] | undefined;
  initialOwnerId?: string | null | undefined;
  initialSlot?: number | undefined;
  visualOnly?: boolean;
  recordVersion?: string | undefined;
  saving: boolean;
  onSave: (input: CardWrite, next: 'close' | 'another', expectedVersion?: string) => Promise<boolean>;
  onCancel: () => void;
};

export function CardEditor({ item, lineages, classOptions = [], classCatalogState = 'ready', onRetryClassCatalog, initialCategory, initialOwnerId, initialSlot, visualOnly = false, recordVersion, saving: savingRecord, onSave, onCancel }: Props) {
  const originalVersion = useRef(recordVersion);
  const steps = visualOnly ? editorSteps.filter(step => step.id === 'artwork' || step.id === 'finish' || step.id === 'review') : editorSteps;
  const [activeStep, setActiveStep] = useState<EditorStep>(visualOnly ? 'artwork' : 'brief');
  const stepIndex = steps.findIndex(step => step.id === activeStep);
  const previousStep = steps[stepIndex - 1];
  const nextStep = steps[stepIndex + 1];
  const canPreviewFinish = activeStep === 'finish' || activeStep === 'review';
  const editorFieldsRef = useRef<HTMLDivElement>(null);
  const previewColumnRef = useRef<HTMLElement>(null);
  const stepContentRef = useRef<HTMLDivElement>(null);
  function scrollToSection(section: HTMLElement | null) {
    if (!section) return;
    section.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }
  function navigateToStep(nextStep: EditorStep, focusName = false) {
    setActiveStep(nextStep);
    requestAnimationFrame(() => {
      editorFieldsRef.current?.scrollIntoView({ block: 'start' });
      requestAnimationFrame(() => {
        const controls = stepContentRef.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)',
        );
        const firstControl = Array.from(controls ?? []).find(control => control.getClientRects().length > 0 && !control.closest('[hidden], [inert]'));
        if (focusName && nameInput.current) nameInput.current.focus({ preventScroll: true });
        else if (firstControl) firstControl.focus({ preventScroll: true });
        else stepContentRef.current?.focus({ preventScroll: true });
      });
    });
  }
  const originalSceneSettings = normalizeLegacySceneFlair(item?.sceneSettings ?? {}, {
    hasFrontSource: Boolean(item?.sceneFrontPath?.trim()),
    bushiFrame: item?.category === 'class' && item.slot === 10,
  });
  const defaultPlaneCount = item?.artPath && !hasSceneSources(item) ? 1 : sceneLayersFor(item?.sceneSettings ?? {}).length;
  const [artBrief, setArtBrief] = useState<typeof emptyArtBrief>(() => ({
    ...emptyArtBrief,
    ...item?.artBrief,
    artClassChoice: item?.artBrief?.artClassChoice ?? '',
    extraPlaneNames: item?.artBrief?.extraPlaneNames ?? [],
  }));
  const [pickedClass, setPickedClass] = useState<ClassRow | null>(null);
  const [plannedPlaneCount, setPlannedPlaneCount] = useState(() => item?.artBrief?.planeCount ?? defaultPlaneCount);
  const [discardPrompt, setDiscardPrompt] = useState(false);
  const [uploadStates, setUploadStates] = useState<Record<string, boolean>>({});
  const [planeImageChecks, setPlaneImageChecks] = useState<Record<string, {
    path: string; available: boolean; issue: ReturnType<typeof checkArtwork>;
  }>>({});
  const uploading = Object.values(uploadStates).some(Boolean);
  function markUpload(field: string, active: boolean) {
    setUploadStates(current => ({ ...current, [field]: active }));
  }
  const [showScene, setShowScene] = useState(true);
  const [showSceneMotion, setShowSceneMotion] = useState(!item);
  const [fanSceneLayers, setFanSceneLayers] = useState(false);
  const [showGuides, setShowGuides] = useState(false);
  const [previewWidth, setPreviewWidth] = useState<160 | 220 | 320>(320);
  const [isolateFinish, setIsolateFinish] = useState(false);
  const [finishUndo, setFinishUndo] = useState<{ before: SceneSettings; after: SceneSettings } | null>(null);
  const [planeSelection, setSelectedLayer] = useState<SceneLayer | null>(item ? null : 'mid');
  const [sceneSettings, setSceneSettings] = useState<SceneSettings>(() => originalSceneSettings);
  const [demoSceneSettings, setDemoSceneSettings] = useState<SceneSettings>(veyrLivingFullArt.settings as SceneSettings);
  const [finishScope, setFinishScope] = useState<FinishTargetScope>('art');
  const [finishTrial, setFinishTrial] = useState<SceneSettings | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [bakingPoster, setBakingPoster] = useState(false);
  const [rebuildPoster, setRebuildPoster] = useState(false);
  const [posterError, setPosterError] = useState('');
  const saving = savingRecord || bakingPoster;
  const sceneSettingsChanged = JSON.stringify(sceneSettings) !== JSON.stringify(originalSceneSettings)
    || (!item && JSON.stringify(demoSceneSettings) !== JSON.stringify(veyrLivingFullArt.settings));
  const briefChanged = plannedPlaneCount !== (item?.artBrief?.planeCount ?? defaultPlaneCount)
    || (Object.keys(artBriefLimits) as (keyof typeof artBriefLimits)[]).some(field => artBrief[field] !== (item?.artBrief?.[field] ?? ''))
    || artBrief.artClassChoice !== (item?.artBrief?.artClassChoice ?? '')
    || artBrief.extraPlaneNames.length !== (item?.artBrief?.extraPlaneNames?.length ?? 0)
    || artBrief.extraPlaneNames.some((name, index) => name !== item?.artBrief?.extraPlaneNames?.[index]);
  const posterFingerprint = (settings: SceneSettings) => JSON.stringify(sceneLayersFor(settings).map(({ id }) => {
    const layer = { ...defaultSceneLayer(id), ...settings[id] };
    return [id, layer.sourcePath ?? null, layer.x, layer.y, layer.zoom, layer.opacity, layer.depth, layer.visible,
      layer.breakout ?? false, layer.followFocusPlane, layer.focusLayer];
  }));
  const posterSettingsChanged = posterFingerprint(sceneSettings) !== posterFingerprint(originalSceneSettings);
  function changeLayer(layer: SceneLayer, patch: Partial<SceneLayerSettings>) {
    updateActiveSceneSettings(current => ({ ...current, [layer]: { ...defaultSettingsFor(layer, current[layer]), ...patch } }));
    setPosterError('');
  }
  function toggleParticleFlight() {
    const enabled = !allParticlePlanesActive;
    updateActiveSceneSettings(current => ({ ...current, ...Object.fromEntries(finishPlanes.map(({ id }) => {
      const settings = defaultSettingsFor(id, current[id]);
      return [id, {
        ...settings,
        particles: enabled,
        ...(enabled ? {
          particleTexture: resolveCardParticleTexture(settings.particleTexture ?? defaultCardParticleTexture),
          particleColor: settings.particleColor ?? defaultCardParticleColor,
        } : {}),
      }];
    })) }));
    if (enabled) setShowSceneMotion(true);
    setPosterError('');
  }
  function applyParticlePreset(presetId: string, living?: typeof livingPresets[number]) {
    const preset = cardParticlePresets.find(option => option.id === presetId);
    if (!preset) return;
    updateActiveSceneSettings(current => {
      const next: SceneSettings = { ...current };
      for (const { id } of finishPlanes) {
        const material = preset.layers[id as keyof typeof preset.layers] ?? preset.layers.front;
        const layer = defaultSettingsFor(id, current[id]);
        next[id] = {
          ...layer,
          particles: true,
          particleTexture: material.texture,
          particleColor: material.color,
        };
        if (living && id === 'mid') {
          const passes = layerFoilPasses(layer);
          next[id] = { ...next[id], foilMaterial: null, foilMaskPath: null, foilPasses: {
            ...passes, shadow: passes.shadow ?? { intensity: 32, maskPath: null },
          } };
        }
      }
      if (living) next.back = {
        ...defaultSettingsFor('back', next.back), frameFoil: living.foil, framePetals: false,
        ...('arcaneFlairSpeed' in living ? { arcaneFlairSpeed: living.arcaneFlairSpeed } : {}),
      };
      return next;
    });
    if (living) {
      setIsolateFinish(false);
      setShowScene(true);
    }
    setShowSceneMotion(true);
    setPosterError('');
  }
  function changeFoilPass(layer: SceneLayer, material: SceneFoil, intensity: number, patch: Partial<SceneFoilPass>) {
    updateActiveSceneSettings(current => {
      const settings: SceneLayerSettings = defaultSettingsFor(layer, current[layer]);
      const passes = layerFoilPasses(settings);
      return { ...current, [layer]: {
        ...settings, foilMaterial: null, foilMaskPath: null,
        foilPasses: { ...passes, [material]: { maskPath: null, ...passes[material], ...patch, intensity } },
      } };
    });
    setPosterError('');
  }
  function toggleFoilPass(layer: SceneLayer, material: SceneFoil) {
    updateActiveSceneSettings(current => {
      const settings: SceneLayerSettings = defaultSettingsFor(layer, current[layer]);
      const passes = layerFoilPasses(settings);
      if (passes[material]) {
        const nextPasses = { ...passes };
        delete nextPasses[material];
        return { ...current, [layer]: { ...settings, foilMaterial: null, foilMaskPath: null, foilPasses: nextPasses } };
      }
      const option = foilOptions.find(entry => entry.id === material);
      const maskPath = cardMasks.find(mask => mask.id === option?.defaultMaskId)?.path ?? null;
      return { ...current, [layer]: {
        ...settings, foilMaterial: null, foilMaskPath: null,
        foilPasses: { ...passes, [material]: {
          maskPath, intensity: option?.intensity ?? 50,
          ...(material === 'metallic' ? { tone: 'tier' as const } : {}),
          ...(option && 'defaultPass' in option ? option.defaultPass : {}),
        } },
      } };
    });
    setPosterError('');
  }
  function applyFoilPreset(layer: SceneLayer, materials: readonly SceneFoil[], tone?: SceneFoilPass['tone']) {
    updateActiveSceneSettings(current => {
      const settings: SceneLayerSettings = defaultSettingsFor(layer, current[layer]);
      const passes = Object.fromEntries(materials.map(material => {
        const option = foilOptions.find(entry => entry.id === material);
        return [material, {
          maskPath: cardMasks.find(mask => mask.id === option?.defaultMaskId)?.path ?? null,
          intensity: option?.intensity ?? 50,
          ...(material === 'metallic' ? { tone: tone ?? 'tier' as const } : {}),
          ...(option && 'defaultPass' in option ? option.defaultPass : {}),
        }];
      })) as Partial<Record<SceneFoil, SceneFoilPass>>;
      return { ...current, [layer]: { ...settings, foilMaterial: null, foilMaskPath: null, foilPasses: passes } };
    });
    setPosterError('');
  }
  const sceneControls = useRef<HTMLDetailsElement>(null);
  const [artPreview, setArtPreview] = useState<string | null>(null);
  const submitNext = useRef<'close' | 'another'>('close');
  const nameInput = useRef<HTMLInputElement>(null);
  const filePicker = useRef<(() => void) | null>(null);
  const registerFilePicker = useCallback((open: (() => void) | null) => { filePicker.current = open; }, []);
  const updateArtPreview = useCallback((url: string | null) => setArtPreview(url), []);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: item?.name ?? '', type: item?.type ?? 'Skill', element: item?.element ?? 'Neutral',
      cost: item?.cost ?? '0', workflowStatus: item?.workflowStatus ?? 'draft', ruleText: item?.ruleText ?? '', flavourText: item?.flavourText ?? '',
      artPath: item?.artPath ?? '', tags: item?.tags ?? [],
      goldMaskPath: item?.goldMaskPath ?? '', prismMaskPath: item?.prismMaskPath ?? '',
      sceneBackPath: item?.sceneBackPath ?? '', sceneMidPath: item?.sceneMidPath ?? '',
      sceneFrontPath: item?.sceneFrontPath ?? '', sceneSmokePath: item?.sceneSmokePath ?? '',
      visualProfile: item ? item.visualProfile ?? 'framed' : 'full-art-v1',
      category: item?.category ?? initialCategory ?? 'class', ownerId: item?.ownerId ?? initialOwnerId ?? '',
      nameFontSize: item?.nameFontSize ?? 17, typeFontSize: item?.typeFontSize ?? 6, elementFontSize: item?.elementFontSize ?? 6,
      ruleFontSize: item?.ruleFontSize ?? 10, flavourFontSize: item?.flavourFontSize ?? 7,
      ruleTextOffsetY: item?.ruleTextOffsetY ?? 0, flavourTextOffsetY: item?.flavourTextOffsetY ?? 0,
      artZoomPercent: item?.artZoomPercent ?? 100, artOffsetXPercent: item?.artOffsetXPercent ?? 0, artOffsetYPercent: item?.artOffsetYPercent ?? 0,
      artFlipX: item?.artFlipX ?? false,
    },
  });
  const values = useWatch({ control: form.control });
  const hasUnsavedChanges = form.formState.isDirty || briefChanged || sceneSettingsChanged || Boolean(finishTrial) || rebuildPoster;
  const demoPreview = !item && !artPreview && !values.artPath?.trim()
    && sceneLayers.every(({ field }) => !values[field]?.trim())
    && ![sceneSettings, demoSceneSettings].some(settings => Object.entries(settings).some(([id, layer]) => isCustomSceneLayer(id) && layer?.sourcePath?.trim()));
  const appliedScene = demoPreview ? demoSceneSettings : sceneSettings;
  const activeSceneSettings = activeStep === 'finish' ? finishTrial ?? appliedScene : appliedScene;
  const comparedScene = showOriginal ? appliedScene : activeSceneSettings;
  const hasScene = hasLayeredScene({ ...values, sceneSettings: activeSceneSettings });
  const hasPartialScene = !hasScene && hasSceneSources({ ...values, sceneSettings: activeSceneSettings });
  const focusLayerId = activeSceneSettings.back?.focusLayer ?? 'mid';
  const plannedLayerIds = scenePlanLayerIds(plannedPlaneCount);
  useEffect(() => {
    if (demoPreview || item || Object.keys(sceneSettings).length) return;
    const authored = reusableDemoSettings(demoSceneSettings);
    if (Object.keys(authored).length) setSceneSettings(authored);
  }, [demoPreview, demoSceneSettings, item, sceneSettings]);
  const sceneSettingsToSave = demoPreview ? reusableDemoSettings(demoSceneSettings) : sceneSettings;
  function updateActiveSceneSettings(update: (current: SceneSettings) => SceneSettings) {
    if (activeStep === 'finish') {
      setShowOriginal(false);
      setFinishTrial(current => update(current ?? appliedScene));
    } else if (demoPreview) setDemoSceneSettings(current => update(current));
    else setSceneSettings(current => update(current));
  }
  function closeFinishTrial(apply: boolean) {
    if (apply && finishTrial) {
      setFinishUndo({ before: appliedScene, after: finishTrial });
      if (demoPreview) setDemoSceneSettings(finishTrial);
      else setSceneSettings(finishTrial);
    }
    setFinishTrial(null);
    setShowOriginal(false);
  }
  const singleArtwork = Boolean(values.artPath?.trim()) && !hasScene && !demoPreview;
  const editableSceneLayers = sceneLayersFor(activeSceneSettings, plannedPlaneCount);
  function planePath(id: SceneLayer, showDemo = true) {
    if (showDemo && demoPreview && (id === 'back' || id === 'smoke' || id === 'mid' || id === 'front')) {
      return veyrLivingFullArt.paths[id];
    }
    const descriptor = editableSceneLayers.find(layer => layer.id === id);
    return descriptor?.field ? values[descriptor.field]?.trim() : activeSceneSettings[id]?.sourcePath?.trim();
  }
  const artworkChecklist = plannedPlaneCount === 1
    ? [{ layer: null, label: 'Illustration', id: 'card-artwork-path', linked: Boolean(values.artPath?.trim()) }]
    : plannedLayerIds.map(id => {
      const layer = editableSceneLayers.find(entry => entry.id === id)!;
      return {
        layer: id, label: layer.label, id: `${sceneUploadId(layer)}-path`,
        linked: Boolean(planePath(id, false)),
      };
    });
  const linkedArtworkCount = artworkChecklist.filter(entry => entry.linked).length;
  const nextArtwork = artworkChecklist.find(entry => !entry.linked);
  function openArtworkSlot(entry: typeof artworkChecklist[number]) {
    setActiveStep('artwork');
    setSelectedLayer(entry.layer);
    setShowScene(true);
    requestAnimationFrame(() => {
      if (entry.layer && sceneControls.current) sceneControls.current.open = true;
      document.getElementById(entry.id)?.focus();
    });
  }
  const finishPlanes = singleArtwork
    ? editableSceneLayers.filter(layer => layer.id === 'back').map(layer => ({ ...layer, label: 'Illustration' }))
    : editableSceneLayers.filter(layer => planePath(layer.id));
  const selectedLayer = activeStep === 'finish' && !finishPlanes.some(layer => layer.id === planeSelection)
    ? finishPlanes[0]?.id ?? null : planeSelection;
  const isolating = activeStep === 'finish' && isolateFinish && (finishScope !== 'art' || selectedLayer !== null);
  const previewSettings = !isolating ? comparedScene : isolateSceneFinish(comparedScene,
    finishScope === 'art' ? { scope: 'art', layer: selectedLayer! } : { scope: finishScope });
  const canUndoFinish = !finishTrial && finishUndo?.after === appliedScene;
  function undoFinish() {
    if (!canUndoFinish || !finishUndo) return;
    if (demoPreview) setDemoSceneSettings(finishUndo.before);
    else setSceneSettings(finishUndo.before);
    setFinishUndo(null);
  }
  const canFrameArtwork = Boolean(values.artPath || artPreview || hasScene || demoPreview);
  const selectedSettings: SceneLayerSettings | null = selectedLayer
    ? {
      ...defaultSceneLayer(selectedLayer), ...activeSceneSettings[selectedLayer],
      ...(isCustomSceneLayer(selectedLayer) ? {
        custom: true as const,
        label: activeSceneSettings[selectedLayer]?.label ?? `Depth plane ${selectedLayer.slice(-2)}`,
      } : {}),
    } : null;
  const allParticlePlanesActive = finishPlanes.length > 0 && finishPlanes.every(({ id }) => activeSceneSettings[id]?.particles ?? false);
  const activeParticlePreset = finishPlanes.length ? cardParticlePresets.find(preset => finishPlanes.every(({ id }) => {
    const current = activeSceneSettings[id];
    const material = preset.layers[id as keyof typeof preset.layers] ?? (isCustomSceneLayer(id) ? preset.layers.front : undefined);
    return current?.particles && resolveCardParticleTexture(current.particleTexture) === material?.texture && current.particleColor?.toLowerCase() === material?.color;
  }))?.id ?? null : null;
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
  const nameRegistration = form.register('name');
  const ownerOptions = [...new Map([...lineages, ...classOptions, ...(pickedClass ? [pickedClass] : [])].map(option => [option.id, option])).values()];
  const briefClassChoice = values.ownerId || item?.layoutClassId || item?.ownerId || artBrief.artClassChoice
    || (classCatalogState === 'empty' && !item ? 'independent' : '');
  const artClassChoice = briefClassChoice;
  const explicitClassIntent = Boolean(briefClassChoice);
  const hasCardTitle = Boolean(values.name?.trim());
  const hasBriefNotes = Boolean(artBrief.scene.trim() || artBrief.subject.trim());
  const reviewArtworkChecklist = values.visualProfile === 'full-art-v1' && values.type !== 'Class Mechanic'
    ? artworkChecklist
    : [{ layer: null, label: 'Illustration', id: 'card-artwork-path', linked: Boolean(values.artPath?.trim()) }];
  const reviewLinkedArtworkCount = reviewArtworkChecklist.filter(entry => entry.linked).length;
  const allArtworkPathsLinked = reviewArtworkChecklist.length > 0 && reviewLinkedArtworkCount === reviewArtworkChecklist.length;
  const reviewSceneSettings = demoPreview ? sceneSettingsToSave : sceneSettings;
  const activeFinishCount = finishPlanes.reduce((count, layer) =>
    count + Object.keys(layerFoilPasses(reviewSceneSettings[layer.id] ?? defaultSceneLayer(layer.id))).length, 0)
    + Number((reviewSceneSettings.back?.frameFoil ?? 0) > 0);
  const activeFlairPlaneCount = finishPlanes.filter(({ id }) => reviewSceneSettings[id]?.particles).length;
  const briefHasDirection = Boolean(artBrief.scene.trim() && artBrief.subject.trim() && explicitClassIntent);
  const stepProgress = {
    brief: {
      state: briefHasDirection ? 'ready' : hasBriefNotes || explicitClassIntent ? 'in-progress' : 'pending',
      label: briefHasDirection ? 'Direction set' : hasBriefNotes || explicitClassIntent ? 'In progress' : 'Not started',
    },
    card: { state: hasCardTitle ? 'ready' : 'required', label: hasCardTitle ? 'Name set' : 'Name needed' },
    artwork: {
      state: allArtworkPathsLinked ? 'ready' : reviewLinkedArtworkCount ? 'in-progress' : 'pending',
      label: allArtworkPathsLinked ? 'Paths linked' : reviewLinkedArtworkCount ? `${reviewLinkedArtworkCount}/${reviewArtworkChecklist.length} linked` : 'Not started',
    },
    finish: { state: activeFinishCount || activeFlairPlaneCount ? 'ready' : 'optional', label: activeFinishCount || activeFlairPlaneCount ? 'Finish applied' : 'Optional' },
    review: {
      state: activeStep === 'review' ? 'current' : hasCardTitle ? 'ready' : 'required',
      label: activeStep === 'review' ? 'Current step' : hasCardTitle ? 'Ready to save' : 'Name needed',
    },
  } as const;
  const classIntentSummary = artClassChoice === 'independent'
    ? 'Independent card · no class frame'
    : ownerOptions.find(option => option.id === artClassChoice)?.name
      ?? (item
        ? item.ownerId || item.layoutClassId ? 'Linked class unavailable in this Vault' : 'Independent card · no class frame'
        : 'Choose a class or mark this card independent');
  const previewOwner = ownerOptions.find(option => option.id === (values.ownerId || item?.layoutClassId || item?.ownerId)) ?? null;
  const previewRoot = previewOwner?.tier === 'C1'
    ? previewOwner
    : previewOwner
      ? ownerOptions.find(option => option.tier === 'C1' && previewOwner.slot.startsWith(option.slot)) ?? null
      : lineages.find(option => Number(option.slot.slice(3)) === (item?.slot ?? initialSlot ?? 0)) ?? null;
  const previewSlot = Number(previewRoot?.slot.slice(3) ?? item?.slot ?? initialSlot ?? 0);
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
    ownerTier: previewOwner?.tier ?? ((values.category ?? item?.category ?? 'class') === 'class' ? 'C1' : null),
    ownerSlot: previewOwner?.slot ?? previewRoot?.slot ?? ((values.category ?? item?.category ?? 'class') === 'class' ? `C1_${previewSlot}` : null),
    ownerIcon: previewRoot?.icon ?? null, ownerArtwork: previewRoot?.artwork ?? null,
    nameFontSize: values.nameFontSize ?? 17, typeFontSize: values.typeFontSize ?? 6, elementFontSize: values.elementFontSize ?? 6,
    ruleFontSize: values.ruleFontSize ?? 10, flavourFontSize: values.flavourFontSize ?? 7,
    ruleTextOffsetY: values.ruleTextOffsetY ?? 0, flavourTextOffsetY: values.flavourTextOffsetY ?? 0,
    artZoomPercent: values.artZoomPercent ?? 100, artOffsetXPercent: values.artOffsetXPercent ?? 0, artOffsetYPercent: values.artOffsetYPercent ?? 0,
    artFlipX: values.artFlipX ?? false,
  };
  const mageFullArt = previewRow.visualProfile === 'full-art-v1' && (previewRow.ownerSlot
    ? /^C1_4(?:\/|$)/.test(previewRow.ownerSlot) : previewRow.category === 'class' && previewRow.slot === 4);
  const previewFrameId = cardFrameId(previewRow.ownerSlot);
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

  function selectPreviewField(field: 'name' | 'type' | 'element' | 'cost' | 'ruleText' | 'flavourText') {
    form.setFocus(field);
  }

  function cancel() {
    if (hasUnsavedChanges) setDiscardPrompt(true);
    else onCancel();
  }

  return <form className={styles.editor} onSubmit={form.handleSubmit(async values => {
    if (finishTrial) return;
    const next = submitNext.current;
    submitNext.current = 'close';
    let scenePosterPath = item?.scenePosterPath ?? null;
    const completeScene = hasLayeredScene({ ...values, sceneSettings: sceneSettingsToSave });
    if (visualOnly && !completeScene && hasSceneSources({ ...values, sceneSettings: sceneSettingsToSave })) {
      setPosterError('Add a background and another plane, or remove the unfinished scene before saving this confirmed card.');
      setActiveStep('artwork');
      return;
    }
    const layersChanged = sceneLayers.some(({ field }) => (values[field] || null) !== (item?.[field] ?? null));
    setPosterError('');
    if (completeScene && (!scenePosterPath || layersChanged || posterSettingsChanged || rebuildPoster)) {
      setBakingPoster(true);
      try {
        scenePosterPath = await uploadScenePoster({
          back: sceneMediaUrl(values.sceneBackPath),
          smoke: sceneMediaUrl(values.sceneSmokePath),
          mid: sceneMediaUrl(values.sceneMidPath),
          front: sceneMediaUrl(values.sceneFrontPath),
        }, sceneSettingsToSave);
      } catch (error) {
        setPosterError(error instanceof Error ? error.message : 'The scene poster could not be saved.');
        return;
      } finally {
        setBakingPoster(false);
      }
    } else if (!completeScene) {
      scenePosterPath = null;
    }

    const saved = await onSave({
      ...(briefChanged ? { artBrief: { ...artBrief, planeCount: plannedPlaneCount } } : {}),
      name: values.name,
      type: values.type,
      element: values.element,
      cost: values.cost,
      workflowStatus: values.workflowStatus,
      ruleText: values.ruleText,
      flavourText: values.flavourText,
      artPath: values.artPath.trim() || null,
      goldMaskPath: values.goldMaskPath.trim() || null,
      prismMaskPath: values.prismMaskPath.trim() || null,
      sceneSettings: Object.keys(sceneSettingsToSave).length ? sceneSettingsToSave : null,
      scenePosterPath,
      sceneBackPath: values.sceneBackPath || null, sceneMidPath: values.sceneMidPath || null,
      sceneFrontPath: values.sceneFrontPath || null, sceneSmokePath: values.sceneSmokePath || null,
      ...(values.type !== 'Class Mechanic' ? { visualProfile: values.visualProfile } : {}),
      tags: values.tags,
      nameFontSize: values.nameFontSize, typeFontSize: values.typeFontSize, elementFontSize: values.elementFontSize,
      ruleFontSize: values.ruleFontSize, flavourFontSize: values.flavourFontSize,
      ruleTextOffsetY: values.ruleTextOffsetY, flavourTextOffsetY: values.flavourTextOffsetY,
      artZoomPercent: values.artZoomPercent, artOffsetXPercent: values.artOffsetXPercent, artOffsetYPercent: values.artOffsetYPercent,
      ...(values.artFlipX !== (item?.artFlipX ?? false) ? { artFlipX: values.artFlipX } : {}),
      ...(!item ? { category: values.category, ownerId: values.ownerId || null, ...(initialSlot !== undefined ? { slot: initialSlot } : {}) } : {}),
    }, next, originalVersion.current);
    if (saved && next === 'another') {
      setSceneSettings({});
      setDemoSceneSettings(veyrLivingFullArt.settings as SceneSettings);
      setSelectedLayer(null);
      setActiveStep('brief');
      setPlannedPlaneCount(4);
      setArtBrief(emptyArtBrief);
      setRebuildPoster(false);
      form.reset({ ...values, name: '', ruleText: '', flavourText: '', artPath: '', goldMaskPath: '', prismMaskPath: '', ...emptyScene, tags: [], artZoomPercent: 100, artOffsetXPercent: 0, artOffsetYPercent: 0, artFlipX: false });
      requestAnimationFrame(() => nameInput.current?.focus());
    }
  }, errors => {
    if (errors.sceneBackPath) {
      setActiveStep('artwork');
      requestAnimationFrame(() => {
        if (sceneControls.current) {
          sceneControls.current.open = true;
          sceneControls.current.querySelector('summary')?.focus();
        }
      });
    } else {
      setActiveStep(visualOnly ? 'artwork' : 'card');
      requestAnimationFrame(() => nameInput.current?.focus());
    }
  })}>
    <div className={styles.editorHead}><div><span className="eyebrow">{item ? 'CARD RECORD' : 'NEW CARD'}</span>{!item && !visualOnly ? <h2 id="card-detail-title">Create a draft</h2> : <h3 id="card-detail-title">{visualOnly ? 'Edit saved appearance' : 'Edit card'}</h3>}</div><span className={styles.draftBadge}>{visualOnly ? 'VISUAL DRAFT' : 'RASCUNHO'}</span></div>
    <div className={styles.editorWorkspace}>
    <section ref={previewColumnRef} id="card-preview" className={styles.previewColumn} aria-label="Live card preview" tabIndex={-1}>
      <div className={styles.previewHeading}><strong>Card preview</strong>
        <div className={styles.previewSizes} role="group" aria-label="Card preview size">
          {([160, 220, 320] as const).map(width => <button key={width} type="button" aria-pressed={previewWidth === width}
            onClick={() => setPreviewWidth(width)} aria-label={width === 320 ? 'Detail view' : `${width} pixel card`}>{width === 320 ? 'Detail' : width}</button>)}
        </div>
      </div>
      <button type="button" className={styles.mobileEditorJump} onClick={() => scrollToSection(editorFieldsRef.current)}>
        Back to editing <span aria-hidden="true">↑</span>
      </button>
      <div className={styles.previewMat} data-view-width={previewWidth}>
      <div className={styles.livePreview}><CardFace row={livePreviewRow} fullRule={values.ruleText || (demoPreview ? veyrLivingFullArt.ruleText : '')} fullFlavour={values.flavourText || (demoPreview ? veyrLivingFullArt.flavourText : '')} artPreview={artPreview} editable={!saving && !canPreviewFinish} fitText previewScene={showScene && (hasScene || Boolean(values.sceneBackPath) || demoPreview || (singleArtwork && canPreviewFinish))} previewSceneMotion={showSceneMotion} freezeMotion={!showSceneMotion} fanLayers={fanSceneLayers} selectedLayer={selectedLayer} onSceneLayerMove={(layer, x, y) => changeLayer(layer, { x, y })} onSelectField={visualOnly ? undefined : selectPreviewField} onChooseArtwork={visualOnly ? undefined : () => filePicker.current?.()} onArtworkOffsetChange={(x, y) => {
        form.setValue('artOffsetXPercent', x, { shouldDirty: true });
        form.setValue('artOffsetYPercent', y, { shouldDirty: true });
      }} />{showGuides && <div className={styles.compositionGuides} aria-hidden="true"><span /><i /><b /></div>}</div>
      </div>
      {activeStep === 'finish' && finishTrial && <div className={styles.previewComparison} role="group" aria-label="Compare test with original">
        <button type="button" aria-pressed={showOriginal} onClick={() => { setShowOriginal(true); setShowSceneMotion(false); }}>Original</button>
        <button type="button" aria-pressed={!showOriginal} onClick={() => { setShowOriginal(false); setShowSceneMotion(false); }}>Proof</button>
      </div>}
      {demoPreview && <><p className={styles.demoPreviewBadge}>VEYR · FOUR PLANES · PREVIEW ONLY</p>
        <button type="button" className="button button-quiet" disabled={saving || uploading || Boolean(finishTrial)} onClick={() => {
          for (const { id, field } of sceneLayers) {
            if (id === 'back' || id === 'smoke' || id === 'mid' || id === 'front') {
              form.setValue(field, veyrLivingFullArt.paths[id], { shouldDirty: true });
            }
          }
          if (!values.name?.trim()) form.setValue('name', veyrLivingFullArt.title, { shouldDirty: true });
          if (!values.ruleText?.trim()) form.setValue('ruleText', veyrLivingFullArt.ruleText, { shouldDirty: true });
          if (!values.flavourText?.trim()) form.setValue('flavourText', veyrLivingFullArt.flavourText, { shouldDirty: true });
          form.setValue('visualProfile', 'full-art-v1', { shouldDirty: true });
          setSceneSettings(demoSceneSettings);
          setSelectedLayer('mid');
          setShowScene(true);
          setActiveStep('artwork');
        }}>Use Veyr artwork in this draft</button>
        <details className={styles.referenceMaps}><summary>See the example’s auxiliary maps</summary><CardArtMapShelf /></details></>}
      {(hasScene || demoPreview || (singleArtwork && canPreviewFinish)) && livePreviewRow.visualProfile === 'full-art-v1' && <div className={styles.scenePreviewControls}>
        {(hasScene || demoPreview) && <label><input type="checkbox" checked={showScene} onChange={event => {
          const visible = event.currentTarget.checked;
          setShowScene(visible);
          if (!visible) setFanSceneLayers(false);
        }} /> Show scene layers</label>}
        <label><input type="checkbox" checked={showSceneMotion} disabled={!showScene} onChange={event => {
          setShowSceneMotion(event.currentTarget.checked);
        }} /> Interactive light, depth and particles</label>
        {(hasScene || demoPreview) && <button type="button" className={styles.sceneStackButton} aria-pressed={fanSceneLayers} disabled={!showScene}
          onClick={() => setFanSceneLayers(value => !value)}>
          <span aria-hidden="true">◫</span>{fanSceneLayers ? 'Collapse depth stack' : 'Inspect depth stack'}
        </button>}
      </div>}
      <label className={styles.guideToggle}><input type="checkbox" checked={showGuides} onChange={event => setShowGuides(event.currentTarget.checked)} /> Composition guides</label>
      <p className={styles.previewHint}>{fanSceneLayers ? 'The depth planes separate for inspection; the foreground stays pinned to its source art.' : showScene && selectedLayer && (hasScene || demoPreview) ? 'Drag the selected layer in the preview, or use the position controls.' : 'Drag the artwork to reframe it. Use Artwork framing for precise zoom and position.'}</p>
    </section>
    <div className={styles.editorFields} ref={editorFieldsRef} id="card-editor-fields">
    <nav className={styles.editorSteps} data-visual-only={visualOnly || undefined}
      aria-label={`${visualOnly ? 'Visual editing steps' : 'Card creation steps'}, step ${stepIndex + 1} of ${steps.length}`}>
      {steps.map((step, index) => <button key={step.id} type="button" className={styles.editorStep} data-active={activeStep === step.id}
        data-state={stepProgress[step.id].state}
        aria-label={`${step.label}: ${stepProgress[step.id].label}`}
        disabled={Boolean(finishTrial) && step.id !== 'finish'} aria-current={activeStep === step.id ? 'step' : undefined} onClick={() => navigateToStep(step.id)}>
        <span>{String(index + 1).padStart(2, '0')}</span><strong>{step.short}</strong><small data-state={stepProgress[step.id].state}>{stepProgress[step.id].label}</small>
      </button>)}
    </nav>
    <button type="button" className={styles.mobilePreviewJump} onClick={() => scrollToSection(previewColumnRef.current)}>
      Preview card <span aria-hidden="true">↓</span>
    </button>
    <div className={styles.stepContent} ref={stepContentRef} role="region" aria-label={`${steps[stepIndex]?.short ?? 'Card'} step`} tabIndex={-1}>
    {activeStep === 'brief' && <CardCreationBrief key={item?.id ?? 'new'} card={previewRow} rules={values.ruleText ?? ''} flavour={values.flavourText ?? ''}
      sceneSettings={sceneSettingsToSave} planeCount={plannedPlaneCount} onPlaneCountChange={setPlannedPlaneCount}
      direction={artBrief} onDirectionChange={patch => setArtBrief(current => ({ ...current, ...patch }))}
      classOptions={ownerOptions}
      classChoice={briefClassChoice}
      classChoiceLocked={Boolean(item && (item.ownerId || item.layoutClassId))}
      classRoots={lineages}
      selectedClass={ownerOptions.find(option => option.id === briefClassChoice) ?? null}
      suggestedRootSlot={ownerOptions.find(option => option.id === briefClassChoice)?.slot.split('/')[0] ?? null}
      classCatalogState={classCatalogState}
      onRetryClassCatalog={onRetryClassCatalog}
      onClassSelected={setPickedClass}
      onClassChoiceChange={choice => {
        if (!item) form.setValue('ownerId', choice === 'independent' ? '' : choice, { shouldDirty: true, shouldTouch: true });
        setArtBrief(current => ({ ...current, artClassChoice: !item ? (choice === 'independent' ? 'independent' : '') : choice }));
      }} />}
    {(activeStep === 'artwork' || activeStep === 'finish') && values.visualProfile === 'full-art-v1'
      && values.type !== 'Class Mechanic' && <section className={styles.artworkProgress} aria-label="Artwork checklist">
        <div>
          <strong>Artwork checklist</strong>
          <span role="status">{linkedArtworkCount} of {artworkChecklist.length} paths assigned</span>
        </div>
        <progress value={linkedArtworkCount} max={artworkChecklist.length} aria-label="Planned artwork paths assigned" />
        {nextArtwork && (!visualOnly || nextArtwork.layer) && <button className="button button-quiet" type="button"
          onClick={() => openArtworkSlot(nextArtwork)} disabled={saving || uploading || Boolean(finishTrial)}>Add {nextArtwork.label.toLowerCase()}</button>}
      </section>}
    <div className={styles.formGrid}>
      {activeStep === 'review' && <section className={styles.cardReview} aria-labelledby="card-review-heading">
        <header className={styles.cardReviewHead}>
          <div><span className="eyebrow">FINAL CHECK</span><h4 id="card-review-heading">Review your card</h4>
            <p>A saved card stays a draft. You can come back to finish artwork and optional effects later.</p></div>
          <span className={styles.reviewSaveState} data-state={hasCardTitle ? 'ready' : 'required'}>{hasCardTitle ? 'Draft can be saved' : 'Name needed to save'}</span>
        </header>
        {!hasCardTitle && <p className={styles.reviewNotice} role="status">Add a card name in Card details before saving. Artwork and finishes can stay incomplete.</p>}
        <div className={styles.reviewGrid}>
          <article className={styles.reviewTile}>
            <div className={styles.reviewTileHead}><span>01 · CARD</span>{!visualOnly && <button type="button" aria-label="Edit card details" onClick={() => navigateToStep('card', true)}>Edit</button>}</div>
            <strong>{values.name?.trim() || 'Untitled draft'}</strong>
            <p>{[values.type || 'Type unassigned', values.element || 'Element unassigned', values.cost ? `${values.cost} mana` : 'Cost unassigned'].join(' · ')}</p>
            <small>{values.ruleText?.trim() ? 'Rules text added' : 'Rules text not added'}</small>
          </article>
          <article className={styles.reviewTile}>
            <div className={styles.reviewTileHead}><span>02 · CLASS &amp; FRAME</span>{!visualOnly && <button type="button" aria-label="Edit art direction" onClick={() => navigateToStep('brief')}>Edit</button>}</div>
            <strong>{classIntentSummary}</strong>
            <p>{values.visualProfile === 'full-art-v1' ? 'Full art layout' : 'Classic frame layout'} · {previewRow.category === 'class' ? 'Class card' : 'Independent card'}</p>
          </article>
          <article className={styles.reviewTile}>
            <div className={styles.reviewTileHead}><span>03 · ARTWORK</span><button type="button" aria-label="Edit artwork planes" onClick={() => navigateToStep('artwork')}>Edit</button></div>
            <strong>{reviewLinkedArtworkCount} of {reviewArtworkChecklist.length} paths assigned</strong>
            <ul className={styles.reviewArtworkList}>{reviewArtworkChecklist.map(entry => <li key={entry.id} data-linked={entry.linked}>
              <span>{entry.label}</span><small>{entry.linked ? 'Path assigned' : 'No path yet'}</small>
            </li>)}</ul>
            <small>This is a path assignment summary; detailed file checks stay in Artwork.</small>
          </article>
          <article className={styles.reviewTile}>
            <div className={styles.reviewTileHead}><span>04 · FINISH</span><button type="button" aria-label="Edit finish effects" onClick={() => navigateToStep('finish')}>Edit</button></div>
            <strong>{activeFinishCount ? `${activeFinishCount} material ${activeFinishCount === 1 ? 'pass' : 'passes'} applied` : 'No material passes applied'}</strong>
            <p>{activeFlairPlaneCount ? `${activeFlairPlaneCount} plane${activeFlairPlaneCount === 1 ? '' : 's'} with particles` : 'No particle planes active'} · optional</p>
            {mageFullArt && (reviewSceneSettings.back?.arcaneFlairSpeed ?? 0) > 0 && <small>Arcane circles active</small>}
            <small>Finish effects stay attached to their selected target.</small>
          </article>
        </div>
      </section>}
      {activeStep === 'card' && <>
      {!item && <Field label="Category" error={form.formState.errors.category?.message}><select {...form.register('category')}>{categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>}
      {!item && <>
      <input type="hidden" {...form.register('ownerId')} />
      <CardClassPicker
        label="Class lineage"
        hint="Optional. Links this card to a class and keeps its frame and art direction in sync."
        roots={lineages}
        value={briefClassChoice}
        selectedClass={ownerOptions.find(option => option.id === briefClassChoice) ?? null}
        suggestedRootSlot={ownerOptions.find(option => option.id === briefClassChoice)?.slot.split('/')[0] ?? null}
        catalogState={classCatalogState}
        onRetryRoots={onRetryClassCatalog}
        error={form.formState.errors.ownerId?.message}
        onChoose={choice => {
          setPickedClass(choice);
          const ownerId = choice?.id ?? '';
          form.setValue('ownerId', ownerId, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
          setArtBrief(current => ({ ...current, artClassChoice: choice ? '' : 'independent' }));
        }}
      />
      </>}
      <Field label="Name" error={form.formState.errors.name?.message}><input {...nameRegistration} ref={node => { nameRegistration.ref(node); nameInput.current = node; }} autoComplete="off" maxLength={160} autoFocus={!item} /></Field>
      <Field label="Type" error={form.formState.errors.type?.message}><select {...form.register('type')} disabled={item?.type === 'Class Mechanic'}><option value="">Unassigned type</option>{cardTypes.map(value => <option key={value} value={value}>{value}</option>)}</select></Field>
      <Field label="Element" error={form.formState.errors.element?.message}><select {...form.register('element')}><option value="">Unassigned element</option>{cardElements.map(value => <option key={value} value={value}>{value}</option>)}</select></Field>
      <Field label="Cost" error={form.formState.errors.cost?.message}><select {...form.register('cost')}><option value="">Unassigned cost</option>{cardCosts.map(value => <option key={value} value={value}>{value}</option>)}</select></Field>
      <Field label="Editorial workflow" hint="Review progress is separate from gameplay approval." error={form.formState.errors.workflowStatus?.message}><select {...form.register('workflowStatus')}>{workflowStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
      {values.type !== 'Class Mechanic' && <Field label="Card layout" error={form.formState.errors.visualProfile?.message}>
        <select {...form.register('visualProfile')} disabled={saving}>
          <option value="full-art-v1">Full art</option>
          <option value="framed">Classic frame</option>
        </select>
      </Field>}
      </>}
      {activeStep === 'artwork' && <>
      {visualOnly ? <p className={styles.inlineHint}>The confirmed artwork source is locked. You can adjust framing and upload scene planes.</p>
        : values.visualProfile === 'full-art-v1' && plannedPlaneCount > 1 && !values.artPath?.trim()
          ? <p className={styles.studioRule}><strong>Layered scene selected.</strong> Upload each aligned piece in Full art studio below; this scene does not need a single-image artwork file.</p>
          : <MediaUploadField
        id="card-artwork"
        label={values.visualProfile === 'full-art-v1' && plannedPlaneCount === 1 ? 'Full illustration' : values.visualProfile === 'full-art-v1' && plannedPlaneCount > 1 ? 'Fallback artwork (optional)' : 'Artwork path'}
        hint={values.visualProfile === 'full-art-v1' && plannedPlaneCount === 1
          ? 'One finished 1000 × 1400 illustration. Choose 2+ planes here or add aligned planes below for parallax.'
          : values.visualProfile === 'full-art-v1' && plannedPlaneCount > 1
            ? 'Optional still image used only as a fallback while the layered scene is incomplete.'
            : 'Paste an existing media vault path or upload a new piece of art.'}
        value={form.watch('artPath')}
        error={form.formState.errors.artPath?.message}
        disabled={saving || Boolean(uploadStates.goldMaskPath || uploadStates.prismMaskPath)}
        onChange={path => {
          if (path !== form.getValues('artPath')) {
            for (const { field } of materialMasks) form.setValue(field, '', { shouldDirty: true });
          }
          form.setValue('artPath', path, { shouldDirty: true, shouldValidate: true });
        }}
        onUploadingChange={active => markUpload('artPath', active)}
        onPreviewChange={updateArtPreview}
        onOpenFilePickerChange={registerFilePicker}
      />}
      {values.visualProfile === 'full-art-v1' && values.type !== 'Class Mechanic' && values.artPath && !artPreview && (
        <details className={`${styles.visualControls} ${styles.fieldWide}`}>
          <summary><strong>Art materials</strong></summary>
          <fieldset className={styles.visualFields} disabled={saving}>
            <p>Use transparent PNGs with the same canvas and crop as the original artwork. Both masks follow its zoom and position.</p>
            {materialMasks.map(({ field, label, hint }) => (
              <MediaUploadField key={field}
                id={`card-${field}`}
                label={label}
                hint={hint}
                artworkRole="mask"
                value={values[field] ?? ''}
                error={form.formState.errors[field]?.message}
                disabled={saving || Boolean(uploadStates.artPath)}
                onChange={path => form.setValue(field, path, { shouldDirty: true, shouldValidate: true })}
                onUploadingChange={active => markUpload(field, active)}
              />
            ))}
          </fieldset>
        </details>
      )}
      </>}
      {(activeStep === 'artwork' || activeStep === 'finish') && values.type !== 'Class Mechanic' && (values.visualProfile === 'full-art-v1' || sceneLayers.some(({ field }) => values[field])) && (
        <details className={`${styles.visualControls} ${styles.fieldWide}`} ref={sceneControls} open>
          <summary><strong>Full art studio</strong></summary>
          <fieldset className={styles.visualFields} disabled={saving}>
            {activeStep === 'artwork' && <p className={styles.studioRule}>Build from aligned 1000 × 1400 planes. Select one plane to upload it and adjust its crop; optional effects stay separate from the source art.</p>}
            {hasPartialScene && <p className={styles.studioRule} role="status">
              {values.sceneBackPath ? 'Add another plane to preview the full scene.' : 'Add the background to preview the full scene.'}
              {!visualOnly && ' You can save this draft and finish the uploads later.'}
            </p>}
            {activeStep === 'finish' && <>
              <div className={styles.finishReview} role="group" aria-label="Finish draft controls">
                <span role="status">{finishTrial ? 'Proof awaiting your decision' : 'Choose a finish to preview it'}</span>
                {canUndoFinish && <button className="button button-quiet" type="button" onClick={undoFinish}>Undo last apply</button>}
                {finishTrial && <>
                  <button className="button button-quiet" type="button" disabled={uploading} onClick={() => closeFinishTrial(false)}>Cancel proof</button>
                  <button className="button button-primary" type="button" disabled={uploading} onClick={() => closeFinishTrial(true)}>Apply to draft</button>
                </>}
              </div>
              {finishPlanes.length > 0 && <div className={styles.finishTargetIntro}>
                <span className="eyebrow">FINISH BY TARGET</span>
                <strong>Choose what you want to finish</strong>
                <small>Effects in the library below apply only to the selected target. Whole-card looks are separate.</small>
              </div>}
              <CardFinishTargets planes={finishPlanes} settings={activeSceneSettings} mageFullArt={mageFullArt}
                scope={finishScope} selectedLayer={selectedLayer}
                onSelectFrame={() => setFinishScope('frame')}
                onSelectPlane={id => { setFinishScope('art'); setSelectedLayer(id); setShowScene(true); }}
                onSelectFlairs={() => { setFinishScope('flairs'); setSelectedLayer(current => current ?? 'back'); setShowScene(true); }} />
              {finishPlanes.length > 1 && previewRow.visualProfile === 'full-art-v1' && <div className={styles.livingPresetShelf}>
                <div className={styles.layerLibraryHead}><strong>Whole-card looks</strong><small>Preview a coordinated finish across the frame and several art planes.</small></div>
                <div className={styles.livingPresetGrid} role="group" aria-label="Whole-card looks">
                  {livingPresets.filter(preset => !preset.frame || preset.frame === previewFrameId).map(preset => {
                    const particlePreset = cardParticlePresets.find(option => option.id === preset.id);
                    return <button key={preset.id} type="button" onClick={() => applyParticlePreset(preset.id, preset)}>
                      <span className={styles.livingPresetIntro}>
                        <i className={styles.livingPresetIcon} style={{ backgroundColor: preset.color }} aria-hidden="true">✦</i>
                        <span><strong>{preset.title}</strong><small>{preset.note}</small></span>
                      </span>
                      <span className={styles.livingPresetEffects}>
                        <span>Frame foil · {preset.foil}%</span>
                        <span>Subject shadow</span>
                        {'arcaneFlairSpeed' in preset && <span>Arcane circles · {preset.arcaneFlairSpeed}%</span>}
                      </span>
                      {particlePreset && <CardParticleTargetMap preset={particlePreset} targets={finishPlanes} />}
                    </button>;
                  })}
                </div>
              </div>}
              {finishPlanes.length > 0 && <label className={styles.finishIsolation}>
                <input type="checkbox" checked={isolateFinish} onChange={event => {
                  setIsolateFinish(event.currentTarget.checked);
                  if (event.currentTarget.checked) setShowScene(true);
                }} /> Show only effects on this target
              </label>}
              {!finishPlanes.length && <p role="status">Add an illustration or scene in Artwork to unlock art finishes.</p>}
            </>}
            {activeStep === 'finish' && finishScope === 'frame' && <div className={styles.frameFoilControl}>
              <div className={styles.frameFoilCopy}><span className={styles.effectSwatch} data-effect-swatch="frame" aria-hidden="true"><i /><i /><i /></span>
                <span><strong>Frame-only foil</strong><small>Uses the selected frame geometry as its mask.</small>
                  <RuntimeSupportBadge support={cardFrameEffect.availability?.unity} /></span></div>
              <VisualControl label="Frame reflection" min={0} max={100} suffix="%" value={activeSceneSettings.back?.frameFoil ?? 0}
                onChange={value => changeLayer('back', { frameFoil: value })} />
              <details className={styles.engineNotes}><summary>Availability in game</summary>
                <p>{cardFrameEffect.runtime.collection}</p><p>{cardFrameEffect.runtime.unity}</p>
              </details>
            </div>}
            {activeStep === 'finish' && finishScope === 'frame' && (previewRow.ownerSlot
              ? /^C1_10(?:\/|$)/.test(previewRow.ownerSlot) : previewRow.category === 'class' && previewRow.slot === 10) &&
              <p className={styles.particleStandbyNote} role="note">Bushi frame petals are on standby for a visual remake. Fixed blossoms remain part of the frame.</p>}
            {activeStep === 'finish' && finishScope === 'flairs' && mageFullArt &&
              <div className={styles.frameFoilControl}>
                <label className={styles.flairOption}>
                  <input type="checkbox" checked={(activeSceneSettings.back?.arcaneFlairSpeed ?? 0) > 0}
                    onChange={event => {
                      if (event.currentTarget.checked) setShowSceneMotion(true);
                      changeLayer('back', { arcaneFlairSpeed: event.currentTarget.checked ? 45 : 0 });
                    }} />
                  <span className={styles.flairGlyph} aria-hidden="true">✧</span>
                  <span><strong>Arcane circles</strong><small>Orbits the art and mana. Mage Full Art only.</small>
                    <RuntimeSupportBadge support="pending" /></span>
                </label>
                {(activeSceneSettings.back?.arcaneFlairSpeed ?? 0) > 0 &&
                  <VisualControl label="Orbit speed" min={1} max={100} suffix="%" value={activeSceneSettings.back?.arcaneFlairSpeed ?? 45}
                    onChange={value => changeLayer('back', { arcaneFlairSpeed: value })} />}
              </div>}
            {activeStep === 'finish' && finishScope === 'flairs' &&
              <details className={styles.engineNotes}><summary>Availability in game</summary>
                <p>{cardMotionEffect.runtime.collection}</p><p>{cardMotionEffect.runtime.unity}</p>
              </details>}
            {(activeStep === 'artwork' || (finishScope === 'flairs' && finishPlanes.length > 1)) && <div className={styles.sceneLayerControls}>
              <div className={styles.layerLibraryHead}><strong>{activeStep === 'artwork' ? 'Choose an artwork plane' : 'Choose a plane to finish'}</strong><small>{activeStep === 'artwork' ? 'Each file uses the same 5:7 canvas and crop.' : 'Materials and particle streams are independent for every plane.'}</small></div>
              <div className={styles.layerTileGrid} aria-label="Card artwork layers">
                {(activeStep === 'artwork' ? editableSceneLayers : finishPlanes).map(({ id, label }, index) => {
                  const source = planePath(id, activeStep !== 'artwork');
                  const required = plannedLayerIds.includes(id);
                  const imageCheck = planeImageChecks[id]?.path === source ? planeImageChecks[id] : undefined;
                  const imageIssue = imageCheck?.issue;
                  const sourceStatus = source
                    ? imageCheck
                      ? !imageCheck.available ? 'Image unavailable · replace path'
                        : imageIssue?.code === 'ratio' ? 'Canvas ratio · open file check'
                          : imageIssue?.code === 'empty' ? 'Empty image · replace'
                            : imageIssue?.code === 'background-alpha' ? 'Fill background gaps'
                              : imageIssue?.code === 'cutout-alpha' ? 'Transparency needed'
                                : imageIssue ? 'File check needed'
                                  : demoPreview && !isCustomSceneLayer(id) ? 'Veyr demo image ready' : 'Image ready'
                      : 'Checking image…'
                    : required ? 'Image missing · required' : 'Optional · no image';
                  return <button key={id} type="button" className={styles.layerTile}
                    data-selected={selectedLayer === id} data-planned={required} data-linked={Boolean(source)}
                    data-unavailable={Boolean(imageCheck && !imageCheck.available) || undefined}
                    data-invalid={Boolean(imageIssue) || undefined}
                    data-missing={required && !source || undefined} aria-pressed={selectedLayer === id}
                    aria-label={`${label}${id === focusLayerId ? ', focus anchor' : ''}: ${sourceStatus}${imageIssue ? `. ${imageIssue.message}` : ''}`}
                    onClick={() => {
                      setSelectedLayer(activeStep === 'finish' ? id : selectedLayer === id ? null : id);
                      setShowScene(true);
                      if (!demoPreview) setShowSceneMotion(false);
                    }}>
                    <span className={styles.layerTileIndex}>{source ? <img src={sceneMediaUrl(source) ?? undefined} alt=""
                      onLoad={event => {
                        const issue = checkArtwork(event.currentTarget, id === 'back' ? 'background' : 'cutout');
                        setPlaneImageChecks(current => {
                          if (current[id]?.path === source && current[id]?.available) return current;
                          return { ...current, [id]: { path: source, available: true, issue } };
                        });
                      }}
                      onError={() => setPlaneImageChecks(current => current[id]?.path === source && !current[id]?.available
                        ? current : { ...current, [id]: { path: source, available: false, issue: null } })} /> : String(index + 1).padStart(2, '0')}</span>
                    <span><strong>{label}</strong><small>{id === focusLayerId ? 'Focus anchor · ' : ''}{sourceStatus}</small></span>
                    <span className={styles.layerTileMark} aria-hidden="true">{source ? '●' : '＋'}</span>
                  </button>;
                })}
                {activeStep === 'artwork' && <button type="button" className={`${styles.layerTile} ${styles.addLayerTile}`} disabled={plannedPlaneCount >= maxScenePlanes || saving}
                  onClick={() => {
                    const nextCount = Math.min(maxScenePlanes, Math.max(2, plannedPlaneCount + 1));
                    const previous = new Set(scenePlanLayerIds(plannedPlaneCount));
                    const nextLayer = scenePlanLayerIds(nextCount).find(id => !previous.has(id)) ?? sceneLayerId(nextCount);
                    setPlannedPlaneCount(nextCount);
                    setSelectedLayer(nextLayer);
                    setShowScene(true);
                    if (isCustomSceneLayer(nextLayer)) updateActiveSceneSettings(current => ({
                      ...current, [nextLayer]: defaultSettingsFor(nextLayer, current[nextLayer]),
                    }));
                  }}>
                  <span className={styles.layerTileIndex}>＋</span>
                  <span><strong>Add a depth plane</strong><small>{plannedPlaneCount >= maxScenePlanes ? '11-plane limit reached' : 'One more aligned image layer'}</small></span>
                  <span className={styles.layerTileMark} aria-hidden="true">{plannedPlaneCount >= maxScenePlanes ? '11' : '＋'}</span>
                </button>}
              </div>
              {activeStep === 'finish' && <>
              <CardParticlePresetPicker value={activeParticlePreset} targets={finishPlanes} disabled={saving} onSelect={applyParticlePreset} />
              <button type="button" className={styles.allParticlePlanes} data-active={allParticlePlanesActive}
                aria-pressed={allParticlePlanesActive} onClick={toggleParticleFlight}>
                <span className={styles.particleFlightGlyph} aria-hidden="true">✦</span>
                <span><strong>Flight across loaded planes</strong><small>Toggle the stream on each available art plane.</small>
                  <RuntimeSupportBadge support={cardMotionEffect.availability?.unity} /></span>
                <i aria-hidden="true">{allParticlePlanesActive ? 'ON' : 'ADD'}</i>
              </button>
              </>}
            </div>}
            {activeStep === 'artwork' && selectedLayer && selectedSettings && <>
                {(() => {
                  const layer = editableSceneLayers.find(candidate => candidate.id === selectedLayer)!;
                  return <>
                    {layer.custom && <label className={styles.field}><span>Plane name</span>
                      <input maxLength={48} value={selectedSettings.label ?? layer.label} onChange={event => changeLayer(selectedLayer, {
                        custom: true, label: event.currentTarget.value.slice(0, 48),
                      })} placeholder="Ex.: Katana, fragmento da capa, galho próximo" />
                    </label>}
                    <MediaUploadField
                      key={selectedLayer}
                      id={sceneUploadId(layer)}
                      label={`${layer.label} image`}
                      hint={layer.hint + ' Use a transparent PNG for cutout planes; keep the full 1000 × 1400 canvas.'}
                      artworkRole={selectedLayer === 'back' ? 'background' : 'cutout'}
                      value={layer.field ? values[layer.field] ?? '' : selectedSettings.sourcePath ?? ''}
                      error={layer.field ? form.formState.errors[layer.field]?.message : undefined}
                      onChange={path => {
                        if (layer.field) {
                          form.setValue(layer.field, path, { shouldDirty: true, shouldValidate: true });
                        } else {
                          changeLayer(selectedLayer, { custom: true, label: selectedSettings.label ?? layer.label, sourcePath: path.trim() || null });
                        }
                        setPosterError('');
                      }}
                      onUploadingChange={active => markUpload(layer.field ?? selectedLayer, active)}
                    />
                    <ArtworkPlanePreview key={planePath(selectedLayer, false)} path={planePath(selectedLayer, false)} cutout={selectedLayer !== 'back'} label={layer.label} />
                  </>;
                })()}
                <div className={styles.visualGrid}>
                  {([
                    ['x', 'Layer horizontal position', '%'], ['y', 'Layer vertical position', '%'], ['zoom', 'Layer zoom', '%'],
                    ['opacity', 'Layer opacity', '%'], ['depth', 'Parallax depth', ''],
                  ] as const).map(([key, label, suffix]) => (
                    <VisualControl key={key} label={label} min={sceneLayerBounds[key][0]!} max={sceneLayerBounds[key][1]!}
                      suffix={suffix} value={selectedSettings[key]} onChange={value => changeLayer(selectedLayer, { [key]: value })} />
                  ))}
                </div>
                <label><input type="checkbox" checked={selectedSettings.visible} onChange={event => changeLayer(selectedLayer, { visible: event.currentTarget.checked })} /> Show selected layer</label>
                <div className={styles.focusPlaneControl}>
                  <span><strong>Parallax focus</strong><small>This plane stays still; closer and farther planes move around it.</small></span>
                  <button type="button" className="button button-quiet" aria-pressed={focusLayerId === selectedLayer}
                    disabled={saving || focusLayerId === selectedLayer}
                    onClick={() => changeLayer('back', { focusLayer: selectedLayer })}>
                    {focusLayerId === selectedLayer ? 'Focus anchor' : 'Set as focus'}
                  </button>
                </div>
                {(selectedLayer === 'front' || isCustomSceneLayer(selectedLayer)) && <label className={styles.flairOption}>
                  <input type="checkbox" checked={selectedSettings.breakout ?? false} onChange={event => changeLayer(selectedLayer, { breakout: event.currentTarget.checked, ...(event.currentTarget.checked ? { followFocusPlane: selectedSettings.followFocusPlane ?? true } : {}) })} />
                  <span className={styles.flairGlyph} aria-hidden="true">↗</span><span><strong>Cross the card frame</strong><small>This cutout stays anchored; particles can move around it.</small></span>
                </label>}
                {(selectedLayer === 'front' || isCustomSceneLayer(selectedLayer))
                  && (selectedSettings.breakout ?? false)
                  && <label className={styles.flairOption}>
                    <input type="checkbox" checked={selectedSettings.followFocusPlane ?? true}
                      onChange={event => changeLayer(selectedLayer, { followFocusPlane: event.currentTarget.checked })} />
                    <span className={styles.flairGlyph} aria-hidden="true">⊙</span>
                    <span><strong>Anchor to focus plane</strong><small>Follow its position and zoom. This cutout’s controls become fine offsets, so it stays attached as the composition changes.</small></span>
                  </label>}
                {(selectedLayer === 'front' || isCustomSceneLayer(selectedLayer))
                  && (selectedSettings.breakout ?? false)
                  && <label className={styles.flairOption}>
                    <input type="checkbox" checked={selectedSettings.breakoutOverRules ?? false}
                      onChange={event => changeLayer(selectedLayer, { breakoutOverRules: event.currentTarget.checked })} />
                    <span className={styles.flairGlyph} aria-hidden="true">↓</span>
                    <span><strong>Cross the rules panel</strong><small>Allow this cutout to overlap the rules and extend past the bottom edge.</small></span>
                  </label>}
                <button type="button" className="button button-quiet" disabled={uploading} onClick={() => {
                  updateActiveSceneSettings(current => ({ ...current, [selectedLayer]: resetSettingsFor(selectedLayer, current[selectedLayer]) }));
                  setPosterError('');
                }}>Reset selected plane</button>
                {isCustomSceneLayer(selectedLayer) && <button type="button" className="button button-quiet" disabled={uploading}
                  onClick={() => {
                    updateActiveSceneSettings(current => {
                      const entries = Object.entries(current).filter(([id]) => !isCustomSceneLayer(id) || id !== selectedLayer)
                        .sort(([left], [right]) => Number(left.slice(-2)) - Number(right.slice(-2)));
                      const remap = new Map<string, string>();
                      entries.filter(([id]) => isCustomSceneLayer(id)).forEach(([id], index) => remap.set(id, sceneLayerId(index + 5)));
                      const next = Object.fromEntries(entries.map(([id, settings]) => [remap.get(id) ?? id, settings])) as SceneSettings;
                      const focus = next.back?.focusLayer;
                      if (focus === selectedLayer) next.back = { ...next.back!, focusLayer: 'mid' };
                      else if (focus) {
                        const nextFocus = remap.get(focus);
                        if (nextFocus) next.back = { ...next.back!, focusLayer: nextFocus };
                      }
                      return next;
                    });
                    setPlannedPlaneCount(current => Math.max(4, current - 1));
                    setSelectedLayer('mid');
                    setPosterError('');
                  }}>Remove depth plane</button>}
            </>}
            {activeStep === 'finish' && selectedLayer && selectedSettings && <>
                {finishScope === 'flairs' && finishPlanes.length > 1 && <><label className={styles.flairOption}>
                  <input type="checkbox" checked={selectedSettings.particles ?? false} onChange={event => {
                    const enabled = event.currentTarget.checked;
                    changeLayer(selectedLayer, {
                      particles: enabled,
                      ...(enabled ? {
                        particleTexture: resolveCardParticleTexture(selectedSettings.particleTexture ?? defaultCardParticleTexture),
                        particleColor: selectedSettings.particleColor ?? defaultCardParticleColor,
                      } : {}),
                    });
                    if (enabled) {
                      setShowScene(true);
                      setShowSceneMotion(true);
                    }
                  }} />
                  <span className={styles.flairGlyph} aria-hidden="true">✧</span>
                  <span><strong>Particle stream on this plane</strong><small>{selectedSettings.breakout
                    ? 'Crosses the frame with this artwork.' : 'Stays inside the frame, just above this artwork.'}</small></span>
                </label>
                {selectedSettings.particles && <ParticleMaterialPicker
                  texture={resolveCardParticleTexture(selectedSettings.particleTexture ?? defaultCardParticleTexture)}
                  color={selectedSettings.particleColor ?? defaultCardParticleColor}
                  disabled={saving}
                  onTextureChange={particleTexture => changeLayer(selectedLayer, { particleTexture })}
                  onColorChange={particleColor => changeLayer(selectedLayer, { particleColor })}
                />}</>}
                {finishScope === 'art' && <CardEffectsStudio
                  key={selectedLayer}
                  target={selectedLayer}
                  targetLabel={finishPlanes.find(layer => layer.id === selectedLayer)?.label ?? selectedLayer}
                  passes={layerFoilPasses(selectedSettings)}
                  previewOnly={Boolean(finishTrial)}
                  linkedMasks={[...linkedMasks].map(([path, label]) => ({ path, label }))}
                  disabled={saving}
                  onToggleEffect={material => toggleFoilPass(selectedLayer, material)}
                  onApplyPreset={(materials, tone) => applyFoilPreset(selectedLayer, materials, tone)}
                  onChooseMask={(material, path) => changeFoilPass(selectedLayer, material,
                    layerFoilPasses(selectedSettings)[material]?.intensity ?? 50, { maskPath: path })}
                  onIntensityChange={(material, intensity) => changeFoilPass(selectedLayer, material, intensity, {})}
                  onPassChange={(material, patch) => changeFoilPass(selectedLayer, material,
                    layerFoilPasses(selectedSettings)[material]?.intensity ?? 50, patch)}
                  onToneChange={(material, tone) => changeFoilPass(selectedLayer, material,
                    layerFoilPasses(selectedSettings)[material]?.intensity ?? 50, { tone })}
                  onUploadMask={(material, path) => changeFoilPass(selectedLayer, material,
                    layerFoilPasses(selectedSettings)[material]?.intensity ?? 50, { maskPath: path.trim() || null })}
                  onChoosePhaseTexture={(material, path) => changeFoilPass(selectedLayer, material,
                    layerFoilPasses(selectedSettings)[material]?.intensity ?? 50, { phasePath: path.trim() || null })}
                  onUploadingChange={(material, active) => markUpload(selectedLayer + '-' + material, active)}
                />}
                {finishScope === 'art' && (selectedSettings.breakout ?? false) &&
                  selectedLayer !== focusLayerId && <label className={styles.flairOption}>
                    <input type="checkbox" checked={selectedSettings.inheritFocusAura ?? false}
                      onChange={event => changeLayer(selectedLayer, { inheritFocusAura: event.currentTarget.checked })} />
                    <span className={styles.flairGlyph} aria-hidden="true">✧</span>
                    <span><strong>Share the focus plane’s aura</strong><small>Give this cutout a warm rim when the focus plane has a golden aura.</small></span>
                  </label>}
                {finishScope === 'art' && <button type="button" className="button button-quiet" disabled={uploading} onClick={() => {
                  changeLayer(selectedLayer, { foilPasses: {}, foilMaterial: null, foilMaskPath: null });
                }}>Clear this plane’s finishes</button>}
            </>}
            {activeStep === 'finish' && finishScope === 'flairs' && finishPlanes.length > 1 && <p className={styles.inlineHint}>Particle streams are saved with the draft. They appear once a background and at least one transparent scene plane are in place.</p>}
            {activeStep === 'artwork' && <div className={styles.atmosphereLibrary}>
              <div className={styles.layerLibraryHead}><strong>Atmosphere pieces</strong><small>Catalog textures can be used as a base, then replaced with author artwork.</small></div>
              <div className={styles.maskGallery} aria-label="Atmosphere presets">
                {cardMasks.filter(mask => mask.group === 'Atmosphere').map(mask => <button key={mask.id} type="button" className={styles.maskTile}
                  aria-pressed={values.sceneSmokePath === mask.path} onClick={() => {
                    form.setValue('sceneSmokePath', mask.path, { shouldDirty: true, shouldValidate: true });
                    setPosterError('');
                  }} disabled={saving}>
                  <span className={styles.maskTileImage}><img src={sceneMediaUrl(mask.path) ?? undefined} alt="" loading="lazy" /></span>
                  <span><strong>{mask.label}</strong><small>Catalog atmosphere</small></span>
                </button>)}
              </div>
            </div>}
            {(sceneLayers.some(({ field }) => values[field]) || editableSceneLayers.some(layer => layer.custom && activeSceneSettings[layer.id]?.sourcePath)) && (
              <button className="button button-quiet" type="button" disabled={uploading} onClick={() => {
                for (const { field } of sceneLayers) form.setValue(field, '', { shouldDirty: true });
                updateActiveSceneSettings(current => Object.fromEntries(Object.entries(current).filter(([id]) => !isCustomSceneLayer(id))));
                setPlannedPlaneCount(4);
                setSelectedLayer(null);
                setPosterError('');
              }}>Clear all scene layers</button>
            )}
          </fieldset>
        </details>
      )}
      {activeStep === 'artwork' && <section className={`${styles.artworkFraming} ${styles.fieldWide}`} aria-label="Artwork framing">
        <div><strong>Artwork framing</strong><p>{canFrameArtwork ? 'Drag the image in the preview, or adjust zoom and position here.' : 'Add artwork to enable zoom and position controls.'}</p></div>
        <button className="button button-quiet" type="button" aria-pressed={values.artFlipX ?? false} disabled={saving || !canFrameArtwork}
          onClick={() => form.setValue('artFlipX', !values.artFlipX, { shouldDirty: true })}>Mirror artwork horizontally</button>
        {hasScene && <label className={styles.guideToggle}>
          <input type="checkbox" checked={rebuildPoster} disabled={saving || uploading} onChange={event => setRebuildPoster(event.currentTarget.checked)} />
          Rebuild scene poster on save
        </label>}
        <div className={styles.visualGrid}>
          <VisualControl label="Zoom" min={50} max={200} suffix="%" value={values.artZoomPercent ?? 100} disabled={!canFrameArtwork} onChange={value => form.setValue('artZoomPercent', value, { shouldDirty: true })} />
          <VisualControl label="Horizontal position" min={-50} max={50} suffix="%" value={values.artOffsetXPercent ?? 0} disabled={!canFrameArtwork} onChange={value => form.setValue('artOffsetXPercent', value, { shouldDirty: true })} />
          <VisualControl label="Vertical position" min={-50} max={50} suffix="%" value={values.artOffsetYPercent ?? 0} disabled={!canFrameArtwork} onChange={value => form.setValue('artOffsetYPercent', value, { shouldDirty: true })} />
        </div>
      </section>}
      {activeStep === 'card' && <>
      <div className={styles.fieldWide}>
        <TagPickerField
          value={form.watch('tags')}
          onChange={tags => form.setValue('tags', tags, { shouldDirty: true, shouldValidate: true })}
          cardElement={form.watch('element')}
          disabled={saving || uploading}
          error={form.formState.errors.tags?.message}
        />
      </div>
      <Field label="Rule text" error={form.formState.errors.ruleText?.message} wide><textarea {...form.register('ruleText')} rows={5} maxLength={12000} /></Field>
      <Field label="Flavour text" error={form.formState.errors.flavourText?.message} wide><textarea {...form.register('flavourText')} rows={4} maxLength={12000} /></Field>
      </>}
    </div>
    {activeStep === 'finish' && <details className={styles.visualControls}>
      <summary><strong>Typography and text placement</strong><span>Optional fine tuning</span></summary>
      <fieldset className={styles.visualFields} disabled={saving}>
      <p>{values.visualProfile === 'full-art-v1' && values.type !== 'Class Mechanic'
        ? 'The rules panel grows with its text. Adjust the preferred type sizes here.'
        : 'Text automatically fits its card area. These settings adjust the preferred maximum and vertical placement.'}</p>
      <div className={styles.visualGrid}>
        <VisualControl label="Name size" min={8} max={32} value={values.nameFontSize ?? 17} onChange={value => form.setValue('nameFontSize', value, { shouldDirty: true })} />
        <VisualControl label="Type size" min={4} max={24} value={values.typeFontSize ?? 6} onChange={value => form.setValue('typeFontSize', value, { shouldDirty: true })} />
        <VisualControl label="Element size" min={4} max={24} value={values.elementFontSize ?? 6} onChange={value => form.setValue('elementFontSize', value, { shouldDirty: true })} />
        <VisualControl label="Rules size" min={4} max={32} value={values.ruleFontSize ?? 10} onChange={value => form.setValue('ruleFontSize', value, { shouldDirty: true })} />
        <VisualControl label="Flavour size" min={4} max={32} value={values.flavourFontSize ?? 7} onChange={value => form.setValue('flavourFontSize', value, { shouldDirty: true })} />
        {(values.visualProfile !== 'full-art-v1' || values.type === 'Class Mechanic') && <>
          <VisualControl label="Rules vertical position" min={-50} max={50} suffix=" px" value={values.ruleTextOffsetY ?? 0} onChange={value => form.setValue('ruleTextOffsetY', value, { shouldDirty: true })} />
          <VisualControl label="Flavour vertical position" min={-50} max={50} suffix=" px" value={values.flavourTextOffsetY ?? 0} onChange={value => form.setValue('flavourTextOffsetY', value, { shouldDirty: true })} />
        </>}
      </div>
      </fieldset>
    </details>}
    </div>
    <div className={styles.stepActions}>
      <button className="button button-quiet" type="button" disabled={!previousStep || Boolean(finishTrial)} onClick={() => previousStep && navigateToStep(previousStep.id)}>
        Back{previousStep ? ` to ${previousStep.short}` : ''}
      </button>
      {activeStep !== 'review' && <span>You can save a draft at any stage.</span>}
      {nextStep && <button className="button button-primary" type="button" onClick={() => navigateToStep(nextStep.id)}>Continue to {nextStep.short}</button>}
      {activeStep !== 'review' && !visualOnly && <button className="button button-quiet" type="submit" disabled={saving || uploading}>{saving ? 'Saving…' : 'Save draft'}</button>}
      {activeStep === 'review' && !item && !visualOnly && <button className="button button-quiet" type="submit" onClick={() => { submitNext.current = 'another'; }} disabled={saving || uploading || Boolean(finishTrial)}>{saving ? 'Saving…' : 'Create and add another'}</button>}
      {activeStep === 'review' && <button className="button button-primary" type="submit" onClick={() => { submitNext.current = 'close'; }} disabled={saving || uploading || Boolean(finishTrial)}>{saving ? 'Saving…' : visualOnly ? 'Save visual draft' : item ? 'Save card' : 'Create card'}</button>}
    </div>
    </div>
    </div>
    {discardPrompt && <div className={styles.discardNotice} role="alert"><p>Discard the changes in this draft?</p><button className="button button-quiet" type="button" onClick={() => setDiscardPrompt(false)}>Continue editing</button><button className="button button-danger" type="button" onClick={onCancel}>Discard</button></div>}
    {posterError && <p className={styles.fieldError} role="alert">{posterError}</p>}
    <div className={styles.formActions}>
      <span className={styles.formStatus}>{bakingPoster ? 'Building scene poster…' : uploading ? 'Uploading artwork…' : hasUnsavedChanges ? 'Unsaved changes' : 'All changes saved'}</span>
      <button className="button button-quiet" type="button" onClick={cancel} disabled={uploading || saving}>Cancel</button>
    </div>
  </form>;
}

function VisualControl({ label, min, max, value, suffix = ' px', disabled = false, onChange }: { label: string; min: number; max: number; value: number; suffix?: string; disabled?: boolean; onChange: (value: number) => void }) {
  return <label className={styles.visualControl}>
    <span>{label}</span><output>{value}{suffix}</output>
    <input type="range" min={min} max={max} step={1} value={value} aria-label={label} disabled={disabled} onChange={event => onChange(Number(event.currentTarget.value))} />
  </label>;
}

function Field({ label, hint, error, wide = false, children }: { label: string; hint?: string | undefined; error?: string | undefined; wide?: boolean; children: ReactNode }) {
  return <label className={`${styles.field}${wide ? ` ${styles.fieldWide}` : ''}`}>
    <span>{label}</span>
    {children}
    {hint && <small>{hint}</small>}
    {error && <small className={styles.fieldError} role="alert">{error}</small>}
  </label>;
}
