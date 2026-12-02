import type { ClassLineageRoot, ClassRow } from '../../classes/types';

export type CardClassChoice = Pick<ClassRow, 'id' | 'name' | 'tier' | 'slot'>;

export type CardClassPickerProps = {
  fieldKey?: string | undefined;
  label: string;
  hint: string;
  emptyChoiceHint?: string | undefined;
  roots: ClassLineageRoot[];
  value: string;
  selectedClass: CardClassChoice | null;
  suggestedRootSlot?: string | null | undefined;
  catalogState?: 'loading' | 'error' | 'empty' | 'ready' | undefined;
  onRetryRoots?: (() => void) | undefined;
  disabled?: boolean;
  error?: string | undefined;
  onChoose: (choice: ClassRow | null) => void;
};

export function classLabel(item: Pick<ClassRow, 'name' | 'tier'>) {
  return item.name.trim() && item.name.trim() !== '?' ? item.name : `${item.tier} class in progress`;
}

export function compareClassSlot(a: ClassRow, b: ClassRow) {
  return a.slot.localeCompare(b.slot, undefined, { numeric: true }) || a.id.localeCompare(b.id);
}

export function rootAsClassRow(root: ClassLineageRoot): ClassRow {
  return { ...root, parentId: null, concept: null, tags: [] };
}

export const classTierLabel: Record<ClassRow['tier'], string> = {
  C1: 'C1 · Base class',
  C2: 'C2 · Branch',
  C3: 'C3 · Class path',
  SPEC: 'Specialization',
};
