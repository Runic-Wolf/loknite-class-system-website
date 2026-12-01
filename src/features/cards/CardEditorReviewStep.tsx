import type { CardRow } from './types';
import styles from './cards.module.css';

type ReviewCard = {
  name?: string | undefined;
  category: CardRow['category'];
  type?: string | undefined;
  element?: string | undefined;
  cost?: string | undefined;
  visualProfile?: string | undefined;
  rulesTextAdded: boolean;
};

type ReviewArtwork = { id: string; label: string; linked: boolean };
type ReviewStep = 'brief' | 'card' | 'artwork' | 'finish';

type Props = {
  card: ReviewCard;
  hasCardTitle: boolean;
  visualOnly: boolean;
  classSummary: string;
  artworkChecklist: ReviewArtwork[];
  linkedArtworkCount: number;
  materialPassCount: number;
  particlePlaneCount: number;
  arcaneCirclesActive: boolean;
  onEditStep: (step: ReviewStep, focusName?: boolean) => void;
};

export function CardEditorReviewStep({ card, hasCardTitle, visualOnly, classSummary, artworkChecklist,
  linkedArtworkCount, materialPassCount, particlePlaneCount, arcaneCirclesActive, onEditStep }: Props) {
  return <section className={styles.cardReview} aria-labelledby="card-review-heading">
    <header className={styles.cardReviewHead}>
      <div><span className="eyebrow">FINAL CHECK</span><h4 id="card-review-heading">Review your card</h4>
        <p>A saved card stays a draft. You can come back to finish artwork and optional effects later.</p></div>
      <span className={styles.reviewSaveState} data-state={hasCardTitle ? 'ready' : 'required'}>
        {hasCardTitle ? 'Draft can be saved' : 'Name needed to save'}
      </span>
    </header>
    {!hasCardTitle && <p className={styles.reviewNotice} role="status">Add a card name in Card details before saving. Artwork and finishes can stay incomplete.</p>}
    <div className={styles.reviewGrid}>
      <article className={styles.reviewTile}>
        <div className={styles.reviewTileHead}><span>01 · CARD</span>{!visualOnly && <button type="button" aria-label="Edit card details" onClick={() => onEditStep('card', true)}>Edit</button>}</div>
        <strong>{card.name?.trim() || 'Untitled draft'}</strong>
        <p>{[card.type || 'Type unassigned', card.element || 'Element unassigned', card.cost ? `${card.cost} mana` : 'Cost unassigned'].join(' · ')}</p>
        <small>{card.rulesTextAdded ? 'Rules text added' : 'Rules text not added'}</small>
      </article>
      <article className={styles.reviewTile}>
        <div className={styles.reviewTileHead}><span>02 · CLASS &amp; FRAME</span>{!visualOnly && <button type="button" aria-label="Edit art direction" onClick={() => onEditStep('brief')}>Edit</button>}</div>
        <strong>{classSummary}</strong>
        <p>{card.visualProfile === 'full-art-v1' ? 'Full art layout' : 'Classic frame layout'} · {card.category === 'class' ? 'Class card' : 'Independent card'}</p>
      </article>
      <article className={styles.reviewTile}>
        <div className={styles.reviewTileHead}><span>03 · ARTWORK</span><button type="button" aria-label="Edit artwork planes" onClick={() => onEditStep('artwork')}>Edit</button></div>
        <strong>{linkedArtworkCount} of {artworkChecklist.length} paths assigned</strong>
        <ul className={styles.reviewArtworkList}>{artworkChecklist.map(entry => <li key={entry.id} data-linked={entry.linked}>
          <span>{entry.label}</span><small>{entry.linked ? 'Path assigned' : 'No path yet'}</small>
        </li>)}</ul>
        <small>This is a path assignment summary; detailed file checks stay in Artwork.</small>
      </article>
      <article className={styles.reviewTile}>
        <div className={styles.reviewTileHead}><span>04 · FINISH</span><button type="button" aria-label="Edit finish effects" onClick={() => onEditStep('finish')}>Edit</button></div>
        <strong>{materialPassCount ? `${materialPassCount} material ${materialPassCount === 1 ? 'pass' : 'passes'} applied` : 'No material passes applied'}</strong>
        <p>{particlePlaneCount ? `${particlePlaneCount} plane${particlePlaneCount === 1 ? '' : 's'} with particles` : 'No particle planes active'} · optional</p>
        {arcaneCirclesActive && <small>Arcane circles active</small>}
        <small>Finish effects stay attached to their selected target.</small>
      </article>
    </div>
  </section>;
}
