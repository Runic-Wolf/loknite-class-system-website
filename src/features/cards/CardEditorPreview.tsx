import { useEffect, useRef, useState, type RefObject } from 'react';
import type { CardRow } from './types';
import { sceneMediaUrl, type SceneLayer } from './card-scene';
import { CardFace } from './CardFace';
import { CardArtMapShelf } from './CardArtMapShelf';
import { veyrLivingFullArt } from '../../../shared/card-demo.js';
import styles from './CardEditorPreview.module.css';

type PreviewField = 'name' | 'type' | 'element' | 'cost' | 'ruleText' | 'flavourText';

type Props = {
  previewRef: RefObject<HTMLElement | null>;
  row: CardRow;
  fullRule: string;
  fullFlavour: string;
  artPreview: string | null;
  saving: boolean;
  canPreviewFinish: boolean;
  visualOnly: boolean;
  sceneExists: boolean;
  singleArtwork: boolean;
  demoPreview: boolean;
  demoActionDisabled: boolean;
  showScene: boolean;
  showSceneMotion: boolean;
  selectedLayer: SceneLayer | null;
  showFinishComparison: boolean;
  showOriginal: boolean;
  onSceneLayerMove: (layer: SceneLayer, x: number, y: number) => void;
  onSelectField: (field: PreviewField) => void;
  onChooseArtwork: () => void;
  onArtworkOffsetChange: (x: number, y: number) => void;
  onSceneVisibilityChange: (visible: boolean) => void;
  onSceneMotionChange: (visible: boolean) => void;
  onOriginalChange: (visible: boolean) => void;
  onUseDemoArtwork: () => void;
};

