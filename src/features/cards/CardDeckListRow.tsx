import type { CardRow } from './types';
import styles from './CardDeckListRow.module.css';

const elementAssetNames = {
  Neutral: 'neutral', Fire: 'fire', Earth: 'earth', Water: 'water', Wind: 'wind',
  Nature: 'nature', Spiritual: 'spiritual', Arcane: 'arcane', Profane: 'profane', Holy: 'holy',
} as const;

export function CardDeckListRow({ row, selected, hideRepeatedArtwork = false }: { row: CardRow; selected: boolean; hideRepeatedArtwork?: boolean }) {
  const cardArtPath = !hideRepeatedArtwork && row.artPath && row.artPath !== row.ownerArtwork ? row.artPath : null;
  const artPath = !hideRepeatedArtwork ? row.scenePosterPath || cardArtPath : null;
  const image = artPath ? `/media/${artPath.split('/').map(encodeURIComponent).join('/')}` : null;
  const familyCrest = !image ? row.ownerIcon : null;
  const element = row.element && row.element in elementAssetNames ? row.element as keyof typeof elementAssetNames : null;
  const tier = row.ownerTier === 'SPEC' ? 'C3' : row.ownerTier;
  const artKind = row.scenePosterPath ? 'scene' : cardArtPath ? 'card' : 'empty';

  return <article className={styles.row} data-tier={tier ?? 'none'} data-artwork={image ? 'true' : 'false'} data-selected={selected ? 'true' : undefined}>
    {image && <img className={styles.art} data-art-kind={artKind} src={image} alt="" loading="lazy" aria-hidden="true" />}
    <span className={styles.cost} aria-label={`Cost ${row.cost || '0'}`}>{row.cost || '0'}</span>
    <div className={styles.identity}>
      <h3>{row.name || 'Untitled card'}</h3>
      <span className={styles.meta}>
        <span className={styles.type}>{row.type || 'Free Note'}</span>
        {row.ownerName && <><i aria-hidden="true" /> <span className={styles.owner}>{row.ownerName}</span></>}
      </span>
    </div>
    <p className={styles.rulesPreview}>{row.ruleTextPreview || 'Rules text has not been written yet.'}</p>
    <span className={styles.familyCrest} data-empty={familyCrest ? undefined : 'true'} aria-hidden="true">
      {familyCrest && <img src={familyCrest} alt="" loading="lazy" />}
    </span>
    <div className={styles.element} data-empty={element ? undefined : 'true'}>
      {element && <img src={`/media/media_vault/official/final/element/${elementAssetNames[element]}/transparent.png`} alt={row.element} title={row.element} loading="lazy" />}
    </div>
  </article>;
}
