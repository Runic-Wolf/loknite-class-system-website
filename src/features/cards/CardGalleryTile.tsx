import type { CardRow } from './types';
import { CardSnapshot } from './CardSnapshot';
import styles from './CardGalleryTile.module.css';

export function CardGalleryTile({ row, selected }: { row: CardRow; selected: boolean }) {
  const tier = row.ownerTier === 'SPEC' ? 'C3' : row.ownerTier ?? 'none';
  const status = row.status === 'CONFIRMADO' ? 'Confirmed' : 'Draft';
  const meta = [row.category, row.type || 'Free Note', row.ownerName].filter(Boolean).join(' · ');

  return <article className={styles.tile} data-tier={tier} data-selected={selected ? 'true' : undefined}>
    <div className={styles.artwork}>
      <CardSnapshot row={row} />
    </div>
    <footer className={styles.caption}>
      <div className={styles.titleRow}>
        <h3>{row.name || 'Untitled card'}</h3>
        <span className={styles.status} data-status={status.toLowerCase()}>{status}</span>
      </div>
      <p className={styles.meta}>{meta}</p>
    </footer>
  </article>;
}
