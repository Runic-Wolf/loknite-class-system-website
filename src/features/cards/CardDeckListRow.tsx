import type { CardRow } from './types';
import styles from './CardDeckListRow.module.css';

const elementAssetNames = {
  Neutral: 'neutral', Fire: 'fire', Earth: 'earth', Water: 'water', Wind: 'wind',
  Nature: 'nature', Spiritual: 'spiritual', Arcane: 'arcane', Profane: 'profane', Holy: 'holy',
} as const;

export function CardDeckListRow({ row, selected }: { row: CardRow; selected: boolean }) {
  const artPath = row.scenePosterPath || row.artPath || row.ownerArtwork || row.ownerIcon;
  const image = artPath ? `/media/${artPath.split('/').map(encodeURIComponent).join('/')}` : null;
  const element = row.element && row.element in elementAssetNames ? row.element as keyof typeof elementAssetNames : null;
  const tier = row.ownerTier === 'SPEC' ? 'C3' : row.ownerTier;
  const artKind = row.scenePosterPath ? 'scene' : row.artPath ? 'card' : row.ownerArtwork ? 'class' : image ? 'crest' : 'empty';

  return <article className={styles.row} data-tier={tier ?? 'none'} data-selected={selected ? 'true' : undefined}>
    {image && <img className={styles.art} data-art-kind={artKind} src={image} alt="" loading="lazy" aria-hidden="true" />}
    <span className={styles.cost} aria-label={`Cost ${row.cost || '0'}`}>{row.cost || '0'}</span>
    <div className={styles.identity}>
      <h3>{row.name || 'Untitled card'}</h3>
      <span className={styles.meta}>
        <span className={styles.type}>{row.type || 'Free Note'}</span>
        {row.ownerName && <><i aria-hidden="true" /> <span className={styles.owner}>{row.ownerName}</span></>}
      </span>
    </div>
    <div className={styles.element} data-empty={element ? undefined : 'true'}>
      {element && <img src={`/media/media_vault/official/final/element/${elementAssetNames[element]}/transparent.png`} alt={row.element} title={row.element} loading="lazy" />}
    </div>
  </article>;
}
