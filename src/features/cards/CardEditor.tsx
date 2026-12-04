import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ClassLineageRoot, ClassRow } from '../classes/types';
import type { CardItem, CardRow, CardWrite } from './types';
import styles from './cards.module.css';
import editorStyles from './CardEditor.module.css';
import { MediaUploadField } from '../../ui/MediaUploadField';
import { defaultSceneLayer, hasLayeredScene, hasSceneSources, isCustomSceneLayer, maxScenePlanes, normalizeLegacySceneFlair } from '../../../shared/card-scene.js';
import { isolateSceneFinish, layerFoilPasses, sceneLayerId, sceneLayers, sceneLayersFor, sceneMediaUrl, scenePlanLayerIds, uploadScenePoster, type SceneFoil, type SceneFoilPass, type SceneLayer, type SceneLayerDescriptor, type SceneLayerSettings, type SceneSettings } from './card-scene';
import { CardCreationBrief } from './CardCreationBrief';
import { artBriefLimits, emptyArtBrief } from '../../../shared/card-art-brief.js';
import { type FinishTargetScope } from './CardFinishTargets';
import { cardParticlePresets } from '../../../shared/card-particles.js';
import { type CardLivingPreset } from './card-living-presets';
import { CardEditorPreview } from './CardEditorPreview';
import { CardEditorReviewStep } from './CardEditorReviewStep';
import { CardEditorDetailsStep } from './CardEditorDetailsStep';
import { CardEditorArtworkChecklist, CardEditorStepNavigation } from './CardEditorStepProgress';
import {
  buildCardEditorStepProgress,
  buildReviewArtworkChecklist,
  cardEditorSteps,
  resolveCardClassIdentity,
  type ArtworkChecklistEntry,
  type CardEditorStepId,
} from './card-editor-workflow-model';
import { cardEditorSchema, type FormValues } from './card-editor-form';
import { type PlaneImageCheck } from './CardEditorPlaneLibrary';
import { CardArtworkFramingControl } from './CardArtworkFramingControl';
import { CardEditorTypographyControls } from './CardEditorTypographyControls';
import { CardEditorArtworkSource } from './CardEditorArtworkSource';
import { CardEditorFullArtStudio } from './CardEditorFullArtStudio';
import { veyrLivingFullArt } from '../../../shared/card-demo.js';
import { defaultSceneSettingsFor, mergeSceneSettings, patchSceneLayerSettings, removeCustomSceneLayer, resetSceneSettingsFor, reusableDemoSceneSettings } from './card-editor-scene-model';
import { applySceneFoilPreset, applySceneParticlePreset, changeSceneFoilPass, toggleSceneFoilPass, toggleSceneParticleFlight } from './card-editor-scene-effects-model';
import { buildCardWrite } from './card-editor-submit-model';
import { buildCardEditorPreview } from './card-editor-preview-model';
import { buildCardEditorFinishState } from './card-editor-finish-state-model';

const emptyScene = { sceneBackPath: '', sceneMidPath: '', sceneFrontPath: '', sceneSmokePath: '' };

function sceneUploadId(layer: SceneLayerDescriptor) {
  return layer.field ? `card-${layer.field}` : `card-${layer.id}-path`;
}

