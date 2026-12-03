import { isCustomSceneLayer, maxScenePlanes } from '../../../shared/card-scene.js';
import { cardMasks } from '../../../shared/card-masks.js';
import { sceneMediaUrl, type SceneLayer, type SceneLayerDescriptor, type SceneLayerSettings } from './card-scene';
import { CardEditorPlaneLibrary } from './CardEditorPlaneLibrary';
import { CardEditorScenePlaneSettings } from './CardEditorScenePlaneSettings';
import type { CardEditorArtworkStageProps } from './CardEditorStudioTypes';
import type { FormValues } from './card-editor-form';
import styles from './cards.module.css';
import editorStyles from './CardEditor.module.css';

export function CardEditorArtworkStage({ values, form, saving, uploading, state, actions }: CardEditorArtworkStageProps) {
  const {
    demoPreview, activeSceneSettings, editableSceneLayers, plannedLayerIds, planeImageChecks,
    selectedLayer, selectedSettings, focusLayerId, plannedPlaneCount,
  } = state;
  const selectedPlane = selectedLayer ? editableSceneLayers.find(layer => layer.id === selectedLayer) : undefined;

  return <>
    <CardEditorPlaneLibrary
      mode="artwork"
      layers={editableSceneLayers.map(({ id, label }) => ({
        id, label, source: actions.planePath(id, false), required: plannedLayerIds.includes(id),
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
    />
    {selectedPlane && selectedSettings && <SelectedArtworkPlane
      layer={selectedPlane}
      settings={selectedSettings}
      form={form}
      values={values}
      focusLayerId={focusLayerId}
      saving={saving}
      uploading={uploading}
      previewPath={actions.planePath(selectedPlane.id, false)}
      onChangeLayer={actions.changeLayer}
      onMarkUpload={actions.markUpload}
      onSetFocus={() => actions.changeLayer('back', { focusLayer: selectedPlane.id })}
      onReset={actions.resetSelectedPlane}
      onRemove={actions.removeSelectedPlane}
      onPosterError={actions.setPosterError}
    />}
    <AtmospherePresets
      values={values}
      saving={saving}
      onSelect={path => {
        form.setValue('sceneSmokePath', path, { shouldDirty: true, shouldValidate: true });
        actions.setPosterError('');
      }}
    />
    {(sceneLayersHaveArt(values) || editableSceneLayers.some(layer => layer.custom && activeSceneSettings[layer.id]?.sourcePath)) &&
      <button className="button button-quiet" type="button" disabled={uploading} onClick={() => {
        for (const field of ['sceneBackPath', 'sceneSmokePath', 'sceneMidPath', 'sceneFrontPath'] as const) {
          form.setValue(field, '', { shouldDirty: true });
        }
        actions.updateScene(current => Object.fromEntries(Object.entries(current).filter(([id]) => !isCustomSceneLayer(id))));
        actions.setPlannedPlaneCount(4);
        actions.setSelectedLayer(null);
        actions.setPosterError('');
      }}>Clear all scene layers</button>}
  </>;
}

type SelectedArtworkPlaneProps = {
  layer: SceneLayerDescriptor;
  settings: SceneLayerSettings;
  form: CardEditorArtworkStageProps['form'];
  values: Partial<FormValues>;
  focusLayerId: SceneLayer;
  saving: boolean;
  uploading: boolean;
  previewPath?: string | undefined;
  onChangeLayer: (layer: SceneLayer, patch: Partial<SceneLayerSettings>) => void;
  onMarkUpload: (field: string, active: boolean) => void;
  onSetFocus: () => void;
  onReset: () => void;
  onRemove: () => void;
  onPosterError: (message: string) => void;
};

function SelectedArtworkPlane({
  layer, settings, form, values, focusLayerId, saving, uploading, previewPath,
  onChangeLayer, onMarkUpload, onSetFocus, onReset, onRemove, onPosterError,
}: SelectedArtworkPlaneProps) {
  const imageValue = layer.field ? values[layer.field] ?? '' : settings.sourcePath ?? '';
  const uploadId = layer.field ? `card-${layer.field}` : `card-${layer.id}-path`;

  return <CardEditorScenePlaneSettings
    layer={layer}
    settings={settings}
    imageValue={imageValue}
    previewPath={previewPath}
    imageError={layer.field ? form.formState.errors[layer.field]?.message : undefined}
    uploadId={uploadId}
    focusLayerId={focusLayerId}
    saving={saving}
    uploading={uploading}
    onNameChange={name => onChangeLayer(layer.id, { custom: true, label: name })}
    onImageChange={path => {
      if (layer.field) form.setValue(layer.field, path, { shouldDirty: true, shouldValidate: true });
      else onChangeLayer(layer.id, { custom: true, label: settings.label ?? layer.label, sourcePath: path.trim() || null });
      onPosterError('');
    }}
    onUploadingChange={active => onMarkUpload(layer.field ?? layer.id, active)}
    onSettingsChange={patch => onChangeLayer(layer.id, patch)}
    onSetFocus={onSetFocus}
    onReset={onReset}
    onRemove={onRemove}
  />;
}

type AtmospherePresetsProps = {
  values: Partial<FormValues>;
  saving: boolean;
  onSelect: (path: string) => void;
};

function AtmospherePresets({ values, saving, onSelect }: AtmospherePresetsProps) {
  const masks = cardMasks.filter(mask => mask.group === 'Atmosphere');
  if (!masks.length) return null;

  return <div className={editorStyles.atmosphereLibrary}>
    <div className={styles.layerLibraryHead}><strong>Atmosphere pieces</strong><small>Catalog textures can be used as a base, then replaced with author artwork.</small></div>
    <div className={styles.maskGallery} aria-label="Atmosphere presets">
      {masks.map(mask => <button key={mask.id} type="button" className={styles.maskTile}
        aria-pressed={values.sceneSmokePath === mask.path} onClick={() => onSelect(mask.path)} disabled={saving}>
        <span className={styles.maskTileImage}><img src={sceneMediaUrl(mask.path) ?? undefined} alt="" loading="lazy" /></span>
        <span><strong>{mask.label}</strong><small>Catalog atmosphere</small></span>
      </button>)}
    </div>
  </div>;
}

function sceneLayersHaveArt(values: Partial<FormValues>) {
  return Boolean(values.sceneBackPath || values.sceneSmokePath || values.sceneMidPath || values.sceneFrontPath);
}
