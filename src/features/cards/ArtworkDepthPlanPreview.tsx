import styles from './artwork-depth-plan-preview.module.css';

const demoArt = '/media/media_vault/official/card-demos/veyr-living-full-art/';

/** A card-shaped, real-art specimen showing what each depth plan contains. */
export function ArtworkDepthPlanPreview({ layers }: { layers: number }) {
  if (layers === 1) {
    return <span className={`${styles.scene} ${styles.single}`} data-layers="1" data-planes="1">
      <img className={styles.plane} src={`${demoArt}poster.webp`} alt="" />
      <span className={styles.sceneEdge} />
    </span>;
  }

  return <span className={styles.scene} data-layers={layers} data-planes={Math.min(4, layers)}>
    <img className={`${styles.plane} ${styles.background}`} src={`${demoArt}land.webp`} alt="" />
    {layers >= 4 && <img className={`${styles.plane} ${styles.atmosphere}`} src={`${demoArt}mist.webp`} alt="" />}
    <img className={`${styles.plane} ${styles.subject}`} src={`${demoArt}actor.webp`} alt="" />
    {layers >= 3 && <img className={`${styles.plane} ${styles.foreground}`} src={`${demoArt}breakout.webp`} alt="" />}
    <span className={styles.sceneEdge} />
    {layers > 4 && <span className={styles.extraDepth} aria-hidden="true">
      {Array.from({ length: Math.min(6, layers - 4) }, (_, index) => <i key={index} />)}
    </span>}
  </span>;
}
