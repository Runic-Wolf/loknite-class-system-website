import type { ClassRow } from '../../classes/types';
import type { CardClassPickerProps } from './types';
import { classLabel } from './types';
import styles from './ClassProgressionTree.module.css';

type Props = {
  idPrefix: string;
  branch: ClassRow;
  paths: ClassRow[];
  index: number;
  selectedId: string;
  onChoose: CardClassPickerProps['onChoose'];
};

export function ClassProgressionBranch({ idPrefix, branch, paths, index, selectedId, onChoose }: Props) {
  const branchId = `${idPrefix}-branch-${branch.id}`;
  return <section className={styles.branchPanel} aria-labelledby={branchId}>
    <div className={styles.branchHeader}><span>BRANCH {['I', 'II', 'III', 'IV'][index] ?? String(index + 1)}</span><small>{paths.length} paths</small></div>
    <button
      className={styles.branchChoice}
      type="button"
      data-selected={selectedId === branch.id ? 'true' : undefined}
      aria-pressed={selectedId === branch.id}
      onClick={() => onChoose(branch)}
    >
      <span className={styles.classIcon} aria-hidden="true">
        {branch.icon ? <img src={branch.icon} alt="" width="40" height="40" /> : <span>◇</span>}
      </span>
      <span className={styles.choiceCopy}>
        <span className={styles.choiceOverline}><span className={styles.tierBadge} data-tier="C2">C2 · SILVER</span><small>BRANCH</small></span>
        <strong id={branchId}>{classLabel(branch)}</strong>
      </span>
      <span className={styles.selectMark} aria-hidden="true">{selectedId === branch.id ? '✓' : '＋'}</span>
    </button>

    <div className={styles.pathList} aria-label={`C3 classes under ${classLabel(branch)}`}>
      {paths.map(path => <button
        className={styles.pathChoice}
        type="button"
        key={path.id}
        aria-pressed={selectedId === path.id}
        onClick={() => onChoose(path)}
      >
        <span className={styles.classIcon} data-size="small" aria-hidden="true">
          {path.icon ? <img src={path.icon} alt="" width="32" height="32" /> : <span>◇</span>}
        </span>
        <strong>{classLabel(path)}</strong>
        <span className={styles.tierBadge} data-tier="C3">C3 · GOLD</span>
        <span className={styles.selectMark} aria-hidden="true">{selectedId === path.id ? '✓' : '＋'}</span>
      </button>)}
      {paths.length === 0 && <p className={styles.missingPath}>No C3 classes are attached to this branch yet.</p>}
    </div>
  </section>;
}
