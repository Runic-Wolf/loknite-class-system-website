import styles from './CardEffectSwatch.module.css';

const demoArt = '/media/media_vault/official/card-demos/veyr-living-full-art/';

type CardEffectSwatchProps = {
  effect: string;
  featured?: boolean;
  tone?: string | undefined;
  recipe?: string;
};

/**
 * A shared miniature card specimen makes the catalog compare finishes on the
 * same planes: world, cutout, material pass and frame. All layers are decorative.
 */
export function CardEffectSwatch({ effect, featured = false, tone, recipe }: CardEffectSwatchProps) {
  return <span
    className={styles.swatch}
    data-effect-swatch={effect}
    data-featured={featured || undefined}
    data-tone={tone ?? (effect === 'metallic' ? 'tier' : undefined)}
    data-recipe={recipe}
    aria-hidden="true"
  >
    <span className={styles.swatchScene}>
      <img src={`${demoArt}poster.webp`} alt="" loading="lazy" decoding="async" />
    </span>
    <i className={styles.swatchShadow} />
    <i className={styles.swatchFigure} />
    <i className={styles.swatchFinish} />
    <i className={styles.swatchMotes} />
    <i className={styles.swatchGlints} />
    <i className={styles.swatchFrame} />
  </span>;
}
