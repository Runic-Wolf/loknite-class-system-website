import lintel from './bushi-torii-lintel.svg';
import styles from './bushi-torii.module.css';

type ToriiSide = 'left' | 'right';

function ToriiPillar({ side }: { side: ToriiSide }) {
  return <div className={styles.post} data-side={side} aria-hidden="true">
    <span className={styles.postCap} />
    <span className={styles.postShaft}><span className={styles.postEngraving} /></span>
    <span className={styles.postFoot} />
  </div>;
}

function ToriiThreshold() {
  return <div className={styles.threshold} aria-hidden="true">
    <span data-side="left" />
    <span data-side="right" />
    <b />
  </div>;
}

export function BushiTorii() {
  return <div className={styles.torii} aria-hidden="true" data-bushi-torii>
    <div className={styles.panel} />
    <ToriiPillar side="left" />
    <ToriiPillar side="right" />
    <ToriiThreshold />
    <img className={styles.lintel} src={lintel} alt="" />
  </div>;
}
