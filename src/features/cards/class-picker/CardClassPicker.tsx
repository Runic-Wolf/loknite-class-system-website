import { useId, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getClassLineage } from '../../classes/api';
import { ClassPickerDialog } from './ClassPickerDialog';
import { ClassLineageGlyph } from './ClassLineageGlyph';
import { classLabel, classTierLabel, type CardClassPickerProps } from './types';
import styles from './CardClassPicker.module.css';

export type { CardClassChoice } from './types';

export function CardClassPicker({ fieldKey, label, hint, emptyChoiceHint, roots, value, selectedClass, suggestedRootSlot, catalogState = 'ready',
  onRetryRoots, disabled = false, error, onChoose }: CardClassPickerProps) {
  const [open, setOpen] = useState(false);
  const [activeFamilySlot, setActiveFamilySlot] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const titleId = useId();
  const labelId = useId();
  const buttonTextId = useId();
  const hintId = useId();
  const errorId = useId();

  const lineage = useQuery({
    queryKey: ['catalog', 'classes', 'lineage', activeFamilySlot],
    queryFn: ({ signal }) => getClassLineage(activeFamilySlot ?? '', signal),
    enabled: open && Boolean(activeFamilySlot),
  });

  const selectedRoot = selectedClass
    ? roots.find(root => selectedClass.slot === root.slot || selectedClass.slot.startsWith(`${root.slot}/`)) ?? null
    : null;
  const isIndependent = value === 'independent';
  const selectedIsKnown = Boolean(selectedClass && selectedClass.id === value);
  const selectedLabel = selectedIsKnown && selectedClass
    ? classLabel(selectedClass)
    : value && !isIndependent ? 'Linked class' : '';
  const selectedDetail = selectedIsKnown && selectedClass
    ? `${classTierLabel[selectedClass.tier]} · ${selectedRoot?.name ?? 'class family'}`
    : isIndependent ? 'No class frame or class-specific art direction'
      : value ? 'Class details are not in the current catalog view' : emptyChoiceHint ?? 'Optional · choose a family, then C1, C2 or C3';

  function openPicker() {
    const rememberedSlot = roots.some(root => root.slot === activeFamilySlot) ? activeFamilySlot : null;
    const preferredSlot = selectedRoot?.slot ?? suggestedRootSlot ?? rememberedSlot ?? roots[0]?.slot ?? null;
    setActiveFamilySlot(preferredSlot);
    setOpen(true);
  }

  function closePicker() {
    if (dialogRef.current?.open) dialogRef.current.close();
    else setOpen(false);
  }

  function chooseClass(choice: Parameters<CardClassPickerProps['onChoose']>[0]) {
    onChoose(choice);
    closePicker();
  }

  return <div className={styles.pickerField} data-art-brief-field={fieldKey}>
    <span className={styles.pickerLabel} id={labelId}>{label}</span>
    <button
      className={styles.pickerTrigger}
      type="button"
      aria-labelledby={`${labelId} ${buttonTextId}`}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={dialogId}
      aria-invalid={Boolean(error)}
      aria-describedby={`${hintId}${error ? ` ${errorId}` : ''}`}
      disabled={disabled}
      onClick={openPicker}
      data-choice={selectedIsKnown ? 'class' : isIndependent ? 'independent' : 'empty'}
      data-tier={selectedIsKnown ? selectedClass?.tier : undefined}
    >
      <span className={styles.pickerIcon} aria-hidden="true">
        {selectedRoot?.icon
          ? <img src={selectedRoot.icon} alt="" width="38" height="38" />
          : isIndependent ? <span className={styles.independentMark}>◇</span> : <ClassLineageGlyph className={styles.lineageGlyph} />}
      </span>
      <span className={styles.pickerCopy} id={buttonTextId}>
        <strong>{selectedLabel || (isIndependent ? 'Independent card' : 'Choose a class')}</strong>
        <small>{selectedDetail}</small>
      </span>
      <span className={styles.pickerAction} aria-hidden="true">{selectedIsKnown || isIndependent ? 'Change' : 'Choose'} <b>⌄</b></span>
    </button>
    <small className={styles.pickerHint} id={hintId}>{hint}</small>
    {error && <small className={styles.pickerError} id={errorId} role="alert">{error}</small>}

    <ClassPickerDialog
      dialogRef={dialogRef}
      dialogId={dialogId}
      titleId={titleId}
      open={open}
      roots={roots}
      activeFamilySlot={activeFamilySlot}
      catalogState={catalogState}
      onRetryRoots={onRetryRoots}
      lineage={lineage}
      value={value}
      onFamilyChange={setActiveFamilySlot}
      onChoose={chooseClass}
      onClose={() => setOpen(false)}
    />
  </div>;
}
