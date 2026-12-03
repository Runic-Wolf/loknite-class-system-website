import type { ClassLineageRoot } from '../../classes/types';
import type { CardClassPickerProps } from './types';
import sections from './ClassPickerSections.module.css';
import styles from './ClassFamilyGrid.module.css';

type Props = {
  roots: ClassLineageRoot[];
  idPrefix: string;
  activeFamilySlot: string | null;
  catalogState: NonNullable<CardClassPickerProps['catalogState']>;
  open: boolean;
  onRetryRoots?: CardClassPickerProps['onRetryRoots'];
  onSelect: (slot: string) => void;
};

function familyLabel(root: ClassLineageRoot) {
  return root.name.trim() && root.name.trim() !== '?' ? root.name : 'Name in progress';
}

export function ClassFamilyGrid({ roots, idPrefix, activeFamilySlot, catalogState, open, onRetryRoots, onSelect }: Props) {
  return <section className={sections.section} aria-labelledby={`${idPrefix}-families`}>
    <div className={sections.sectionHeading}>
      <h3 id={`${idPrefix}-families`}>Class families</h3>
      <span>{roots.length} starting classes</span>
    </div>

    {catalogState === 'loading' && roots.length === 0 && <p className={styles.catalogState} role="status">Loading class families…</p>}
    {catalogState === 'error' && roots.length === 0 && <div className={styles.catalogState}>
      <p role="alert">Class families could not be loaded.</p>
      {onRetryRoots && <button className={styles.retryButton} type="button" onClick={onRetryRoots}>Retry</button>}
    </div>}
    {(catalogState === 'empty' || catalogState === 'ready') && roots.length === 0 && <p className={styles.catalogState}>
      No class families are available yet. You can keep this card independent.
    </p>}

    {roots.length > 0 && <div className={styles.familyGrid} role="group" aria-label="Choose a class family">
      {roots.map(family => {
        const active = family.slot === activeFamilySlot;
        const name = familyLabel(family);
        return <button
          className={styles.familyButton}
          type="button"
          key={family.id}
          data-selected={active ? 'true' : undefined}
          aria-pressed={active}
          aria-label={`${active ? 'Viewing' : 'View'} ${name} family, C1`}
          autoFocus={open && active}
          onClick={() => onSelect(family.slot)}
        >
          <span className={styles.familyIcon} aria-hidden="true">
            {family.icon ? <img src={family.icon} alt="" width="42" height="42" /> : <span>◇</span>}
          </span>
          <span className={styles.familyName}><small>C1 · BRONZE</small><strong>{name}</strong></span>
          <span className={styles.familyCheck} aria-hidden="true">{active ? '✓' : '·'}</span>
        </button>;
      })}
    </div>}
  </section>;
}
