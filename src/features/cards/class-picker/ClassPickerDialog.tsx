import { useEffect, type Ref } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ClassLineageRoot, ClassRow } from '../../classes/types';
import { ClassFamilyGrid } from './ClassFamilyGrid';
import { ClassProgressionTree } from './ClassProgressionTree';
import type { CardClassPickerProps } from './types';
import styles from './ClassPickerDialog.module.css';

type Props = {
  dialogRef: Ref<HTMLDialogElement>;
  dialogId: string;
  titleId: string;
  open: boolean;
  roots: ClassLineageRoot[];
  activeFamilySlot: string | null;
  catalogState: NonNullable<CardClassPickerProps['catalogState']>;
  onRetryRoots?: CardClassPickerProps['onRetryRoots'];
  lineage: UseQueryResult<ClassRow[], Error>;
  value: string;
  onFamilyChange: (slot: string) => void;
  onChoose: CardClassPickerProps['onChoose'];
  onClose: () => void;
};

export function ClassPickerDialog({ dialogRef, dialogId, titleId, open, roots, activeFamilySlot, catalogState,
  onRetryRoots, lineage, value, onFamilyChange, onChoose, onClose }: Props) {
  const activeFamily = roots.find(root => root.slot === activeFamilySlot) ?? null;

  useEffect(() => {
    const dialog = typeof dialogRef === 'object' && dialogRef ? dialogRef.current : null;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [dialogRef, open]);

  return <dialog
    ref={dialogRef}
    id={dialogId}
    className={styles.pickerDialog}
    aria-labelledby={titleId}
    onClose={onClose}
  >
    <div className={styles.dialogShell}>
      <header className={styles.dialogHeader}>
        <div>
          <span className="eyebrow">THE CLASS CODEX · 15 FAMILIES</span>
          <h2 id={titleId}>Choose your lineage</h2>
          <p>Choose a starting class, then select its C1, C2, or C3 form.</p>
        </div>
        <button className={styles.dialogClose} type="button" aria-label="Close class selector" onClick={() => {
          const dialog = typeof dialogRef === 'object' && dialogRef ? dialogRef.current : null;
          if (dialog?.open) dialog.close();
          else onClose();
        }}>×</button>
      </header>

      <ClassFamilyGrid
        roots={roots}
        idPrefix={titleId}
        activeFamilySlot={activeFamilySlot}
        catalogState={catalogState}
        open={open}
        onRetryRoots={onRetryRoots}
        onSelect={onFamilyChange}
      />

      <ClassProgressionTree
        family={activeFamily}
        idPrefix={titleId}
        familySlot={activeFamilySlot}
        lineage={lineage}
        selectedId={value}
        onChoose={onChoose}
      />

      <footer className={styles.dialogFooter}>
        <button className={styles.independentChoice} type="button" onClick={() => onChoose(null)}>
          <span aria-hidden="true">◇</span><span><strong>Independent card</strong><small>Clear class link and class-specific art direction</small></span>
        </button>
        <button className={styles.doneButton} type="button" onClick={() => {
          const dialog = typeof dialogRef === 'object' && dialogRef ? dialogRef.current : null;
          if (dialog?.open) dialog.close();
          else onClose();
        }}>Done</button>
      </footer>
    </div>
  </dialog>;
}
