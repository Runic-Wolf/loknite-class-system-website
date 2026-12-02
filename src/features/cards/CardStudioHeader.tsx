import { Link } from 'react-router';
import styles from './CardStudioHeader.module.css';

export function CardStudioHeader({ backHref }: { backHref: string }) {
  return <header className={styles.header}>
    <Link className={styles.backLink} to={backHref}>
      <span aria-hidden="true">←</span> Card gallery
    </Link>
    <div className={styles.titleBlock}>
      <span className={styles.kicker}><i aria-hidden="true" /> Card studio <span>/</span> New draft</span>
      <h1 id="card-create-title" tabIndex={-1}>Create a card</h1>
      <p>Start with the art direction, then shape the card around it.</p>
    </div>
    <div className={styles.livePreview} aria-label="Live preview updates as you build">
      <span className={styles.liveDot} aria-hidden="true" />
      <span><strong>Live preview</strong><small>Updates as you build</small></span>
    </div>
  </header>;
}
