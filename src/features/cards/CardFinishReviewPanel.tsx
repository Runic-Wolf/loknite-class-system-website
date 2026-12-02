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
    canUndo, uploading, frameId, showWholeCardLooks, isolateFinish,
  } = state;
  const {
    undo, cancelProof, applyProof, selectFrame, selectPlane,
    selectFlairs, applyLivingPreset, toggleIsolation,
  } = actions;

  return <>
    <div className={styles.finishReview} role="group" aria-label="Finish draft controls">
      <span role="status">{proofPending
        ? 'Proof awaiting your decision · Apply to keep these changes, or cancel to restore the draft.'
        : 'Choose a finish to preview it'}</span>
      {canUndo && <button className="button button-quiet" type="button" onClick={undo}>Undo last apply</button>}
      {proofPending && <>
        <button className="button button-quiet" type="button" disabled={uploading} onClick={cancelProof}>Cancel proof</button>
        <button className="button button-primary" type="button" disabled={uploading} onClick={applyProof}>Apply to draft</button>
      </>}
    </div>
    {planes.length > 0 && <div className={styles.finishTargetIntro}>
      <span className="eyebrow">FINISH BY TARGET</span>
      <strong>Choose what you want to finish</strong>
      <small>Effects in the library below apply only to the selected target. Whole-card looks are separate.</small>
    </div>}
    <CardFinishTargets planes={planes} settings={settings} mageFullArt={mageFullArt}
      scope={scope} selectedLayer={selectedLayer}
      onSelectFrame={selectFrame}
      onSelectPlane={selectPlane}
      onSelectFlairs={selectFlairs} />
    {showWholeCardLooks && <CardLivingPresetShelf
      frameId={frameId}
      targets={planes}
      onApply={applyLivingPreset}
    />}
    {planes.length > 0 && <label className={styles.finishIsolation}>
      <input type="checkbox" checked={isolateFinish} onChange={event => toggleIsolation(event.currentTarget.checked)} />
      Show only effects on this target
    </label>}
    {!planes.length && <p role="status">Add an illustration or scene in Artwork to unlock art finishes.</p>}
  </>;
}
