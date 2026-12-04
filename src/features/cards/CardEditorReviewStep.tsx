import type { CardRow } from './types';
import type { CardClassIdentity } from './card-editor-workflow-model';
import { CardClassIdentityPlate } from './CardClassIdentityPlate';
import styles from './CardEditorReviewStep.module.css';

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
  hasClassIdentity: boolean;
  classIdentity: Omit<CardClassIdentity, 'state'> & { state: CardClassIdentity['state'] | 'preview' };
  artworkChecklist: ReviewArtwork[];
  linkedArtworkCount: number;
  materialPassCount: number;
  particlePlaneCount: number;
  arcaneCirclesActive: boolean;
  onEditStep: (step: ReviewStep, focus?: 'name' | 'class') => void;
};

export function CardEditorReviewStep({ card, hasCardTitle, visualOnly, hasClassIdentity, classIdentity, artworkChecklist,
  linkedArtworkCount, materialPassCount, particlePlaneCount, arcaneCirclesActive, onEditStep }: Props) {
  const artworkPathTotal = artworkChecklist.length;
  const artworkProgressMax = Math.max(artworkPathTotal, 1);
  const artworkProgress = Math.min(linkedArtworkCount, artworkProgressMax);
  const reviewReady = hasCardTitle && (visualOnly || hasClassIdentity);
  const categoryLabel: Record<ReviewCard['category'], string> = {
    class: 'Class card', enemy: 'Enemy card', neutral: 'Neutral card',
    equipment: 'Equipment', species: 'Species', status: 'Status',
  };

  return <section className={styles.cardReview} aria-labelledby="card-review-heading">
    <header className={styles.cardReviewHead}>
      <span className={styles.reviewSeal} data-state={visualOnly ? 'preview' : reviewReady ? 'ready' : 'required'} aria-hidden="true">
        {visualOnly ? '◈' : reviewReady ? '✓' : '!'}
      </span>
      <div className={styles.reviewHeadingCopy}>
        <span className="eyebrow">FINAL CHECK · DRAFT</span>
        <h4 id="card-review-heading">{visualOnly ? 'Visual preview' : reviewReady ? 'Ready for the collection' : !hasCardTitle ? 'Name this card' : 'Choose a class direction'}</h4>
        <p>{visualOnly ? 'Explore the live card preview. This view does not create a card.' : 'Save a draft whenever you need. Artwork layers and finishes can stay open.'}</p>
      </div>
      <span className={styles.reviewSaveState} data-state={visualOnly ? 'preview' : reviewReady ? 'ready' : 'required'} role="status">
        {visualOnly ? 'Preview only' : reviewReady ? 'Ready to save' : !hasCardTitle ? 'Name required' : 'Class direction needed'}
      </span>
    </header>
    {!visualOnly && (!hasCardTitle || !hasClassIdentity) && <div className={styles.reviewNotices} aria-label="Card identity checklist">
      {!hasCardTitle && <article className={styles.reviewNotice}>
        <span className={styles.noticeMark} aria-hidden="true">01</span>
        <div><strong>Add a card name</strong><p>A clear title is needed before this draft enters the collection.</p></div>
        <button type="button" onClick={() => onEditStep('card', 'name')}>Add name</button>
      </article>}
      {!hasClassIdentity && <article className={styles.reviewNotice}>
        <span className={styles.noticeMark} aria-hidden="true">02</span>
        <div><strong>Set its class identity</strong><p>Choose a class tier or mark the card independent. This defines its frame direction.</p></div>
        <button type="button" onClick={() => onEditStep('card', 'class')}>Choose class</button>
      </article>}
    </div>}
    <div className={styles.reviewGrid}>
      <article className={`${styles.reviewTile} ${styles.reviewIdentity}`}>
        <div className={styles.reviewTileHead}><span><i>01</i> CARD DETAILS</span>{!visualOnly && <button type="button" aria-label="Edit card details" onClick={() => onEditStep('card', 'name')}>Edit</button>}</div>
        <strong className={styles.reviewCardName}>{card.name?.trim() || 'Untitled draft'}</strong>
        <p className={styles.reviewMeta}>{[card.type || 'Type unassigned', card.element || 'Element unassigned', card.cost ? `${card.cost} mana` : 'Cost unassigned'].join(' · ')}</p>
        <span className={styles.reviewTextState} data-added={card.rulesTextAdded}>
          <i aria-hidden="true" />{card.rulesTextAdded ? 'Rules text added' : 'No rules text yet'}
        </span>
      </article>
      <article className={styles.reviewTile}>
        <div className={styles.reviewTileHead}><span><i>02</i> CLASS &amp; FRAME</span>{!visualOnly && <button type="button" aria-label="Edit class identity" onClick={() => onEditStep('card')}>Edit</button>}</div>
        <CardClassIdentityPlate {...classIdentity} />
        <p className={styles.reviewMeta}>{card.visualProfile === 'full-art-v1' ? 'Full art layout' : 'Classic frame layout'} · {categoryLabel[card.category]}</p>
      </article>
      <article className={`${styles.reviewTile} ${styles.reviewArtwork}`}>
        <div className={styles.reviewTileHead}><span><i>03</i> ARTWORK PLANES</span><button type="button" aria-label="Edit artwork planes" onClick={() => onEditStep('artwork')}>Edit</button></div>
        <strong>{linkedArtworkCount} <small>of {artworkPathTotal} artwork layers linked</small></strong>
        <div className={styles.artworkProgress} role="progressbar" aria-label="Artwork layers linked" aria-valuemin={0} aria-valuemax={artworkProgressMax} aria-valuenow={artworkProgress}>
          <span style={{ width: `${(artworkProgress / artworkProgressMax) * 100}%` }} />
        </div>
        <ul className={styles.reviewArtworkList}>{artworkChecklist.map(entry => <li key={entry.id} data-linked={entry.linked}>
          <span><i aria-hidden="true">{entry.linked ? '✓' : '·'}</i>{entry.label}</span><small>{entry.linked ? 'Ready' : 'Open'}</small>
        </li>)}</ul>
      </article>
      <article className={styles.reviewTile}>
        <div className={styles.reviewTileHead}><span><i>04</i> FINISH &amp; MOTION</span><button type="button" aria-label="Edit finish effects" onClick={() => onEditStep('finish')}>Edit</button></div>
        <strong>{materialPassCount ? `${materialPassCount} material ${materialPassCount === 1 ? 'pass' : 'passes'} applied` : 'No material passes applied'}</strong>
        <p className={styles.reviewMeta}>{particlePlaneCount ? `${particlePlaneCount} plane${particlePlaneCount === 1 ? '' : 's'} with particles` : 'No particle planes active'}</p>
        <div className={styles.reviewFinishFooter}>
          <span className={styles.optionalTag}>OPTIONAL</span>
          {arcaneCirclesActive && <span className={styles.arcaneTag}><i aria-hidden="true" /> Arcane circles</span>}
        </div>
      </article>
    </div>
    <p className={styles.reviewFootnote}>Artwork counts show linked layers. Source-file checks stay in the Artwork step.</p>
  </section>;
}
