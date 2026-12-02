import { useId } from 'react';
import { artBriefLimits } from '../../../shared/card-art-brief.js';
import styles from './foreground-direction.module.css';

type Props = {
  fieldKey?: string;
  value: string;
  hasForegroundPlane: boolean;
  breakoutEnabled: boolean;
  breakoutIntent: 'cross' | 'inside' | 'conflict' | null;
  onAddForegroundPlane: () => void;
  onDescriptionChange: (value: string) => void;
  onBreakoutChange: (enabled: boolean) => void;
};

export function ForegroundDirectionField({
  fieldKey = 'foreground', value, hasForegroundPlane, breakoutEnabled, breakoutIntent, onAddForegroundPlane, onDescriptionChange, onBreakoutChange,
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
  const breakoutConflict = breakoutIntent === 'conflict'
    || hasForegroundPlane && (breakoutIntent === 'cross' && !breakoutEnabled || breakoutIntent === 'inside' && breakoutEnabled);
  const conflictMessage = breakoutIntent === 'conflict'
    ? 'This direction both asks for a frame crossing and says to stay inside. Clarify the text before generating the art.'
    : breakoutIntent === 'inside'
      ? 'Your text says to keep the element inside the frame, but breakout is on. Turn it off below or revise the direction.'
      : 'Your text asks the element to cross the frame, but breakout is off. Turn it on below or revise the direction.';

  return <section className={styles.foregroundDirection} aria-label="Foreground direction">
    <label className={styles.field} htmlFor={inputId}>
      <span>{label}</span>
      <input id={inputId} data-art-brief-field={fieldKey} aria-describedby={helperId} maxLength={artBriefLimits.gesture} value={value}
        onChange={event => onDescriptionChange(event.currentTarget.value)} placeholder={placeholder} />
      <small id={helperId}>{hint}</small>
    </label>
    {breakoutIntent === 'cross' && !hasForegroundPlane && <div className={styles.breakoutNotice} role="status" aria-live="polite">
      <strong>Your direction asks for a card-frame crossing.</strong>
      <small>The selected depth plan has no foreground slot, so the copied prompt will ask before creating a breakout.</small>
      <button type="button" onClick={onAddForegroundPlane}>Add a foreground plane</button>
    </div>}
    {breakoutConflict && <p className={styles.breakoutConflict} role="status" aria-live="polite">
      {conflictMessage}
    </p>}
    {hasForegroundPlane && <label className={styles.breakoutControl} data-enabled={breakoutEnabled} data-conflict={breakoutConflict}>
      <input className={styles.breakoutInput} type="checkbox" checked={breakoutEnabled}
        onChange={event => onBreakoutChange(event.currentTarget.checked)} />
      <span className={styles.breakoutCopy}>
        <strong>Cross the card border</strong>
        <small>{breakoutConflict
          ? 'Align this setting with the foreground direction above.'
          : breakoutIntent === 'cross' && breakoutEnabled
            ? 'Matches your written direction. This cutout follows the focus plane by default.'
            : breakoutIntent === 'inside' && !breakoutEnabled
              ? 'Matches your written direction. Keep the described element inside this plane.'
              : 'Use the foreground as a cutout above the frame, anchored to the focus plane by default.'}</small>
      </span>
    </label>}
  </section>;
}
