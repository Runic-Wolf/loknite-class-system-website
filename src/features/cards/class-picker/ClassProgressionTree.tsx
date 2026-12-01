import type { UseQueryResult } from '@tanstack/react-query';
import type { ClassLineageRoot, ClassRow } from '../../classes/types';
import type { CardClassPickerProps } from './types';
import { compareClassSlot, rootAsClassRow } from './types';
import { ClassProgressionBranch } from './ClassProgressionBranch';
import sections from './ClassPickerSections.module.css';
import styles from './ClassProgressionTree.module.css';

type Props = {
  family: ClassLineageRoot | null;
  idPrefix: string;
  familySlot: string | null;
  lineage: UseQueryResult<ClassRow[], Error>;
  selectedId: string;
  onChoose: CardClassPickerProps['onChoose'];
};

export function ClassProgressionTree({ family, idPrefix, familySlot, lineage, selectedId, onChoose }: Props) {
  const items = lineage.data ?? [];
  const root = items.find(item => item.tier === 'C1') ?? (family ? rootAsClassRow(family) : null);
  const branches = root
    ? items.filter(item => item.tier === 'C2' && item.parentId === root.id).sort(compareClassSlot)
    : [];

  return <section className={sections.section} aria-labelledby={`${idPrefix}-progression`}>
    <div className={sections.sectionHeading}>
      <div>
        <h3 id={`${idPrefix}-progression`}>Progression</h3>
        <small>{family ? family.name || 'Family name in progress' : 'Select a family above'}</small>
      </div>
      {family && <span>1 base · 2 branches · 6 paths</span>}
    </div>

    {!familySlot && <p className={styles.treeState}>Choose a class family to see its progression.</p>}
    {familySlot && lineage.isPending && <p className={styles.treeState} role="status">Loading this family’s class tree…</p>}
    {familySlot && lineage.isError && <div className={styles.treeState}>
      <p role="alert">This family’s progression could not be loaded.</p>
      <button className={styles.retryButton} type="button" onClick={() => void lineage.refetch()}>Retry family</button>
    </div>}
    {familySlot && lineage.data && !root && <p className={styles.treeState} role="status">This family has no C1 root in the current catalog.</p>}

    {root && <div className={styles.progressionTree}>
      <button
        className={styles.rootChoice}
        type="button"
        aria-pressed={selectedId === root.id}
        onClick={() => onChoose(root)}
      >
        <span className={styles.tierBadge} data-tier="C1">C1 · BASE</span>
        <span><strong>{root.name.trim() && root.name.trim() !== '?' ? root.name : 'C1 class in progress'}</strong><small>{root.slot}</small></span>
        <span className={styles.selectMark} aria-hidden="true">{selectedId === root.id ? '✓' : 'Select'}</span>
      </button>

      {lineage.data && branches.length > 0
        ? <div className={styles.branchGrid} aria-label="Two C2 branches with C3 paths">
          {branches.map((branch, index) => <ClassProgressionBranch
            key={branch.id}
            idPrefix={idPrefix}
            branch={branch}
            paths={items.filter(item => item.tier === 'C3' && item.parentId === branch.id).sort(compareClassSlot)}
            index={index}
            selectedId={selectedId}
            onChoose={onChoose}
          />)}
        </div>
        : lineage.data && <p className={styles.treeState}>No C2 branches are attached to this family yet.</p>}
    </div>}
  </section>;
}
