import { useId } from 'react';
import { artBriefLimits } from '../../../shared/card-art-brief.js';
import styles from './foreground-direction.module.css';

type Props = {
  value: string;
  hasForegroundPlane: boolean;
  breakoutEnabled: boolean;
  onDescriptionChange: (value: string) => void;
  onBreakoutChange: (enabled: boolean) => void;
};

export function ForegroundDirectionField({
  value, hasForegroundPlane, breakoutEnabled, onDescriptionChange, onBreakoutChange,
}: Props) {
  const inputId = useId();
  const helperId = useId();

  const label = !hasForegroundPlane
    ? 'What would you place on a foreground plane?'
    : breakoutEnabled ? 'What should cross the card border?' : 'What belongs on the foreground plane?';
  const hint = !hasForegroundPlane
    ? 'The selected depth plan has no foreground image. Choose 3 or 4 layers to add one.'
    : breakoutEnabled
      ? 'This transparent cutout sits above the frame and follows the focus plane’s position and zoom. It stays behind the rules panel unless you enable that overlap in Artwork.'
      : 'Describe the cutout, or leave this layer empty. Turn on border crossing below when an element should pass over the frame.';
  const placeholder = !hasForegroundPlane
    ? 'Ex.: a katana tip in front of the character'
    : breakoutEnabled
      ? 'Ex.: the katana tip crosses the lower-left border; its hand stays aligned with the subject'
      : 'Ex.: a loose petal drifting in front of the character';

  return <section className={styles.foregroundDirection} aria-label="Foreground direction">
    <label className={styles.field} htmlFor={inputId}>
      <span>{label}</span>
      <input id={inputId} aria-describedby={helperId} maxLength={artBriefLimits.gesture} value={value}
        onChange={event => onDescriptionChange(event.currentTarget.value)} placeholder={placeholder} />
      <small id={helperId}>{hint}</small>
    </label>
    {hasForegroundPlane && <label className={styles.breakoutControl} data-enabled={breakoutEnabled}>
      <input className={styles.breakoutInput} type="checkbox" checked={breakoutEnabled}
        onChange={event => onBreakoutChange(event.currentTarget.checked)} />
      <span className={styles.breakoutCopy}>
        <strong>Cross the card border</strong>
        <small>Use the foreground as a cutout above the frame, anchored to the focus plane by default.</small>
      </span>
    </label>}
  </section>;
}