export function CardEditorPreview({ previewRef, row, fullRule,
  fullFlavour, artPreview, saving, canPreviewFinish, visualOnly, sceneExists, singleArtwork, demoPreview, showScene,
  demoActionDisabled, showSceneMotion, selectedLayer, showFinishComparison, showOriginal, onSceneLayerMove,
  onSelectField, onChooseArtwork, onArtworkOffsetChange, onSceneVisibilityChange, onSceneMotionChange,
  onOriginalChange, onUseDemoArtwork }: Props) {
  const [previewWidth, setPreviewWidth] = useState<160 | 220 | 360>(220);
  const [fanLayers, setFanLayers] = useState(false);
  const [showGuides, setShowGuides] = useState(false);
  const [mobilePreviewExpanded, setMobilePreviewExpanded] = useState(false);
  const [compactLayout, setCompactLayout] = useState(false);
  const mobilePreviewDialog = useRef<HTMLDialogElement>(null);
  const showSceneControls = sceneExists || demoPreview || (singleArtwork && canPreviewFinish);
  const hasVisibleLayers = sceneExists || demoPreview;
  const showScenePreview = showScene && (sceneExists || Boolean(row.sceneBackPath) || demoPreview || (singleArtwork && canPreviewFinish));
  const thumbnailSource = artPreview ?? sceneMediaUrl(row.scenePosterPath) ?? sceneMediaUrl(row.artPath)
    ?? sceneMediaUrl(row.sceneMidPath) ?? sceneMediaUrl(row.sceneFrontPath) ?? sceneMediaUrl(row.sceneBackPath) ?? row.ownerIcon;

  useEffect(() => {
    let container = previewRef.current?.parentElement ?? null;
    while (container && getComputedStyle(container).containerType === 'normal') container = container.parentElement;
    if (!container) return;

    const syncLayout = () => setCompactLayout(container!.getBoundingClientRect().width < 760);
    const observer = new ResizeObserver(syncLayout);
    observer.observe(container);
    syncLayout();
    return () => observer.disconnect();
  }, [previewRef]);

  useEffect(() => {
    const dialog = mobilePreviewDialog.current;
    if (!dialog) return;
    if (compactLayout && mobilePreviewExpanded && !dialog.open) dialog.showModal();
    else if ((!compactLayout || !mobilePreviewExpanded) && dialog.open) dialog.close();
  }, [compactLayout, mobilePreviewExpanded]);

  const previewVisual = <div className={styles.previewMat} data-view-width={previewWidth}>
    <span className={styles.previewStageLight} aria-hidden="true" />
    <div className={styles.livePreview}>
      <CardFace row={row} fullRule={fullRule} fullFlavour={fullFlavour} artPreview={artPreview}
        editable={!saving && !canPreviewFinish} fitText previewScene={showScenePreview}
        previewSceneMotion={showSceneMotion} freezeMotion={!showSceneMotion} fanLayers={fanLayers}
        selectedLayer={selectedLayer} onSceneLayerMove={onSceneLayerMove}
        onSelectField={visualOnly ? undefined : onSelectField}
        onChooseArtwork={visualOnly ? undefined : onChooseArtwork}
        onArtworkOffsetChange={onArtworkOffsetChange} />
      {showGuides && <div className={styles.compositionGuides} aria-hidden="true"><span /><i /><b /></div>}
    </div>
  </div>;

  const previewControls = <>
    {showFinishComparison && <div className={styles.previewComparison} role="group" aria-label="Compare test with original">
      <button type="button" aria-pressed={showOriginal} onClick={() => onOriginalChange(true)}>Original</button>
      <button type="button" aria-pressed={!showOriginal} onClick={() => onOriginalChange(false)}>Proof</button>
    </div>}
    {demoPreview && <>
      <div className={styles.demoPreviewMeta} role="group" aria-label="Preview sources">
        <p className={styles.demoPreviewBadge}><span>Example art</span><strong>Veyr · sample</strong></p>
        <p className={styles.demoPreviewFrame}><span>Current frame</span><strong>{row.ownerName ? `${row.ownerName} · ${row.ownerTier ?? 'class'}` : 'Neutral'}</strong></p>
      </div>
      <button type="button" className="button button-quiet" disabled={demoActionDisabled} onClick={onUseDemoArtwork}>Use Veyr artwork in this draft</button>
      <details className={styles.referenceMaps}><summary>See the example’s auxiliary maps</summary><CardArtMapShelf /></details>
    </>}
    {showSceneControls && row.visualProfile === 'full-art-v1' && <div className={styles.scenePreviewControls}>
      {hasVisibleLayers && <label><input type="checkbox" checked={showScene} onChange={event => {
        const visible = event.currentTarget.checked;
        if (!visible) setFanLayers(false);
        onSceneVisibilityChange(visible);
      }} /> Show scene layers</label>}
      <label><input type="checkbox" checked={showSceneMotion} disabled={!showScene} onChange={event => onSceneMotionChange(event.currentTarget.checked)} /> Interactive light, depth and particles</label>
      {hasVisibleLayers && <button type="button" className={styles.sceneStackButton} aria-pressed={fanLayers} disabled={!showScene}
        onClick={() => setFanLayers(value => !value)}>
        <span aria-hidden="true">◫</span>{fanLayers ? 'Collapse depth stack' : 'Inspect depth stack'}
      </button>}
    </div>}
    <label className={styles.compositionGuideToggle}><input type="checkbox" checked={showGuides} onChange={event => setShowGuides(event.currentTarget.checked)} /> Composition guides</label>
    <p className={styles.previewHint}>{fanLayers
      ? 'The depth planes separate for inspection; the foreground stays pinned to its source art.'
      : showScene && selectedLayer && hasVisibleLayers
        ? 'Drag the selected layer in the preview, or use the position controls.'
        : 'Drag the artwork to reframe it. Use Artwork framing for precise zoom and position.'}</p>
  </>;

  return <section ref={previewRef} id="card-preview" className={styles.previewColumn} aria-label="Live card preview" tabIndex={-1}
    >
    {compactLayout ? <>
      <div className={styles.previewDock}>
        <div className={styles.previewThumbnail} aria-hidden="true">
          {thumbnailSource ? <img src={thumbnailSource} alt="" /> : <span>◇</span>}
          <b>{row.cost || '0'}</b>
        </div>
        <div className={styles.previewDockCopy}>
          <strong>Card preview</strong>
          <span>{row.name || 'Untitled card'}</span>
          <small>{row.type || 'Card draft'}</small>
        </div>
        <button type="button" className={styles.previewDockButton} aria-haspopup="dialog" aria-expanded={mobilePreviewExpanded}
          aria-controls="mobile-card-preview" onClick={() => setMobilePreviewExpanded(true)}>
          <span aria-hidden="true">⤢</span> Preview
        </button>
      </div>
      <dialog ref={mobilePreviewDialog} id="mobile-card-preview" className={styles.previewDialog} aria-label="Live card preview"
        onClose={() => setMobilePreviewExpanded(false)} onClick={event => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}>
        <div className={styles.previewDialogHeading}>
          <div className={styles.previewHeadingCopy}>
            <strong><span aria-hidden="true">◈</span> Live preview</strong>
            <span className={styles.previewCardName}>{row.name || 'Untitled card'}</span>
          </div>
          <button type="button" className={styles.previewDialogClose} onClick={() => mobilePreviewDialog.current?.close()}>
            <span aria-hidden="true">×</span> Close
          </button>
        </div>
        <div className={styles.previewDialogBody}>
          <div className={styles.previewSizes} role="group" aria-label="Card preview size">
            {([160, 220, 360] as const).map(width => <button key={width} type="button" aria-pressed={previewWidth === width}
              onClick={() => setPreviewWidth(width)} aria-label={width === 360 ? 'Detail view' : `${width} pixel card`}>{width === 360 ? 'Detail' : width}</button>)}
          </div>
          {previewVisual}
          {previewControls}
        </div>
      </dialog>
    </> : <>
      <div className={styles.previewHeading}>
        <div className={styles.previewHeadingCopy}>
          <strong><span aria-hidden="true">◈</span> Live card</strong>
          <span className={styles.previewCardName}>{row.name || 'Untitled card'}</span>
        </div>
        <div className={styles.previewSizes} role="group" aria-label="Card preview size">
          {([160, 220, 360] as const).map(width => <button key={width} type="button" aria-pressed={previewWidth === width}
            onClick={() => setPreviewWidth(width)} aria-label={width === 360 ? 'Detail view' : `${width} pixel card`}>{width === 360 ? 'Detail' : width}</button>)}
        </div>
      </div>
      {previewVisual}
      {previewControls}
    </>}
  </section>;
}
