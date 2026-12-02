import { useState } from 'react';
import type { CardFilters } from './filters';
import { categoryOptions, costOptions, elementOptions, galleryTypeOptions } from './filters';
import styles from './CardFilterBar.module.css';
import { CardElementFilterRail } from './CardElementFilterRail';

type CardFilterBarProps = {
  values: CardFilters;
  hasActiveFilters: boolean;
  busy: boolean;
  onChange: (values: CardFilters, immediate?: boolean) => void;
  onClear: () => void;
};

export function CardFilterBar({ values, hasActiveFilters, busy, onChange, onClear }: CardFilterBarProps) {
  const [mobileAdvancedOpen, setMobileAdvancedOpen] = useState(false);
  const activeUtilityCount = Number(Boolean(values.category)) + values.types.length;

  return <section className={styles.floatingFilterDock} data-mobile-expanded={mobileAdvancedOpen ? 'true' : undefined} role="search" aria-label="Filter card collection">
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

      <CardElementFilterRail
        options={elementOptions}
        selected={values.elements}
        onChange={elements => onChange({ ...values, elements })}
      />
    </div>

    <div className={styles.hudUtilityFilters} id="card-gallery-utility-filters">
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
        {hasActiveFilters && <button className={styles.hudClearButton} type="button" onClick={onClear}>Clear</button>}
        <button
          className={styles.mobileFilterToggle}
          type="button"
          aria-expanded={mobileAdvancedOpen}
          aria-controls="card-gallery-utility-filters"
          aria-label={mobileAdvancedOpen ? 'Hide category and type filters' : 'Show category and type filters'}
          onClick={() => setMobileAdvancedOpen(open => !open)}
        >
          More{activeUtilityCount ? <span aria-hidden="true">{activeUtilityCount}</span> : null}
        </button>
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
