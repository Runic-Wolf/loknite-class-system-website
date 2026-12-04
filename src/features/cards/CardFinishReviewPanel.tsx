import { CardFinishTargets, type FinishTargetScope } from './CardFinishTargets';
import { CardLivingPresetShelf } from './CardLivingPresetShelf';
import type { CardLivingPreset } from './card-living-presets';
import type { SceneLayer, SceneLayerDescriptor, SceneSettings } from './card-scene';
import styles from './CardFinishReviewPanel.module.css';

type Props = {
  state: {
    planes: readonly SceneLayerDescriptor[];
    settings: SceneSettings;
    mageFullArt: boolean;
    scope: FinishTargetScope;
    selectedLayer: SceneLayer | null;
    proofPending: boolean;
    canUndo: boolean;
    uploading: boolean;
    frameId: string;
    activePresetId: string | null;
    showWholeCardLooks: boolean;
    isolateFinish: boolean;
  };
  actions: {
    undo: () => void;
    cancelProof: () => void;
    applyProof: () => void;
    selectFrame: () => void;
    selectPlane: (id: SceneLayer) => void;
    selectFlairs: () => void;
    applyLivingPreset: (preset: CardLivingPreset) => void;
    toggleIsolation: (isolate: boolean) => void;
  };
};

export function CardFinishReviewPanel({ state, actions }: Props) {
  const {
    planes, settings, mageFullArt, scope, selectedLayer, proofPending,
    canUndo, uploading, frameId, activePresetId, showWholeCardLooks, isolateFinish,
  } = state;
  const {
    undo, cancelProof, applyProof, selectFrame, selectPlane,
    selectFlairs, applyLivingPreset, toggleIsolation,
  } = actions;
  const previewTarget = scope === 'frame'
    ? 'Frame'
    : scope === 'flairs'
      ? 'Living Flairs'
      : planes.find(plane => plane.id === selectedLayer)?.label ?? 'card layer';

  return <>
    <div className={styles.finishReview} data-proof-pending={proofPending} role="group" aria-label="Finish draft controls">
      <span className={styles.finishReviewSigil} aria-hidden="true">
        <svg viewBox="0 0 36 38" fill="none">
          <path d="M18 2.75 30.25 11 27 28 18 35.25 9 28 5.75 11 18 2.75Z" />
          <path d="M5.75 11 18 19.5 30.25 11M18 19.5v15.75M18 19.5 11 10.4M18 19.5l7-9.1" />
        </svg>
      </span>
      <span className={styles.finishReviewCopy} role="status">
        <small className={styles.finishReviewEyebrow}>{proofPending ? 'TEMPORARY PROOF' : `PREVIEW BENCH · ${previewTarget.toUpperCase()}`}</small>
        <strong>{proofPending ? 'Review this finish on the card' : 'Choose a finish to preview it'}</strong>
        <span>{proofPending ? 'Apply it to the draft or cancel to discard.' : `Choose a finish for ${previewTarget}. Your draft changes only when you apply.`}</span>
      </span>
      <div className={styles.finishReviewActions}>
        {canUndo && <button className="button button-quiet" type="button" onClick={undo}>Undo last apply</button>}
        {proofPending && <>
          <button className="button button-quiet" type="button" disabled={uploading} onClick={cancelProof}>Cancel proof</button>
          <button className="button button-primary" type="button" disabled={uploading} onClick={applyProof}>Apply to draft</button>
        </>}
      </div>
    </div>
    {planes.length > 0 && <div className={styles.finishTargetIntro}>
      <strong>Choose what to finish</strong>
      <small>Pick a surface; its finish controls appear below.</small>
    </div>}
    <CardFinishTargets planes={planes} settings={settings} mageFullArt={mageFullArt}
      scope={scope} selectedLayer={selectedLayer}
      onSelectFrame={selectFrame}
      onSelectPlane={selectPlane}
      onSelectFlairs={selectFlairs} />
    {showWholeCardLooks && <CardLivingPresetShelf
      frameId={frameId}
      targets={planes}
      activePresetId={activePresetId}
      onApply={applyLivingPreset}
    />}
    {planes.length > 0 && <label className={styles.finishIsolation}>
      <input type="checkbox" checked={isolateFinish} onChange={event => toggleIsolation(event.currentTarget.checked)} />
      Show only effects on this target
    </label>}
    {!planes.length && <p role="status">Add an illustration or scene in Artwork to unlock art finishes.</p>}
  </>;
}
