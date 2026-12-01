import type { CardFilters } from './filters';
import { cardTypeOptions, categoryOptions, costOptions, elementOptions } from './filters';
import type { CardElement } from './types';
import styles from './cards.module.css';

const galleryTypeOptions = cardTypeOptions.filter(([type]) => type !== 'Class Mechanic');

type CardFilterBarProps = {
  values: CardFilters;
  active: boolean;
  busy: boolean;
  onChange: (values: CardFilters, immediate?: boolean) => void;
  onClear: () => void;
};

const elementAssetNames: Record<CardElement, string> = {
  '': 'neutral',
  Neutral: 'neutral', Fire: 'fire', Earth: 'earth', Water: 'water', Wind: 'wind',
  Nature: 'nature', Spiritual: 'spiritual', Arcane: 'arcane', Profane: 'profane', Holy: 'holy',
};

function elementAsset(element: CardElement) {
  return `/media/media_vault/official/final/element/${elementAssetNames[element]}/transparent.png`;
}

export function CardFilterBar({ values, active, busy, onChange, onClear }: CardFilterBarProps) {
  return <section className={styles.floatingFilterDock} role="search" aria-label="Filter card collection">
    <div className={styles.hudPrimaryFilters}>
      <div className={styles.hudFilterGroup} role="group" aria-label="Filter by mana cost">
        <div className={styles.hudCostChoices}>{costOptions.map(cost => <button
        className={styles.hudCostChoice}
        data-selected={String(values.costs.includes(cost))}
        type="button"
        key={cost}
        aria-label={`Cost ${cost}`}
        aria-pressed={values.costs.includes(cost)}
        onClick={() => onChange({ ...values, costs: values.costs.includes(cost) ? values.costs.filter(item => item !== cost) : [...values.costs, cost] })}
        >{cost}</button>)}</div>
      </div>

      <span className={styles.hudDivider} aria-hidden="true">|</span>

      <div className={styles.hudFilterGroup} role="group" aria-label="Filter by element">
        <div className={styles.hudElementChoices}>{elementOptions.map(element => <button
        className={styles.hudElementChoice}
        data-selected={String(values.elements.includes(element))}
        type="button"
        key={element}
        aria-label={element}
        aria-pressed={values.elements.includes(element)}
        title={element}
        onClick={() => onChange({ ...values, elements: values.elements.includes(element) ? values.elements.filter(item => item !== element) : [...values.elements, element] })}
        ><img src={elementAsset(element)} alt="" width="26" height="26" loading="lazy" /></button>)}</div>
      </div>
    </div>

    <div className={styles.hudUtilityFilters}>
      <SingleFilter label="Category" value={values.category} options={categoryOptions} onChange={category => onChange({ ...values, category })} />
      <MultiFilter label="Type" values={values.types} options={galleryTypeOptions} onChange={types => onChange({ ...values, types })} />
    </div>

    <div className={styles.hudSearchRow}>
      <label className={styles.hudSearch}>
        <span aria-hidden="true">⌕</span><span className="sr-only">Search card names, rules, flavour, type, element and tags</span>
        <input type="search" value={values.q} onChange={event => onChange({ ...values, q: event.currentTarget.value }, false)} placeholder="Search cards…" autoComplete="off" maxLength={120} />
      </label>
      <div className={styles.hudFilterActions}>
        {busy && <span className={styles.filterStatus} role="status">Updating…</span>}
        {active && <button className={styles.hudClearButton} type="button" onClick={onClear}>Clear</button>}
      </div>
    </div>
  </section>;
}

function SingleFilter<Value extends string>({ label, value, options, onChange }: {
  label: string;
  value: Value;
  options: Array<[Value, string]>;
  onChange: (value: Value) => void;
}) {
  const selected = options.find(([option]) => option === value)?.[1] ?? 'Any';
  return <details className={styles.multiFilter} name="card-gallery-filters">
    <summary><span>{label}</span><small>{selected}</small></summary>
    <div className={styles.filterChipPanel} role="group" aria-label={`Filter by ${label.toLowerCase()}`}>
      {options.map(([option, text]) => <button className={styles.filterChip} data-selected={String(option === value)} type="button" key={option || 'all'} aria-pressed={option === value} onClick={() => onChange(option)}>{text}</button>)}
    </div>
  </details>;
}

function MultiFilter<Value extends string>({ label, values, options, onChange }: {
  label: string;
  values: Value[];
  options: Value[];
  onChange: (values: Value[]) => void;
}) {
  function toggle(value: Value) {
    onChange(values.includes(value) ? values.filter(item => item !== value) : [...values, value]);
  }

  return <details className={styles.multiFilter} name="card-gallery-filters">
    <summary><span>{label}</span><small>{values.length ? `${values.length} selected` : 'Any'}</small></summary>
    <div className={styles.filterChipPanel} role="group" aria-label={`Filter by ${label.toLowerCase()}`}>
      {options.map(value => <button className={styles.filterChip} data-selected={String(values.includes(value))} type="button" key={value} aria-pressed={values.includes(value)} onClick={() => toggle(value)}>{value || 'Unassigned'}</button>)}
    </div>
  </details>;
}
