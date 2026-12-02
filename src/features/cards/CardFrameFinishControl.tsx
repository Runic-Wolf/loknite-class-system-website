import { cardFrameEffect } from '../../../shared/card-effects.js';
import { CardEditorRangeControl } from './CardEditorRangeControl';
import { CardRuntimeSupportBadge } from './CardRuntimeSupportBadge';
import cardStyles from './cards.module.css';
import catalogStyles from './CardEffectsCatalog.module.css';
import styles from './CardFrameFinishControl.module.css';

export function CardFrameFinishControl({ value, onChange }: {
  value: number;
  onChange: (value: number) => void;
}) {
  return <div className={styles.frameFoilControl}>
    <div className={styles.frameFoilCopy}>
      <span className={catalogStyles.effectSwatch} data-effect-swatch="frame" aria-hidden="true"><i /><i /><i /></span>
      <span><strong>Frame-only foil</strong><small>Uses the selected frame geometry as its mask.</small>
        <CardRuntimeSupportBadge support={cardFrameEffect.availability?.unity} />
      </span>
    </div>
    <CardEditorRangeControl label="Frame reflection" min={0} max={100} suffix="%" value={value} onChange={onChange} />
    <details className={cardStyles.engineNotes}><summary>Availability in game</summary>
      <p>{cardFrameEffect.runtime.collection}</p>
      <p>{cardFrameEffect.runtime.unity}</p>
    </details>
  </div>;
}
