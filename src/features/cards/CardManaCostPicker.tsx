import { useId } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { cardCosts, type FormValues } from './card-editor-form';
import styles from './CardManaCostPicker.module.css';

const costs: Array<{ value: FormValues['cost']; label: string }> = [
  { value: '', label: 'Unassigned cost' },
  ...cardCosts.map(value => ({ value, label: value === 'X' ? 'Variable mana cost' : `${value} mana` })),
];

type Props = {
  value: FormValues['cost'];
  registration: UseFormRegisterReturn<'cost'>;
  error?: string | undefined;
};

export function CardManaCostPicker({ value, registration, error }: Props) {
  const errorId = useId();
  const selectedLabel = costs.find(cost => cost.value === value)?.label ?? 'No cost';

  return <fieldset className={styles.fieldset} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}>
    <legend>Mana cost</legend>
    <div className={styles.options}>
      {costs.map(cost => <label className={styles.option} data-selected={value === cost.value} key={cost.value || 'none'} title={cost.label}>
        <input {...registration} type="radio" value={cost.value} checked={value === cost.value} aria-label={cost.label} />
        <span className={styles.orb} data-empty={!cost.value || undefined}>{cost.value || '—'}</span>
      </label>)}
    </div>
    <div className={styles.fieldFoot}>
      <span>{selectedLabel}</span>
      {error && <small id={errorId} role="alert">{error}</small>}
    </div>
  </fieldset>;
}
