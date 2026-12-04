import { cardMotionEffect } from '../../../shared/card-effects.js';
import { maxScenePlanes } from '../../../shared/card-scene.js';
import { CardParticlePresetPicker } from './CardParticlePresetPicker';
import { CardFinishReviewPanel } from './CardFinishReviewPanel';
import { CardFrameFinishControl } from './CardFrameFinishControl';
import { CardMageArcaneFlairControl } from './CardMageArcaneFlairControl';
import { CardEditorPlaneLibrary } from './CardEditorPlaneLibrary';
import { CardEditorFinishLayerEffects } from './CardEditorFinishLayerEffects';
import type { CardEditorFinishStageProps } from './CardEditorStudioTypes';
import styles from './cards.module.css';
import editorStyles from './CardEditor.module.css';

export function CardEditorFinishStage({ card, values, saving, uploading, state, actions }: CardEditorFinishStageProps) {
  const {
    activeSceneSettings, finishScope, finishTrial, finishPlanes, planeImageChecks, selectedLayer,
    selectedSettings, focusLayerId, plannedPlaneCount, activeParticlePreset, allParticlePlanesActive,
    linkedMasks, mageFullArt, isolateFinish, frameId, canUndoFinish, demoPreview, plannedLayerIds,
  } = state;
  const isBushiFrame = card.ownerSlot
    ? /^C1_10(?:\/|$)/.test(card.ownerSlot)
    : card.category === 'class' && card.slot === 10;

  return <>
    <CardFinishReviewPanel
      state={{
        planes: finishPlanes,
        settings: activeSceneSettings,
        mageFullArt,
        scope: finishScope,
        selectedLayer,
        proofPending: Boolean(finishTrial),
        canUndo: canUndoFinish,
        uploading,
        frameId,
        activePresetId: activeParticlePreset,
        showWholeCardLooks: finishPlanes.length > 1 && card.visualProfile === 'full-art-v1',
        isolateFinish,
      }}
      actions={{
        undo: actions.undoFinish,
        cancelProof: actions.cancelProof,
        applyProof: actions.applyProof,
        selectFrame: actions.selectFrame,
        selectPlane: actions.selectPlane,
        selectFlairs: actions.selectFlairs,
        applyLivingPreset: preset => actions.applyParticlePreset(preset.id, preset),
        toggleIsolation: actions.toggleIsolation,
      }}
    />
    {finishScope === 'frame' && <CardFrameFinishControl
      value={activeSceneSettings.back?.frameFoil ?? 0}
      onChange={value => actions.changeLayer('back', { frameFoil: value })}
    />}
    {finishScope === 'frame' && isBushiFrame &&
      <p className={styles.particleStandbyNote} role="note">Bushi frame petals are on standby for a visual remake. Fixed blossoms remain part of the frame.</p>}
    {finishScope === 'flairs' && mageFullArt && <CardMageArcaneFlairControl
      enabled={(activeSceneSettings.back?.arcaneFlairSpeed ?? 0) > 0}
      speed={activeSceneSettings.back?.arcaneFlairSpeed ?? 45}
      onToggle={enabled => {
        if (enabled) actions.showMotion();
        actions.changeLayer('back', { arcaneFlairSpeed: enabled ? 45 : 0 });
      }}
      onSpeedChange={value => actions.changeLayer('back', { arcaneFlairSpeed: value })}
    />}
    {finishScope === 'flairs' && <details className={styles.engineNotes}>
      <summary>Availability in game</summary>
      <p>{cardMotionEffect.runtime.collection}</p><p>{cardMotionEffect.runtime.unity}</p>
    </details>}
    {(finishScope === 'flairs' && finishPlanes.length > 1) && <CardEditorPlaneLibrary
      mode="finish"
      layers={finishPlanes.map(({ id, label }) => ({
        id, label, source: actions.planePath(id, true), required: plannedLayerIds.includes(id),
      }))}
      imageChecks={planeImageChecks}
      selectedLayer={selectedLayer}
      focusLayerId={focusLayerId}
      demoPreview={demoPreview}
      plannedPlaneCount={plannedPlaneCount}
      maxPlaneCount={maxScenePlanes}
      saving={saving}
      onSelectLayer={actions.selectLibraryLayer}
      onImageLoaded={(id, path, issue) => actions.setImageCheck(id, path, issue, true)}
      onImageError={(id, path) => actions.setImageCheck(id, path, null, false)}
      onAddLayer={actions.addLayer}
    >
      <CardParticlePresetPicker value={activeParticlePreset} targets={finishPlanes} disabled={saving} onSelect={actions.applyParticlePreset} />
      <button type="button" className={editorStyles.allParticlePlanes} data-active={allParticlePlanesActive}
        aria-pressed={allParticlePlanesActive} onClick={actions.toggleParticleFlight}>
        <span className={editorStyles.particleFlightGlyph} aria-hidden="true">✦</span>
        <span><strong>Flight across loaded planes</strong><small>Toggle the stream on each available art plane.</small></span>
        <i aria-hidden="true">{allParticlePlanesActive ? 'ON' : 'ADD'}</i>
      </button>
    </CardEditorPlaneLibrary>}
    {selectedLayer && selectedSettings && <CardEditorFinishLayerEffects
      target={finishPlanes.find(layer => layer.id === selectedLayer) ?? { id: selectedLayer, label: selectedLayer }}
      planes={finishPlanes}
      scope={finishScope}
      settings={selectedSettings}
      focusLayerId={focusLayerId}
      previewOnly={Boolean(finishTrial)}
      linkedMasks={linkedMasks}
      saving={saving}
      uploading={uploading}
      actions={{
        change: patch => actions.changeLayer(selectedLayer, patch),
        toggleEffect: material => actions.toggleFoilPass(selectedLayer, material),
        applyPreset: (materials, tone) => actions.applyFoilPreset(selectedLayer, materials, tone),
        changeEffect: (material, intensity, patch) => actions.changeFoilPass(selectedLayer, material, intensity, patch),
        markUpload: (material, active) => actions.markUpload(`${selectedLayer}-${material}`, active),
        enableSceneMotion: () => { actions.showScene(); actions.showMotion(); },
        clearFinishes: () => actions.changeLayer(selectedLayer, { foilPasses: {}, foilMaterial: null, foilMaskPath: null }),
      }}
    />}
  </>;
}
