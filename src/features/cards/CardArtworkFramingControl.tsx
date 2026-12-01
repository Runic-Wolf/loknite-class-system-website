import { CardEditorRangeControl } from './CardEditorRangeControl';
import styles from './CardArtworkFramingControl.module.css';

type FramingField = 'artZoomPercent' | 'artOffsetXPercent' | 'artOffsetYPercent';

type Props = {
  artFlipX: boolean;
  canFrameArtwork: boolean;
  hasScene: boolean;
  saving: boolean;
  uploading: boolean;
  rebuildPoster: boolean;
  zoom: number;
  offsetX: number;
  offsetY: number;
  onMirror: () => void;
  onRebuildPosterChange: (enabled: boolean) => void;
  onFramingChange: (field: FramingField, value: number) => void;
};

export function CardArtworkFramingControl({ artFlipX, canFrameArtwork, hasScene, saving, uploading,
  rebuildPoster, zoom, offsetX, offsetY, onMirror, onRebuildPosterChange, onFramingChange }: Props) {
  return <section className={styles.framingPanel} aria-label="Artwork framing">
    <div><strong>Artwork framing</strong><p>{canFrameArtwork
      ? 'Drag the image in the preview, or adjust zoom and position here.'
      : 'Add artwork to enable zoom and position controls.'}</p></div>
    <button className="button button-quiet" type="button" aria-pressed={artFlipX} disabled={saving || !canFrameArtwork}
      onClick={onMirror}>Mirror artwork horizontally</button>
    {hasScene && <label className={styles.rebuildPoster}>
      <input type="checkbox" checked={rebuildPoster} disabled={saving || uploading}
        onChange={event => onRebuildPosterChange(event.currentTarget.checked)} />
      Rebuild scene poster on save
    </label>}
    <div className={styles.framingGrid}>
      <CardEditorRangeControl label="Zoom" min={50} max={200} suffix="%" value={zoom} disabled={!canFrameArtwork}
        onChange={value => onFramingChange('artZoomPercent', value)} />
      <CardEditorRangeControl label="Horizontal position" min={-50} max={50} suffix="%" value={offsetX}
        onChange={value => onFramingChange('artOffsetXPercent', value)} />
      <CardEditorRangeControl label="Vertical position" min={-50} max={50} suffix="%" value={offsetY}
        onChange={value => onFramingChange('artOffsetYPercent', value)} />
    </div>
  </section>;
}
