import styles from './CardEffectSwatch.module.css';

export function CardEffectSwatch({ effect, featured = false }: { effect: string; featured?: boolean }) {
  return <span
    className={styles.swatch}
    data-effect-swatch={effect}
    data-featured={featured || undefined}
    aria-hidden="true"
  >
    <i /><i /><i /><i />
  </span>;
}
