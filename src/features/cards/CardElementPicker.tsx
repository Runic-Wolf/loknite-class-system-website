import { useId } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import type { FormValues } from './card-editor-form';
import { cardElements } from './card-editor-form';
import { cardElementAsset } from './card-element-assets';
import styles from './CardElementPicker.module.css';

const elements: Array<{ value: FormValues['element']; label: string }> = [
  { value: '', label: 'Unassigned' },
  ...cardElements.map(element => ({ value: element, label: element })),
];

type Props = {
  value: FormValues['element'];
  registration: UseFormRegisterReturn<'element'>;
  error?: string | undefined;
};

export function CardElementPicker({ value, registration, error }: Props) {
  const errorId = useId();
  const selectedLabel = elements.find(element => element.value === value)?.label ?? 'Unassigned';

  return <fieldset className={styles.fieldset} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}>
    <legend>Element</legend>
    <div className={styles.options}>
      {elements.map(element => <label className={styles.option} data-selected={value === element.value} key={element.value || 'unassigned'} title={element.label}>
        <input {...registration} type="radio" value={element.value} checked={value === element.value} aria-label={element.label} />
        {element.value
          ? <img className={styles.elementIcon} src={cardElementAsset(element.value)} alt="" width="28" height="28" />
          : <span className={styles.unassignedIcon} aria-hidden="true">—</span>}
        <span className={styles.elementName}>{element.label}</span>
      </label>)}
    </div>
    <div className={styles.fieldFoot}>
      <span>Selected: <strong>{selectedLabel}</strong></span>
      {error && <small id={errorId} role="alert">{error}</small>}
    </div>
  </fieldset>;
}
