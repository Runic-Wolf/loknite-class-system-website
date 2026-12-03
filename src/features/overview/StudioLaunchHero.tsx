import { Link } from 'react-router';
import styles from './StudioLaunchHero.module.css';

type StudioLaunchHeroProps = {
  scope: 'saved' | 'published';
};

const demoBase = '/media/media_vault/official/card-demos/veyr-living-full-art/';
const scenePlanes = [
  { file: 'land.webp', plane: 'land' },
  { file: 'mist.webp', plane: 'mist' },
  { file: 'actor.webp', plane: 'actor' },
  { file: 'motes.webp', plane: 'motes' },
  { file: 'breakout.webp', plane: 'breakout' },
] as const;

export function StudioLaunchHero({ scope }: StudioLaunchHeroProps) {
  const isSavedScope = scope === 'saved';

  return <article className={styles.hero} aria-labelledby="studio-launch-title">
    <div className={styles.copy}>
      <p className={styles.kicker}><span aria-hidden="true" /> LIVING FULL ART <span className={styles.kickerDivider}>/</span> STUDIO PREVIEW</p>
      <h3 id="studio-launch-title">Make the art<br /><em>feel alive.</em></h3>
      <p className={styles.description}>Build from a single illustration or four aligned planes. Place the scene, shape its masks, then add depth and Spirit Motes that belong to the artwork.</p>

      <ul className={styles.specs} aria-label="Full Art scene specifications">
        <li><span>01</span> 5:7 canvas</li>
        <li><span>02</span> 1000 × 1400</li>
        <li><span>03</span> Anchored planes</li>
      </ul>

      <div className={styles.actions}>
        <Link className="button button-primary" to={isSavedScope ? '/?view=cards&create=1' : '/?view=cards'}>
          {isSavedScope ? 'Create your first card' : 'Browse saved cards'} <span aria-hidden="true">→</span>
        </Link>
        <span className={styles.actionNote}>{isSavedScope ? 'Your first Full Art draft starts here.' : 'Saved drafts can be published from the editor.'}</span>
      </div>
    </div>

    <figure className={styles.preview}>
      <div className={styles.previewHalo} aria-hidden="true" />
      <div className={styles.cardStage}>
        <div className={styles.scene} aria-hidden="true">
          {scenePlanes.map(layer => <img
            key={layer.file}
            className={styles[layer.plane]}
            src={demoBase + layer.file}
            alt=""
            width="1000"
            height="1400"
            decoding="async"
            fetchPriority={layer.plane === 'land' ? 'high' : 'auto'}
          />)}
          <div className={styles.sceneVignette} />
          <div className={styles.sceneLabel}><span>FOUR-PLANE STUDY</span><strong>Veyr <i>·</i> sample art</strong></div>
        </div>
        <span className={styles.cornerTop} aria-hidden="true">✦</span>
        <span className={styles.cornerBottom} aria-hidden="true">✦</span>
      </div>
      <figcaption><span className={styles.captionDot} /> Demo scene <span aria-hidden="true">·</span> not saved to your collection</figcaption>
      <span className={styles.orbitMark} aria-hidden="true">✧</span>
    </figure>
  </article>;
}
