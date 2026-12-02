import { Link } from 'react-router';
import styles from './CardStudioHeader.module.css';

export function CardStudioHeader({ backHref }: { backHref: string }) {
  return <header className={styles.header}>
    <Link className={styles.backLink} to={backHref}>
      <span aria-hidden="true">←</span> Card gallery
    </Link>
    <div className={styles.forgeMark} aria-hidden="true">
      <svg viewBox="0 0 96 96" fill="none">
        <circle className={styles.sealOuter} cx="48" cy="48" r="43" />
        <circle className={styles.sealInner} cx="48" cy="48" r="35" />
        <path className={styles.sealOrbit} d="M13 48h14m42 0h14M48 13v14m0 42v14" />
        <path className={styles.sealCard} d="M34 22h22l13 13v39H34z" />
        <path className={styles.sealFold} d="M56 22v13h13" />
        <path className={styles.sealGem} d="m48 37 11 11-11 11-11-11z" />
        <path className={styles.sealEtch} d="M42 63h12M42 68h12" />
        <path className={styles.sealPin} d="m48 5 2.5 4.5L48 12l-2.5-2.5zM91 48l-4.5 2.5L84 48l2.5-2.5zM48 91l-2.5-4.5L48 84l2.5 2.5zM5 48l4.5-2.5L12 48l-2.5 2.5z" />
      </svg>
    </div>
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
