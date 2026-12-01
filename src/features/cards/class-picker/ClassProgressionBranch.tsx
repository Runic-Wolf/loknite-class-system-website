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
    <div className={styles.branchHeader}><span>BRANCH {String(index + 1).padStart(2, '0')}</span><small>{paths.length} C3 paths</small></div>
    <button
      className={styles.branchChoice}
      type="button"
      aria-pressed={selectedId === branch.id}
      onClick={() => onChoose(branch)}
    >
      <span className={styles.tierBadge} data-tier="C2">C2 · SILVER</span>
      <strong id={branchId}>{classLabel(branch)}</strong>
      <span className={styles.selectMark} aria-hidden="true">{selectedId === branch.id ? '✓' : 'Select'}</span>
    </button>

    <div className={styles.pathList} aria-label={`C3 classes under ${classLabel(branch)}`}>
      {paths.map((path, pathIndex) => <button
        className={styles.pathChoice}
        type="button"
        key={path.id}
        aria-pressed={selectedId === path.id}
        onClick={() => onChoose(path)}
      >
        <span className={styles.pathIndex}>PATH {String(pathIndex + 1).padStart(2, '0')}</span>
        <strong>{classLabel(path)}</strong>
        <span className={styles.pathMeta}><span className={styles.tierBadge} data-tier="C3">C3 · GOLD</span><small>{path.slot}</small></span>
        <span className={styles.selectMark} aria-hidden="true">{selectedId === path.id ? '✓' : 'Select'}</span>
      </button>)}
      {paths.length === 0 && <p className={styles.missingPath}>No C3 classes are attached to this branch yet.</p>}
    </div>
  </section>;
}
