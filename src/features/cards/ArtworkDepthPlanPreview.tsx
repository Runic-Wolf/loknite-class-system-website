import styles from './artwork-depth-plan-preview.module.css';

const demoArt = '/media/media_vault/official/card-demos/veyr-living-full-art/';

/** A card-shaped, real-art specimen showing what each depth plan contains. */
export function ArtworkDepthPlanPreview({ layers, selected = false }: { layers: number; selected?: boolean }) {
  if (layers === 1) {
    return <span className={`${styles.scene} ${styles.single}`} data-layers="1" data-planes="1" data-selected={selected}>
      <span className={styles.plane}><img src={`${demoArt}poster.webp`} alt="" /></span>
      <span className={styles.sceneEdge} />
    </span>;
  }

  return <span className={styles.scene} data-layers={layers} data-planes={Math.min(4, layers)} data-selected={selected}>
    <span className={`${styles.plane} ${styles.background}`}><img src={`${demoArt}land.webp`} alt="" /></span>
    {layers >= 4 && <span className={`${styles.plane} ${styles.atmosphere}`}><img src={`${demoArt}mist.webp`} alt="" /></span>}
    <span className={`${styles.plane} ${styles.subject}`}><img src={`${demoArt}actor.webp`} alt="" /></span>
    {layers >= 3 && <span className={`${styles.plane} ${styles.foreground}`}><img src={`${demoArt}breakout.webp`} alt="" /></span>}
    <span className={styles.sceneEdge} />
    {layers > 4 && <span className={styles.extraDepth} aria-hidden="true">
      {Array.from({ length: Math.min(6, layers - 4) }, (_, index) => <i key={index} />)}
    </span>}
  </span>;
}
