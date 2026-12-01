import type { UseFormReturn } from 'react-hook-form';
import type { ClassLineageRoot, ClassRow } from '../classes/types';
import type { CardItem } from './types';
import styles from './cards.module.css';
import { TagPickerField } from '../tags/TagPickerField';
import { CardClassPicker } from './class-picker/CardClassPicker';
import { CardEditorField } from './CardEditorField';
import { cardCosts, cardElements, cardTypes, categories, workflowStatuses, type FormValues } from './card-editor-form';

type Props = {
  form: UseFormReturn<FormValues>;
  item?: CardItem | undefined;
  lineages: ClassLineageRoot[];
  ownerOptions: Array<Pick<ClassRow, 'id' | 'name' | 'tier' | 'slot'>>;
  briefClassChoice: string;
  catalogState?: 'loading' | 'error' | 'empty' | 'ready';
  onRetryClassCatalog?: (() => void) | undefined;
  nameInputRef: { current: HTMLInputElement | null };
  uploading: boolean;
  saving: boolean;
  onChooseClass: (choice: ClassRow | null) => void;
};

export function CardEditorDetailsStep({
  form, item, lineages, ownerOptions, briefClassChoice, catalogState,
  onRetryClassCatalog, nameInputRef, uploading, saving, onChooseClass,
}: Props) {
  const nameRegistration = form.register('name');
  const currentType = form.watch('type');

  return <>
    {!item && <CardEditorField label="Category" error={form.formState.errors.category?.message}>
      <select {...form.register('category')}>{categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
    </CardEditorField>}
    {!item && <>
      <input type="hidden" {...form.register('ownerId')} />
      <CardClassPicker
        label="Class lineage"
        hint="Optional. Links this card to a class and keeps its frame and art direction in sync."
        roots={lineages}
        value={briefClassChoice}
        selectedClass={ownerOptions.find(option => option.id === briefClassChoice) ?? null}
        suggestedRootSlot={ownerOptions.find(option => option.id === briefClassChoice)?.slot.split('/')[0] ?? null}
        catalogState={catalogState}
        onRetryRoots={onRetryClassCatalog}
        error={form.formState.errors.ownerId?.message}
        onChoose={onChooseClass}
      />
    </>}
    <CardEditorField label="Name" error={form.formState.errors.name?.message}>
      <input {...nameRegistration} ref={node => { nameRegistration.ref(node); nameInputRef.current = node; }} autoComplete="off" maxLength={160} autoFocus={!item} />
    </CardEditorField>
    <CardEditorField label="Type" error={form.formState.errors.type?.message}>
      <select {...form.register('type')} disabled={item?.type === 'Class Mechanic'}>
        <option value="">Unassigned type</option>{cardTypes.map(value => <option key={value} value={value}>{value}</option>)}
      </select>
    </CardEditorField>
    <CardEditorField label="Element" error={form.formState.errors.element?.message}>
      <select {...form.register('element')}><option value="">Unassigned element</option>{cardElements.map(value => <option key={value} value={value}>{value}</option>)}</select>
    </CardEditorField>
    <CardEditorField label="Cost" error={form.formState.errors.cost?.message}>
      <select {...form.register('cost')}><option value="">Unassigned cost</option>{cardCosts.map(value => <option key={value} value={value}>{value}</option>)}</select>
    </CardEditorField>
    <CardEditorField label="Editorial workflow" hint="Review progress is separate from gameplay approval." error={form.formState.errors.workflowStatus?.message}>
      <select {...form.register('workflowStatus')}>{workflowStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
    </CardEditorField>
    {currentType !== 'Class Mechanic' && <CardEditorField label="Card layout" error={form.formState.errors.visualProfile?.message}>
      <select {...form.register('visualProfile')} disabled={saving}>
        <option value="full-art-v1">Full art</option>
        <option value="framed">Classic frame</option>
      </select>
    </CardEditorField>}
    <div className={styles.fieldWide}>
      <TagPickerField
        value={form.watch('tags')}
        onChange={tags => form.setValue('tags', tags, { shouldDirty: true, shouldValidate: true })}
        cardElement={form.watch('element')}
        disabled={saving || uploading}
        error={form.formState.errors.tags?.message}
      />
    </div>
    <CardEditorField label="Rule text" error={form.formState.errors.ruleText?.message} wide>
      <textarea {...form.register('ruleText')} rows={5} maxLength={12000} />
    </CardEditorField>
    <CardEditorField label="Flavour text" error={form.formState.errors.flavourText?.message} wide>
      <textarea {...form.register('flavourText')} rows={4} maxLength={12000} />
    </CardEditorField>
  </>;
}
