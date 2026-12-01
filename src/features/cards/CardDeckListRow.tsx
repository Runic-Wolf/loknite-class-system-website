import type { CardRow } from './types';
import styles from './CardDeckListRow.module.css';

const elementAssetNames = {
  Neutral: 'neutral', Fire: 'fire', Earth: 'earth', Water: 'water', Wind: 'wind',
  Nature: 'nature', Spiritual: 'spiritual', Arcane: 'arcane', Profane: 'profane', Holy: 'holy',
} as const;

export function CardDeckListRow({ row, selected }: { row: CardRow; selected: boolean }) {
  const artPath = row.scenePosterPath || row.artPath || row.ownerArtwork;
  const image = artPath ? `/media/${artPath.split('/').map(encodeURIComponent).join('/')}` : null;
  const element = row.element && row.element in elementAssetNames ? row.element as keyof typeof elementAssetNames : null;
  const tier = row.ownerTier === 'SPEC' ? 'C3' : row.ownerTier;

  return <article className={styles.row} data-tier={tier ?? 'none'} data-selected={selected ? 'true' : undefined}>
    {image && <img className={styles.art} src={image} alt="" loading="lazy" aria-hidden="true" />}
    <span className={styles.cost} aria-label={`Cost ${row.cost || '0'}`}>{row.cost || '0'}</span>
    <div className={styles.identity}>
      <h3>{row.name || 'Untitled card'}</h3>
      <span>{row.type || 'Free Note'}{row.ownerName ? ` · ${row.ownerName}` : ''}</span>
    </div>
    <div className={styles.element}>
      {element && <img src={`/media/media_vault/official/final/element/${elementAssetNames[element]}/transparent.png`} alt={row.element} title={row.element} loading="lazy" />}
    </div>
  </article>;
}
