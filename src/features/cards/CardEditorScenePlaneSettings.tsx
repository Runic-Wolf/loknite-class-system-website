import { isCustomSceneLayer, sceneLayerBounds } from '../../../shared/card-scene.js';
import { MediaUploadField } from '../../ui/MediaUploadField';
import { ArtworkPlanePreview } from './ArtworkPlanePreview';
import { CardEditorRangeControl } from './CardEditorRangeControl';
import type { SceneLayer, SceneLayerDescriptor, SceneLayerSettings } from './card-scene';
import styles from './cards.module.css';

type Props = {
  layer: SceneLayerDescriptor;
  settings: SceneLayerSettings;
  imageValue: string;
  previewPath?: string | undefined;
  imageError?: string | undefined;
  uploadId: string;
  focusLayerId: SceneLayer;
  saving: boolean;
  uploading: boolean;
  onNameChange: (name: string) => void;
  onImageChange: (path: string) => void;
  onUploadingChange: (active: boolean) => void;
  onSettingsChange: (patch: Partial<SceneLayerSettings>) => void;
  onSetFocus: () => void;
  onReset: () => void;
  onRemove: () => void;
};

export function CardEditorScenePlaneSettings({
  layer, settings, imageValue, previewPath, imageError, uploadId, focusLayerId, saving, uploading,
  onNameChange, onImageChange, onUploadingChange, onSettingsChange, onSetFocus, onReset, onRemove,
}: Props) {
  const custom = isCustomSceneLayer(layer.id);
  const canBreakOut = layer.id === 'front' || custom;

  return <>
    {layer.custom && <label className={styles.field}><span>Plane name</span>
      <input maxLength={48} value={settings.label ?? layer.label} onChange={event => onNameChange(event.currentTarget.value.slice(0, 48))}
        placeholder="Ex.: Katana, fragmento da capa, galho próximo" />
    </label>}
    <MediaUploadField
      key={layer.id}
      id={uploadId}
      presentation="studio"
      label={`${layer.label} image`}
      hint={layer.hint + ' Use a transparent PNG for cutout planes; keep the full 1000 × 1400 canvas.'}
      artworkRole={layer.id === 'back' ? 'background' : 'cutout'}
      value={imageValue}
      error={imageError}
      onChange={onImageChange}
      onUploadingChange={onUploadingChange}
    />
    <ArtworkPlanePreview key={previewPath} path={previewPath} cutout={layer.id !== 'back'} label={layer.label} />
    <div className={styles.visualGrid}>
      {([
        ['x', 'Layer horizontal position', '%'], ['y', 'Layer vertical position', '%'], ['zoom', 'Layer zoom', '%'],
        ['opacity', 'Layer opacity', '%'], ['depth', 'Parallax depth', ''],
      ] as const).map(([key, label, suffix]) => (
        <CardEditorRangeControl key={key} label={label} min={sceneLayerBounds[key][0]!} max={sceneLayerBounds[key][1]!}
          suffix={suffix} value={settings[key]} onChange={value => onSettingsChange({ [key]: value })} />
      ))}
    </div>
    <label><input type="checkbox" checked={settings.visible} onChange={event => onSettingsChange({ visible: event.currentTarget.checked })} /> Show selected layer</label>
    <div className={styles.focusPlaneControl}>
      <span><strong>Parallax focus</strong><small>This plane stays still; closer and farther planes move around it.</small></span>
      <button type="button" className="button button-quiet" aria-pressed={focusLayerId === layer.id}
        disabled={saving || focusLayerId === layer.id} onClick={onSetFocus}>
        {focusLayerId === layer.id ? 'Focus anchor' : 'Set as focus'}
      </button>
    </div>
    {canBreakOut && <label className={styles.flairOption}>
      <input type="checkbox" checked={settings.breakout ?? false} onChange={event => onSettingsChange({
        breakout: event.currentTarget.checked,
        ...(event.currentTarget.checked ? { followFocusPlane: settings.followFocusPlane ?? true } : {}),
      })} />
      <span className={styles.flairGlyph} aria-hidden="true">↗</span>
      <span><strong>Cross the card frame</strong><small>This cutout stays anchored; particles can move around it.</small></span>
    </label>}
    {canBreakOut && (settings.breakout ?? false) && <label className={styles.flairOption}>
      <input type="checkbox" checked={settings.followFocusPlane ?? true}
        onChange={event => onSettingsChange({ followFocusPlane: event.currentTarget.checked })} />
      <span className={styles.flairGlyph} aria-hidden="true">⊙</span>
      <span><strong>Anchor to focus plane</strong><small>Follow its position and zoom. This cutout’s controls become fine offsets, so it stays attached as the composition changes.</small></span>
    </label>}
    {canBreakOut && (settings.breakout ?? false) && <label className={styles.flairOption}>
      <input type="checkbox" checked={settings.breakoutOverRules ?? false}
        onChange={event => onSettingsChange({ breakoutOverRules: event.currentTarget.checked })} />
      <span className={styles.flairGlyph} aria-hidden="true">↓</span>
      <span><strong>Cross the rules panel</strong><small>Allow this cutout to overlap the rules and extend past the bottom edge.</small></span>
    </label>}
    <button type="button" className="button button-quiet" disabled={uploading} onClick={onReset}>Reset selected plane</button>
    {custom && <button type="button" className="button button-quiet" disabled={uploading} onClick={onRemove}>Remove depth plane</button>}
  </>;
}
