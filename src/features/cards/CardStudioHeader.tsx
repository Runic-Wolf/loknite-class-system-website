import { Link } from 'react-router';
import styles from './CardStudioHeader.module.css';

export function CardStudioHeader({ backHref }: { backHref: string }) {
  return <header className={styles.header}>
    <Link className={styles.backLink} to={backHref}>
      <span aria-hidden="true">←</span> Card gallery
    </Link>
    <div className={styles.titleBlock}>
      <span className={styles.kicker}><i aria-hidden="true" /> Card forge <span>/</span> New design</span>
      <h1 id="card-create-title" tabIndex={-1}>Forge a card</h1>
      <p>Shape its art, rules and finish beside a live card preview.</p>
    </div>
    <div className={styles.livePreview} aria-label="Live preview updates as you build">
      <span className={styles.liveDot} aria-hidden="true" />
      <span><strong>Live preview</strong><small>Every choice appears on the card</small></span>
    </div>
  </header>;
}
