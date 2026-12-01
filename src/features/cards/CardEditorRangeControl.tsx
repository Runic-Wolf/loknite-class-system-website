import styles from './cards.module.css';

type Props = {
  label: string;
  min: number;
  max: number;
  value: number;
  suffix?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
};

export function CardEditorRangeControl({ label, min, max, value, suffix = ' px', disabled = false, onChange }: Props) {
  return <label className={styles.visualControl}>
    <span>{label}</span><output>{value}{suffix}</output>
    <input type="range" min={min} max={max} step={1} value={value} aria-label={label} disabled={disabled}
      onChange={event => onChange(Number(event.currentTarget.value))} />
  </label>;
}
