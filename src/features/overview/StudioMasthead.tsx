import { Link } from 'react-router';
import styles from './StudioMasthead.module.css';

export function StudioMasthead() {
  return <header className={styles.masthead} aria-labelledby="studio-masthead-title">
    <div className={styles.copy}>
      <p className={styles.kicker}><span aria-hidden="true">✦</span> LOK’NITE <i aria-hidden="true">/</i> CARD FORGE</p>
      <h1 id="studio-masthead-title">Forge your next <em>legend.</em></h1>
      <p className={styles.description}>Create cards, explore class paths, and shape living Full Art from one workshop.</p>
      <Link className={styles.mapLink} to="/?view=classes">Explore the class tree <span aria-hidden="true">↗</span></Link>
    </div>
    <div className={styles.mark} aria-hidden="true">
      <span className={styles.orbit} />
      <span className={styles.orbitInner} />
      <span className={styles.star}>✦</span>
      <img src="/branding/runic-wolf-emblema-branco.svg" alt="" width="64" height="64" />
      <span className={styles.markLabel}>THE WORKSHOP</span>
    </div>
  </header>;
}
