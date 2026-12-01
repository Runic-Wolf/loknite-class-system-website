import { CardEditorRangeControl } from './CardEditorRangeControl';
import { CardRuntimeSupportBadge } from './CardRuntimeSupportBadge';
import cardStyles from './cards.module.css';
import styles from './CardFrameFinishControl.module.css';

export function CardMageArcaneFlairControl({ enabled, speed, onToggle, onSpeedChange }: {
  enabled: boolean;
  speed: number;
  onToggle: (enabled: boolean) => void;
  onSpeedChange: (speed: number) => void;
}) {
  return <div className={styles.frameFoilControl}>
    <label className={cardStyles.flairOption}>
      <input type="checkbox" checked={enabled} onChange={event => onToggle(event.currentTarget.checked)} />
      <span className={cardStyles.flairGlyph} aria-hidden="true">✧</span>
      <span><strong>Arcane circles</strong><small>Orbits the art and mana. Mage Full Art only.</small>
        <CardRuntimeSupportBadge support="pending" />
      </span>
    </label>
    {enabled && <CardEditorRangeControl label="Orbit speed" min={1} max={100} suffix="%" value={speed} onChange={onSpeedChange} />}
  </div>;
}
