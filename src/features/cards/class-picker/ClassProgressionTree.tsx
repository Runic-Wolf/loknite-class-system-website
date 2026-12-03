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

  const pathCount = items.filter(item => item.tier === 'C3').length;

  return <section className={`${sections.section} ${styles.progressionSection}`} aria-labelledby={`${idPrefix}-progression`}>
    <div className={sections.sectionHeading}>
      <div className={styles.lineageHeading}>
        {family?.icon && <span className={styles.lineageSeal}><img src={family.icon} alt="" width="36" height="36" /></span>}
        <span>
          <small>CLASS LINEAGE</small>
          <h3 id={`${idPrefix}-progression`}>{family ? family.name || 'Family name in progress' : 'Choose a starting class'}</h3>
        </span>
      </div>
      {family && <span className={styles.tierLegend} aria-label="C1 bronze, C2 silver, C3 gold">
        <span data-tier="C1">C1 <small>BRONZE</small></span>
        <i aria-hidden="true">›</i>
        <span data-tier="C2">C2 <small>SILVER</small></span>
        <i aria-hidden="true">›</i>
        <span data-tier="C3">C3 <small>GOLD</small></span>
      </span>}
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
        data-selected={selectedId === root.id ? 'true' : undefined}
        aria-pressed={selectedId === root.id}
        onClick={() => onChoose(root)}
      >
        <span className={styles.classIcon} data-size="large" aria-hidden="true">
          {root.icon ? <img src={root.icon} alt="" width="48" height="48" /> : <span>◇</span>}
        </span>
        <span className={styles.choiceCopy}>
          <span className={styles.choiceOverline}><span className={styles.tierBadge} data-tier="C1">C1 · BRONZE</span><small>STARTING CLASS</small></span>
          <strong>{root.name.trim() && root.name.trim() !== '?' ? root.name : 'C1 class in progress'}</strong>
        </span>
        <span className={styles.selectMark} aria-hidden="true">{selectedId === root.id ? '✓' : '＋'}</span>
      </button>

      {lineage.data && branches.length > 0
        ? <>
          <div className={styles.treeConnector} aria-hidden="true" />
          <div className={styles.branchGrid} aria-label={`${branches.length} C2 branches with ${pathCount} C3 paths`}>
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
        </>
        : lineage.data && <p className={styles.treeState}>No C2 branches are attached to this family yet.</p>}
    </div>}
  </section>;
}
