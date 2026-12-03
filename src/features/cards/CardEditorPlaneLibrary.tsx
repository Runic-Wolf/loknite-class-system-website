import type { ReactNode } from 'react';
import { checkArtwork } from '../../ui/artwork-files';
import { ArtworkPlaneSpecimen } from './ArtworkPlaneSpecimen';
import styles from './CardEditorPlaneLibrary.module.css';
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
  const readyCount = layers.filter(({ id, source }) => {
    const check = imageChecks[id];
    return Boolean(source && check?.path === source && check.available && !check.issue);
  }).length;

  return <section className={styles.library} aria-label={isArtwork ? 'Artwork plane library' : 'Finish plane library'}>
    <header className={styles.libraryHead}>
      <div className={styles.libraryTitle}>
        <span className={styles.kicker}>{isArtwork ? 'ARTWORK STACK' : 'FINISH TARGET'}</span>
        <h3>{isArtwork ? 'Planes of depth' : 'Choose a plane'}</h3>
        <small>{isArtwork ? 'Back to front · shared 5:7 canvas.' : 'Finishes and particles are set per plane.'}</small>
      </div>
      <span className={styles.stackCount} aria-label={`${readyCount} of ${layers.length} images checked and ready`}>
        <b>{String(readyCount).padStart(2, '0')}</b><i>/</i>{String(layers.length).padStart(2, '0')}<small>READY</small>
      </span>
    </header>
    <div className={styles.layerTileGrid} role="group" aria-label="Card artwork planes">
      {layers.map(({ id, label, source, required }, index) => {
        const imageCheck = imageChecks[id]?.path === source ? imageChecks[id] : undefined;
        const imageIssue = imageCheck?.issue;
        const imageState = !source ? required ? 'missing' : 'optional'
          : !imageCheck ? 'checking'
            : !imageCheck.available ? 'unavailable'
              : imageIssue ? 'invalid' : 'ready';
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
        const depthLabel = id === 'back' ? 'FAR'
          : id === 'smoke' ? 'ATMOSPHERE'
            : id === 'mid' ? 'MIDGROUND'
              : id === 'front' ? 'NEAR'
                : 'CUSTOM';

        return <button key={id} type="button" className={styles.layerTile}
          data-plane={id}
          data-selected={selectedLayer === id} data-planned={required} data-linked={Boolean(source)}
          data-state={imageState}
          data-unavailable={Boolean(imageCheck && !imageCheck.available) || undefined}
          data-invalid={Boolean(imageIssue) || undefined}
          data-missing={required && !source || undefined} aria-pressed={selectedLayer === id}
          aria-label={`${label}${id === focusLayerId ? ', focus anchor' : ''}: ${sourceStatus}${imageIssue ? `. ${imageIssue.message}` : ''}`}
          onClick={() => onSelectLayer(id)}>
          <span className={styles.layerTileMedia} data-empty={!source || undefined}>
            {source && !(imageCheck && !imageCheck.available)
              ? <img src={sceneMediaUrl(source) ?? undefined} alt="" decoding="async"
                onLoad={event => onImageLoaded(id, source, checkArtwork(event.currentTarget, id === 'back' ? 'background' : 'cutout'))}
                onError={() => onImageError(id, source)} />
              : source
                ? <span className={styles.mediaPlaceholder} aria-hidden="true">!</span>
                : <ArtworkPlaneSpecimen layer={id} />}
            <span className={styles.layerTileIndex} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          </span>
          <span className={styles.layerTileCopy}>
            <strong>{label}{id === focusLayerId && <em>FOCUS</em>}</strong>
            <span className={styles.layerTileDepth} data-plane={id}>{depthLabel}</span>
            <small>{sourceStatus}</small>
          </span>
          <span className={styles.layerTileMark} data-state={imageState} aria-hidden="true">
            {imageState === 'ready' ? '✓' : imageState === 'checking' ? '…' : imageState === 'optional' ? '＋' : '!'}</span>
        </button>;
      })}
      {isArtwork && <button type="button" className={`${styles.layerTile} ${styles.addLayerTile}`} disabled={plannedPlaneCount >= maxPlaneCount || saving}
        onClick={onAddLayer}>
        <span className={styles.layerTileMedia} data-empty="true"><span className={styles.mediaPlaceholder} aria-hidden="true">＋</span>
          <span className={styles.layerTileIndex} aria-hidden="true">{String(layers.length + 1).padStart(2, '0')}</span></span>
        <span className={styles.layerTileCopy}><strong>Add a depth plane</strong>
          <small>{plannedPlaneCount >= maxPlaneCount ? `${maxPlaneCount}-plane limit reached` : 'One more aligned image layer'}</small></span>
        <span className={styles.layerTileMark} aria-hidden="true">{plannedPlaneCount >= maxPlaneCount ? '·' : '＋'}</span>
      </button>}
    </div>
    {children}
  </section>;
}
