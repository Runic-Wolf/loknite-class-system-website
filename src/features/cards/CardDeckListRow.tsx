import type { CardRow } from './types';
import styles from './CardDeckListRow.module.css';
import { CardRarityCrystal } from './CardRarityCrystal';

const elementAssetNames = {
  Neutral: 'neutral', Fire: 'fire', Earth: 'earth', Water: 'water', Wind: 'wind',
  Nature: 'nature', Spiritual: 'spiritual', Arcane: 'arcane', Profane: 'profane', Holy: 'holy',
} as const;

export function CardDeckListRow({ row, selected, repeatedArtworkPaths }: { row: CardRow; selected: boolean; repeatedArtworkPaths: ReadonlySet<string> }) {
  const scenePath = row.scenePosterPath && !repeatedArtworkPaths.has(row.scenePosterPath) ? row.scenePosterPath : null;
  const cardArtPath = row.artPath && row.artPath !== row.ownerArtwork && !repeatedArtworkPaths.has(row.artPath) ? row.artPath : null;
  const familyArtPath = !scenePath && !cardArtPath ? row.ownerArtwork : null;
  const artPath = scenePath || cardArtPath || familyArtPath;
  const image = artPath ? `/media/${artPath.split('/').map(encodeURIComponent).join('/')}` : null;
  const familyCrest = row.ownerIcon;
  const element = row.element && row.element in elementAssetNames ? row.element as keyof typeof elementAssetNames : null;
  const tier = row.ownerTier === 'SPEC' ? 'C3' : row.ownerTier;
  const artKind = scenePath ? 'scene' : cardArtPath ? 'card' : familyArtPath ? 'family' : 'crest';

  return <article className={styles.row} data-tier={tier ?? 'none'} data-element={element ?? 'Neutral'} data-selected={selected ? 'true' : undefined}>
    <div className={styles.artwork} data-art-kind={artKind} aria-hidden="true">
      {!image && familyCrest && <span className={styles.artCrest}><img src={familyCrest} alt="" loading="lazy" decoding="async" /></span>}
      {image && <img className={styles.art} src={image} alt="" loading="lazy" decoding="async" onError={event => { event.currentTarget.style.display = 'none'; }} />}
      {!image && !familyCrest && <span className={styles.artFallbackMark}>✦</span>}
    </div>
    <span className={styles.cost} aria-label={`Cost ${row.cost || '0'}`}>{row.cost || '0'}</span>
    <div className={styles.identity}>
      <h3>{row.name || 'Untitled card'}</h3>
      <span className={styles.meta}>
        <span className={styles.type}>{row.type || 'Free Note'}</span>
        {row.ownerName && <><i aria-hidden="true" /> <span className={styles.owner}>{row.ownerName}</span></>}
      </span>
    </div>
    <p className={styles.rulesPreview} data-card-rules-preview>{row.ruleTextPreview || 'Rules text has not been written yet.'}</p>
    <div className={styles.symbols} aria-hidden="true">
      {tier && <span className={styles.rarityMark} data-tier={tier}>
        <CardRarityCrystal tier={tier} size="compact" />
        <small>{tier}</small>
      </span>}
      <span className={styles.familyCrest} data-empty={familyCrest ? undefined : 'true'}>
        {familyCrest && <img src={familyCrest} alt="" loading="lazy" />}
      </span>
      <span className={styles.symbolDivider} data-empty={!familyCrest || !element ? 'true' : undefined}>|</span>
      <span className={styles.element} data-empty={element ? undefined : 'true'}>
        {element && <img src={`/media/media_vault/official/final/element/${elementAssetNames[element]}/transparent.png`} alt="" title={row.element} loading="lazy" />}
      </span>
    </div>
  </article>;
}