type EditorStep = CardEditorStepId;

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
  const steps = visualOnly ? cardEditorSteps.filter(step => step.id === 'artwork' || step.id === 'finish' || step.id === 'review') : cardEditorSteps;
  const [activeStep, setActiveStep] = useState<EditorStep>(visualOnly ? 'artwork' : 'brief');
  const stepIndex = steps.findIndex(step => step.id === activeStep);
  const activeStepHeading = steps[stepIndex]?.heading ?? 'Create a draft';
  const previousStep = steps[stepIndex - 1];
  const nextStep = steps[stepIndex + 1];
  const canPreviewFinish = activeStep === 'finish' || activeStep === 'review';
  const editorFieldsRef = useRef<HTMLDivElement>(null);
  const previewColumnRef = useRef<HTMLElement>(null);
  const stepContentRef = useRef<HTMLDivElement>(null);
  const pendingStepFocus = useRef<'name' | 'class' | null>(null);
  function scrollToSection(section: HTMLElement | null) {
    if (!section) return;
    section.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }
  function navigateToStep(nextStep: EditorStep, focus?: 'name' | 'class') {
    if (finishTrial) return;
    if (focus) {
      pendingStepFocus.current = focus;
      setActiveStep(nextStep);
      requestAnimationFrame(() => editorFieldsRef.current?.scrollIntoView({ block: 'start' }));
      return;
    }
    setActiveStep(nextStep);
    requestAnimationFrame(() => {
      editorFieldsRef.current?.scrollIntoView({ block: 'start' });
      requestAnimationFrame(() => {
        const controls = stepContentRef.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)',
        );
        const firstControl = Array.from(controls ?? []).find(control => control.getClientRects().length > 0 && !control.closest('[hidden], [inert]'));
        if (firstControl) firstControl.focus({ preventScroll: true });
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
  const [planeImageChecks, setPlaneImageChecks] = useState<Record<string, PlaneImageCheck>>({});
  const uploading = Object.values(uploadStates).some(Boolean);
  function markUpload(field: string, active: boolean) {
    setUploadStates(current => ({ ...current, [field]: active }));
  }
  const [showScene, setShowScene] = useState(true);
  const [showSceneMotion, setShowSceneMotion] = useState(!item);
  const [isolateFinish, setIsolateFinish] = useState(false);
  const [finishUndo, setFinishUndo] = useState<{ before: SceneSettings; after: SceneSettings } | null>(null);
  // New cards begin with the backmost required plane; the focus anchor remains the subject.
  const [planeSelection, setSelectedLayer] = useState<SceneLayer | null>(item ? null : 'back');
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
    updateActiveSceneSettings(current => patchSceneLayerSettings(current, layer, patch));
    setPosterError('');
  }
  function changeBriefSceneLayer(layer: SceneLayer, patch: Partial<SceneLayerSettings>) {
    changeLayer(layer, patch);
    if (demoPreview) setSceneSettings(current => patchSceneLayerSettings(current, layer, patch));
  }
  function toggleParticleFlight() {
    const enabled = !allParticlePlanesActive;
    updateActiveSceneSettings(current => toggleSceneParticleFlight(current, finishPlanes, enabled));
    if (enabled) setShowSceneMotion(true);
    setPosterError('');
  }
  function applyParticlePreset(presetId: string, living?: CardLivingPreset) {
    const preset = cardParticlePresets.find(option => option.id === presetId);
    if (!preset) return;
    updateActiveSceneSettings(current => applySceneParticlePreset(current, finishPlanes, preset, living));
    if (living) {
      setIsolateFinish(false);
      setShowScene(true);
    }
    setShowSceneMotion(true);
    setPosterError('');
  }
  function changeFoilPass(layer: SceneLayer, material: SceneFoil, intensity: number, patch: Partial<SceneFoilPass>) {
    updateActiveSceneSettings(current => changeSceneFoilPass(current, layer, material, intensity, patch));
    setPosterError('');
  }
  function toggleFoilPass(layer: SceneLayer, material: SceneFoil) {
    updateActiveSceneSettings(current => toggleSceneFoilPass(current, layer, material));
    setPosterError('');
  }
  function applyFoilPreset(layer: SceneLayer, materials: readonly SceneFoil[], tone?: SceneFoilPass['tone']) {
    updateActiveSceneSettings(current => applySceneFoilPreset(current, layer, materials, tone));
    setPosterError('');
  }
  const sceneControls = useRef<HTMLDetailsElement>(null);
  const [artPreview, setArtPreview] = useState<string | null>(null);
  const submitNext = useRef<'close' | 'another'>('close');
  const nameInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const focus = pendingStepFocus.current;
    if (!focus) return;
    pendingStepFocus.current = null;
    requestAnimationFrame(() => {
      const target = focus === 'name'
        ? nameInput.current
        : stepContentRef.current?.querySelector<HTMLElement>('[data-art-brief-field="class"] button');
      target?.focus({ preventScroll: true });
    });
  }, [activeStep]);
  const filePicker = useRef<(() => void) | null>(null);
  const registerFilePicker = useCallback((open: (() => void) | null) => { filePicker.current = open; }, []);
  const updateArtPreview = useCallback((url: string | null) => setArtPreview(url), []);
  const form = useForm<FormValues>({
    resolver: zodResolver(cardEditorSchema),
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
    const authored = reusableDemoSceneSettings(demoSceneSettings);
    if (Object.keys(authored).length) setSceneSettings(authored);
  }, [demoPreview, demoSceneSettings, item, sceneSettings]);
  const sceneSettingsToSave = demoPreview
    ? mergeSceneSettings(reusableDemoSceneSettings(demoSceneSettings), sceneSettings)
    : sceneSettings;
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
  const artworkChecklist: ArtworkChecklistEntry[] = plannedPlaneCount === 1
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
  const { selectedLayer, selectedSettings, allParticlePlanesActive, activeParticlePreset, linkedMasks } = buildCardEditorFinishState({
    activeStep, planeSelection, finishPlanes, editableSceneLayers, activeSceneSettings,
  });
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
  const ownerOptions = [...new Map([...lineages, ...classOptions, ...(pickedClass ? [pickedClass] : [])].map(option => [option.id, option])).values()];
  const briefClassChoice = values.ownerId || item?.layoutClassId || item?.ownerId || artBrief.artClassChoice
    || (classCatalogState === 'empty' && !item ? 'independent' : '');
  const artClassChoice = briefClassChoice;
  const classIdentity = resolveCardClassIdentity({ choice: artClassChoice, ownerOptions, lineages, item });
  const hasClassIdentity = classIdentity.state !== 'missing';
  const reviewClassIdentity = visualOnly && !hasClassIdentity
    ? { ...classIdentity, state: 'preview' as const, label: 'Visual preview only' }
    : classIdentity;
  const hasCardTitle = Boolean(values.name?.trim());
  const hasBriefNotes = Boolean(artBrief.scene.trim() || artBrief.subject.trim());
  const reviewArtworkChecklist = buildReviewArtworkChecklist({
    visualProfile: values.visualProfile, type: values.type, artworkChecklist, artPath: values.artPath,
  });
  const reviewSceneSettings = demoPreview ? sceneSettingsToSave : sceneSettings;
  const activeFinishCount = finishPlanes.reduce((count, layer) =>
    count + Object.keys(layerFoilPasses(reviewSceneSettings[layer.id] ?? defaultSceneLayer(layer.id))).length, 0)
    + Number((reviewSceneSettings.back?.frameFoil ?? 0) > 0);
  const activeFlairPlaneCount = finishPlanes.filter(({ id }) => reviewSceneSettings[id]?.particles).length;
  const reviewProgress = buildCardEditorStepProgress({
    activeStep, hasCardTitle, hasBriefNotes, hasClassIntent: hasClassIdentity,
    hasClassIdentity: hasClassIdentity || visualOnly,
    artworkChecklist: reviewArtworkChecklist, activeFinishCount, activeFlairPlaneCount,
  });
  const reviewLinkedArtworkCount = reviewProgress.linkedArtworkCount;
  const allArtworkPathsLinked = reviewProgress.allArtworkPathsLinked;
  const briefHasDirection = reviewProgress.briefHasDirection;
  const stepProgress = reviewProgress.stepProgress;
  const { previewRow, livePreviewRow, mageFullArt, previewFrameId } = buildCardEditorPreview({
    item, values, ownerOptions, lineages, initialSlot, demoPreview, previewSettings, isolating,
  });

  function selectPreviewField(field: 'name' | 'type' | 'element' | 'cost' | 'ruleText' | 'flavourText') {
    form.setFocus(field);
  }

  function cancel() {
    if (hasUnsavedChanges) setDiscardPrompt(true);
    else onCancel();
  }

  return <form className={editorStyles.editor} onSubmit={form.handleSubmit(async values => {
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

    const saved = await onSave(buildCardWrite({
      values,
      artBrief,
      includeArtBrief: briefChanged,
      plannedPlaneCount,
      sceneSettings: sceneSettingsToSave,
      scenePosterPath,
      originalArtFlipX: item?.artFlipX ?? false,
      isNew: !item,
      initialSlot,
    }), next, originalVersion.current);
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
    <div className={editorStyles.editorHead}><div><span className="eyebrow">{item ? 'Card record' : 'New card'}</span>{!item && !visualOnly ? <h2 id="card-detail-title">{activeStepHeading}</h2> : <h3 id="card-detail-title">{visualOnly ? 'Edit saved appearance' : 'Edit card'}</h3>}</div><span className={editorStyles.draftBadge}>{visualOnly ? 'Visual draft' : 'Draft'}</span></div>
    <CardEditorStepNavigation steps={steps} activeStep={activeStep} progress={stepProgress} visualOnly={visualOnly}
      finishTrial={Boolean(finishTrial)} stepNumber={stepIndex + 1} onNavigate={navigateToStep} />
    <div className={editorStyles.editorWorkspace}>
    <CardEditorPreview
      previewRef={previewColumnRef}
      row={livePreviewRow}
      fullRule={values.ruleText || (demoPreview ? veyrLivingFullArt.ruleText : '')}
      fullFlavour={values.flavourText || (demoPreview ? veyrLivingFullArt.flavourText : '')}
      artPreview={artPreview}
      saving={saving}
      canPreviewFinish={canPreviewFinish}
      visualOnly={visualOnly}
      sceneExists={hasScene}
      singleArtwork={singleArtwork}
      demoPreview={demoPreview}
      demoActionDisabled={saving || uploading || Boolean(finishTrial)}
      showScene={showScene}
      showSceneMotion={showSceneMotion}
      selectedLayer={selectedLayer}
      showFinishComparison={activeStep === 'finish' && Boolean(finishTrial)}
      showOriginal={showOriginal}
      onSceneLayerMove={(layer, x, y) => changeLayer(layer, { x, y })}
      onSelectField={selectPreviewField}
      onChooseArtwork={() => filePicker.current?.()}
      onArtworkOffsetChange={(x, y) => {
        form.setValue('artOffsetXPercent', x, { shouldDirty: true });
        form.setValue('artOffsetYPercent', y, { shouldDirty: true });
      }}
      onSceneVisibilityChange={setShowScene}
      onSceneMotionChange={setShowSceneMotion}
      onOriginalChange={visible => { setShowOriginal(visible); setShowSceneMotion(false); }}
      onUseDemoArtwork={() => {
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
      }}
    />
    <div className={editorStyles.editorFields} ref={editorFieldsRef} id="card-editor-fields">
    <div className={editorStyles.stepContent} ref={stepContentRef} role="region" aria-label={`${steps[stepIndex]?.short ?? 'Card'} step`} tabIndex={-1}>
    {activeStep === 'brief' && <CardCreationBrief key={item?.id ?? 'new'} card={previewRow} rules={values.ruleText ?? ''} flavour={values.flavourText ?? ''}
      sceneSettings={sceneSettingsToSave} planeCount={plannedPlaneCount} onPlaneCountChange={setPlannedPlaneCount}
      onForegroundBreakoutChange={enabled => changeBriefSceneLayer('front', {
        breakout: enabled,
        ...(enabled ? { followFocusPlane: true } : {}),
      })}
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
    <CardEditorArtworkChecklist
      visible={(activeStep === 'artwork' || activeStep === 'finish') && values.visualProfile === 'full-art-v1' && values.type !== 'Class Mechanic'}
      visualOnly={visualOnly} samplePreview={demoPreview} linkedCount={linkedArtworkCount} checklist={artworkChecklist} nextArtwork={nextArtwork}
      disabled={saving || uploading || Boolean(finishTrial)} onOpenSlot={openArtworkSlot}
    />
    <div className={editorStyles.formGrid}>
      {activeStep === 'review' && <CardEditorReviewStep
        card={{
          name: values.name,
          category: previewRow.category,
          type: values.type,
          element: values.element,
          cost: values.cost,
          visualProfile: values.visualProfile,
          rulesTextAdded: Boolean(values.ruleText?.trim()),
        }}
        hasCardTitle={hasCardTitle}
        visualOnly={visualOnly}
        hasClassIdentity={hasClassIdentity || visualOnly}
        classIdentity={reviewClassIdentity}
        artworkChecklist={reviewArtworkChecklist}
        linkedArtworkCount={reviewLinkedArtworkCount}
        materialPassCount={activeFinishCount}
        particlePlaneCount={activeFlairPlaneCount}
        arcaneCirclesActive={mageFullArt && (reviewSceneSettings.back?.arcaneFlairSpeed ?? 0) > 0}
        onEditStep={(step, focus) => navigateToStep(step, focus)}
      />}
      {activeStep === 'card' && <CardEditorDetailsStep
        form={form}
        item={item}
        lineages={lineages}
        ownerOptions={ownerOptions}
        briefClassChoice={briefClassChoice}
        catalogState={classCatalogState}
        onRetryClassCatalog={onRetryClassCatalog}
        nameInputRef={nameInput}
        uploading={uploading}
        saving={saving}
        onChooseClass={choice => {
          setPickedClass(choice);
          const ownerId = choice?.id ?? '';
          form.setValue('ownerId', ownerId, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
          setArtBrief(current => ({ ...current, artClassChoice: choice ? '' : 'independent' }));
        }}
      />}
      {activeStep === 'artwork' && <>
      <CardEditorArtworkSource form={form} values={values} visualOnly={visualOnly}
        plannedPlaneCount={plannedPlaneCount} artPreview={artPreview} saving={saving}
        uploadStates={uploadStates} markUpload={markUpload} updateArtPreview={updateArtPreview}
        registerFilePicker={registerFilePicker} />
      </>}
      {(activeStep === 'artwork' || activeStep === 'finish') && <CardEditorFullArtStudio
        step={activeStep}
        visible={values.type !== 'Class Mechanic' && (values.visualProfile === 'full-art-v1' || sceneLayers.some(({ field }) => values[field]))}
        card={previewRow}
        values={values}
        form={form}
        sceneControls={sceneControls}
        visualOnly={visualOnly}
        saving={saving}
        uploading={uploading}
        state={{
          hasPartialScene, demoPreview, activeSceneSettings, finishScope, finishTrial,
          finishPlanes, editableSceneLayers, plannedLayerIds, planeImageChecks,
          selectedLayer, selectedSettings, focusLayerId, plannedPlaneCount,
          activeParticlePreset, allParticlePlanesActive,
          linkedMasks: [...linkedMasks].map(([path, label]) => ({ path, label })),
          mageFullArt, isolateFinish, frameId: previewFrameId, canUndoFinish,
        }}
        actions={{
          planePath,
          changeLayer,
          updateScene: updateActiveSceneSettings,
          setPosterError,
          markUpload,
          showScene: () => setShowScene(true),
          showMotion: () => setShowSceneMotion(true),
          setSelectedLayer,
          selectLibraryLayer: id => {
            setSelectedLayer(activeStep === 'finish' ? id : selectedLayer === id ? null : id);
            setShowScene(true);
            if (!demoPreview) setShowSceneMotion(false);
          },
          setPlannedPlaneCount,
          setImageCheck: (id, path, issue, available) => setPlaneImageChecks(current => {
            if (current[id]?.path === path && current[id]?.available === available && current[id]?.issue === issue) return current;
            return { ...current, [id]: { path, available, issue } };
          }),
          addLayer: () => {
            const nextCount = Math.min(maxScenePlanes, Math.max(2, plannedPlaneCount + 1));
            const previous = new Set(scenePlanLayerIds(plannedPlaneCount));
            const nextLayer = scenePlanLayerIds(nextCount).find(id => !previous.has(id)) ?? sceneLayerId(nextCount);
            setPlannedPlaneCount(nextCount);
            setSelectedLayer(nextLayer);
            setShowScene(true);
            if (isCustomSceneLayer(nextLayer)) updateActiveSceneSettings(current => ({
              ...current, [nextLayer]: defaultSceneSettingsFor(nextLayer, current[nextLayer]),
            }));
          },
          resetSelectedPlane: () => {
            if (!selectedLayer) return;
            updateActiveSceneSettings(current => ({ ...current, [selectedLayer]: resetSceneSettingsFor(selectedLayer, current[selectedLayer]) }));
            setPosterError('');
          },
          removeSelectedPlane: () => {
            if (!selectedLayer) return;
            updateActiveSceneSettings(current => removeCustomSceneLayer(current, selectedLayer));
            setPlannedPlaneCount(current => Math.max(4, current - 1));
            setSelectedLayer('mid');
            setPosterError('');
          },
          applyParticlePreset,
          toggleParticleFlight,
          undoFinish: undoFinish,
          cancelProof: () => closeFinishTrial(false),
          applyProof: () => closeFinishTrial(true),
          selectFrame: () => setFinishScope('frame'),
          selectPlane: id => { setFinishScope('art'); setSelectedLayer(id); setShowScene(true); },
          selectFlairs: () => { setFinishScope('flairs'); setSelectedLayer(current => current ?? 'back'); setShowScene(true); },
          toggleIsolation: isolate => {
            setIsolateFinish(isolate);
            if (isolate) setShowScene(true);
          },
          changeFoilPass,
          toggleFoilPass,
          applyFoilPreset,
        }}
      />}
      {activeStep === 'artwork' && <CardArtworkFramingControl
        artFlipX={values.artFlipX ?? false}
        canFrameArtwork={canFrameArtwork}
        hasScene={hasScene}
        saving={saving}
        uploading={uploading}
        rebuildPoster={rebuildPoster}
        zoom={values.artZoomPercent ?? 100}
        offsetX={values.artOffsetXPercent ?? 0}
        offsetY={values.artOffsetYPercent ?? 0}
        onMirror={() => form.setValue('artFlipX', !values.artFlipX, { shouldDirty: true })}
        onRebuildPosterChange={setRebuildPoster}
        onFramingChange={(field, value) => form.setValue(field, value, { shouldDirty: true })}
      />}
    </div>
    {activeStep === 'finish' && <CardEditorTypographyControls values={values} disabled={saving}
      onChange={(field, value) => form.setValue(field, value, { shouldDirty: true })} />}
    </div>
    <div className={editorStyles.editorActionArea}>
      <div className={editorStyles.stepActions}>
        <button className="button button-quiet" type="button" disabled={!previousStep || Boolean(finishTrial)} onClick={() => previousStep && navigateToStep(previousStep.id)}>
          Back{previousStep ? ` to ${previousStep.short}` : ''}
        </button>
        {activeStep !== 'review' && <span data-proof-pending={finishTrial ? 'true' : undefined} role={finishTrial ? 'status' : undefined}>
          {finishTrial ? 'Apply or cancel the proof above before continuing.' : 'You can save a draft at any stage.'}
        </span>}
        {nextStep && <button className="button button-primary" type="button" disabled={Boolean(finishTrial)} onClick={() => navigateToStep(nextStep.id)}>Continue to {nextStep.short}</button>}
        {activeStep !== 'review' && !visualOnly && <button className="button button-quiet" type="submit" disabled={saving || uploading || Boolean(finishTrial)}>{saving ? 'Saving…' : 'Save draft'}</button>}
        {activeStep === 'review' && !item && !visualOnly && <button className="button button-quiet" type="submit" onClick={() => { submitNext.current = 'another'; }} disabled={saving || uploading || Boolean(finishTrial)}>{saving ? 'Saving…' : 'Create and add another'}</button>}
        {activeStep === 'review' && <button className="button button-primary" type="submit" onClick={() => { submitNext.current = 'close'; }} disabled={saving || uploading || Boolean(finishTrial)}>{saving ? 'Saving…' : visualOnly ? 'Save visual draft' : item ? 'Save card' : 'Create card'}</button>}
      </div>
      <div className={editorStyles.formActions}>
        <span className={editorStyles.formStatus}>{bakingPoster ? 'Building scene poster…' : uploading ? 'Uploading artwork…' : hasUnsavedChanges ? 'Unsaved changes' : 'All changes saved'}</span>
        <button className="button button-quiet" type="button" onClick={cancel} disabled={uploading || saving}>Cancel</button>
      </div>
    </div>
    </div>
    </div>
    {discardPrompt && <div className={styles.discardNotice} role="alert"><p>Discard the changes in this draft?</p><button className="button button-quiet" type="button" onClick={() => setDiscardPrompt(false)}>Continue editing</button><button className="button button-danger" type="button" onClick={onCancel}>Discard</button></div>}
    {posterError && <p className={styles.fieldError} role="alert">{posterError}</p>}
  </form>;
}
