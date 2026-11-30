import lintel from './bushi-torii-lintel.svg';
import styles from './bushi-torii.module.css';

export function BushiTorii() {
  return <div className={styles.torii} aria-hidden="true" data-bushi-torii>
    <div className={styles.panel} />
    <div className={styles.post} />
    <div className={styles.post} />
    <img className={styles.lintel} src={lintel} alt="" />
  </div>;
}
