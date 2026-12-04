import { Link } from 'react-router';
import styles from './StudioMasthead.module.css';

export function StudioMasthead() {
  return <header className={styles.masthead} aria-labelledby="studio-masthead-title">
    <div className={styles.copy}>
      <p className={styles.kicker}><span aria-hidden="true">✦</span> LOK’NITE <i aria-hidden="true">/</i> CARD FORGE</p>
      <h1 id="studio-masthead-title">Forge your next <em>legend.</em></h1>
      <p className={styles.description}>Design a card, grow its class path, then bring its art to life with layered scenes.</p>
      <nav className={styles.actions} aria-label="Workshop shortcuts">
        <Link className={`button button-primary ${styles.createAction}`} to="/?view=cards&create=1">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.2 2.7h7.1l3 3v11.6H5.2V2.7Z" /><path d="M12.1 2.9v3.3h3.1M7.8 9.4h4.8M7.8 12h4.8M7.8 14.6h2.5" /></svg>
          <span>Create a card</span><b aria-hidden="true">→</b>
        </Link>
        <Link className={`button ${styles.galleryAction}`} to="/?view=cards">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="3" y="3" width="10.6" height="13.7" rx="1.6" /><path d="M6.4 6.1h3.8M6.4 8.8h3.8M13.4 5.2h3.2v11.5h-8" /></svg>
          <span>Card gallery</span>
        </Link>
        <Link className={styles.mapLink} to="/?view=classes">Class tree <span aria-hidden="true">↗</span></Link>
      </nav>
    </div>
    <div className={styles.mark} aria-hidden="true">
      <img src="/media/media_vault/official/card-demos/veyr-living-full-art/poster.webp" alt="" width="1000" height="1400" fetchPriority="high" decoding="async" />
      <span className={styles.markSheen} />
      <span className={styles.markCaption}><strong>Veyr</strong><small>FOUR-PLANE STUDY</small></span>
    </div>
  </header>;
}
