import type { ReactNode } from 'react';
import { checkArtwork } from '../../ui/artwork-files';
import styles from './cards.module.css';
import { isCustomSceneLayer } from '../../../shared/card-scene.js';
import { sceneMediaUrl, type SceneLayer } from './card-scene';

export type PlaneImageCheck = {
  path: string;
  available: boolean;
  issue: ReturnType<typeof checkArtwork>;
};

export type PlaneLibraryLayer = {
  id: SceneLayer;
  label: string;
  source: string | undefined;
  required: boolean;
};

type Props = {
  mode: 'artwork' | 'finish';
  layers: PlaneLibraryLayer[];
  imageChecks: Record<string, PlaneImageCheck | undefined>;
  selectedLayer: SceneLayer | null;
  focusLayerId: SceneLayer;
  demoPreview: boolean;
  plannedPlaneCount: number;
  maxPlaneCount: number;
  saving: boolean;
  children?: ReactNode;
  onSelectLayer: (layer: SceneLayer) => void;
  onImageLoaded: (layer: SceneLayer, path: string, issue: PlaneImageCheck['issue']) => void;
  onImageError: (layer: SceneLayer, path: string) => void;
  onAddLayer: () => void;
};

export function CardEditorPlaneLibrary({
  mode, layers, imageChecks, selectedLayer, focusLayerId, demoPreview,
  plannedPlaneCount, maxPlaneCount, saving, children,
  onSelectLayer, onImageLoaded, onImageError, onAddLayer,
}: Props) {
  const isArtwork = mode === 'artwork';

  return <div className={styles.sceneLayerControls}>
    <div className={styles.layerLibraryHead}>
      <strong>{isArtwork ? 'Choose an artwork plane' : 'Choose a plane to finish'}</strong>
      <small>{isArtwork ? 'Each file uses the same 5:7 canvas and crop.' : 'Materials and particle streams are independent for every plane.'}</small>
    </div>
    <div className={styles.layerTileGrid} aria-label="Card artwork layers">
      {layers.map(({ id, label, source, required }, index) => {
        const imageCheck = imageChecks[id]?.path === source ? imageChecks[id] : undefined;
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
          onClick={() => onSelectLayer(id)}>
          <span className={styles.layerTileIndex}>{source ? <img src={sceneMediaUrl(source) ?? undefined} alt=""
            onLoad={event => onImageLoaded(id, source, checkArtwork(event.currentTarget, id === 'back' ? 'background' : 'cutout'))}
            onError={() => onImageError(id, source)} /> : String(index + 1).padStart(2, '0')}</span>
          <span><strong>{label}</strong><small>{id === focusLayerId ? 'Focus anchor · ' : ''}{sourceStatus}</small></span>
          <span className={styles.layerTileMark} aria-hidden="true">{source ? '●' : '＋'}</span>
        </button>;
      })}
      {isArtwork && <button type="button" className={`${styles.layerTile} ${styles.addLayerTile}`} disabled={plannedPlaneCount >= maxPlaneCount || saving}
        onClick={onAddLayer}>
        <span className={styles.layerTileIndex}>＋</span>
        <span><strong>Add a depth plane</strong><small>{plannedPlaneCount >= maxPlaneCount ? `${maxPlaneCount}-plane limit reached` : 'One more aligned image layer'}</small></span>
        <span className={styles.layerTileMark} aria-hidden="true">{plannedPlaneCount >= maxPlaneCount ? String(maxPlaneCount) : '＋'}</span>
      </button>}
    </div>
    {children}
  </div>;
}
