import { cardDemoArtMaps } from '../../../shared/card-demo.js';
import { sceneMediaUrl } from './card-scene';
import styles from './CardArtMapShelf.module.css';

export function CardArtMapShelf() {
  return <section className={styles.artMapShelf} aria-label="Veyr artwork maps">
    <header><div><span className="eyebrow">ONE ART · SEVEN INPUTS</span><strong>Maps &amp; atmosphere</strong></div><small>Preview only · never saved with your draft</small></header>
    <div className={styles.artMapGrid}>
      {cardDemoArtMaps.map(map => <figure key={map.id} className={styles.artMapTile} data-kind={map.kind} title={map.detail}>
        <span><img src={sceneMediaUrl(map.path) ?? undefined} alt="" loading="lazy" decoding="async" /></span>
        <figcaption><strong>{map.label}</strong><small>{map.detail}</small></figcaption>
      </figure>)}
    </div>
    <p>Depth, actor relief and contour are maps. Mist, rays and motes are visual layers. The foil recipe stays separate from its artwork coverage.</p>
  </section>;
}
