import type { UseFormReturn } from 'react-hook-form';
import type { ClassLineageRoot, ClassRow } from '../classes/types';
import type { CardItem } from './types';
import { TagPickerField } from '../tags/TagPickerField';
import { CardClassPicker } from './class-picker/CardClassPicker';
import { CardEditorField } from './CardEditorField';
import { CardEditorDetailsGroup } from './CardEditorDetailsGroup';
import { CardElementPicker } from './CardElementPicker';
import { CardManaCostPicker } from './CardManaCostPicker';
import { cardTypes, categories, workflowStatuses, type FormValues } from './card-editor-form';
import styles from './CardEditorDetailsStep.module.css';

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
  const currentElement = form.watch('element');
  const currentCost = form.watch('cost');

  return <>
    <CardEditorDetailsGroup number="01" title="Identity" description="Name the card and choose the class lineage that defines its frame. Independent cards are valid too.">
      <div className={styles.groupFields}>
        {!item && <input type="hidden" {...form.register('ownerId')} />}
        <CardEditorField label="Name" error={form.formState.errors.name?.message} className={styles.nameField}>
          <input {...nameRegistration} ref={node => { nameRegistration.ref(node); nameInputRef.current = node; }} autoComplete="off" maxLength={160} autoFocus={!item} />
        </CardEditorField>
        {!item && <CardEditorField label="Category" error={form.formState.errors.category?.message}>
          <select {...form.register('category')}>{categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        </CardEditorField>}
        {!item && <div className={styles.fullWidth}>
          <CardClassPicker
            fieldKey="class"
            label="Class lineage"
            emptyChoiceHint="Choose a class tier or mark this card independent"
            hint="Choose a class tier or mark the card independent. This sets its frame and art direction."
            roots={lineages}
            value={briefClassChoice}
            selectedClass={ownerOptions.find(option => option.id === briefClassChoice) ?? null}
            suggestedRootSlot={ownerOptions.find(option => option.id === briefClassChoice)?.slot.split('/')[0] ?? null}
            catalogState={catalogState}
            onRetryRoots={onRetryClassCatalog}
            error={form.formState.errors.ownerId?.message}
            onChoose={onChooseClass}
          />
        </div>}
      </div>
    </CardEditorDetailsGroup>

    <CardEditorDetailsGroup number="02" title="Gameplay" description="Set the card type, mana cost and element. The preview updates as you choose.">
      <div className={`${styles.groupFields} ${styles.gameplayFields}`}>
        <CardEditorField label="Type" error={form.formState.errors.type?.message}>
          <select {...form.register('type')} disabled={item?.type === 'Class Mechanic'}>
            <option value="">Unassigned type</option>{cardTypes.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </CardEditorField>
        <CardManaCostPicker value={currentCost} registration={form.register('cost')} error={form.formState.errors.cost?.message} />
        <div className={styles.fullWidth}>
          <CardElementPicker value={currentElement} registration={form.register('element')} error={form.formState.errors.element?.message} />
        </div>
      </div>
    </CardEditorDetailsGroup>

    <CardEditorDetailsGroup number="03" title="Presentation" description="Track editorial progress and organize this card for the collection.">
      <div className={styles.groupFields}>
        <CardEditorField label="Editorial workflow" hint="Review progress is separate from gameplay approval." error={form.formState.errors.workflowStatus?.message}>
          <select {...form.register('workflowStatus')}>{workflowStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        </CardEditorField>
        {currentType !== 'Class Mechanic' && <CardEditorField label="Card layout" error={form.formState.errors.visualProfile?.message}>
          <select {...form.register('visualProfile')} disabled={saving}>
            <option value="full-art-v1">Full art</option>
            <option value="framed">Classic frame</option>
          </select>
        </CardEditorField>}
        <div className={styles.fullWidth}>
          <TagPickerField
            value={form.watch('tags')}
            onChange={tags => form.setValue('tags', tags, { shouldDirty: true, shouldValidate: true })}
            cardElement={currentElement}
            disabled={saving || uploading}
            error={form.formState.errors.tags?.message}
          />
        </div>
      </div>
    </CardEditorDetailsGroup>

    <CardEditorDetailsGroup number="04" title="Rules & flavour" description="Write the effect and optional flavour text. Both appear in the live card preview.">
      <div className={styles.groupFields}>
        <CardEditorField label="Rule text" error={form.formState.errors.ruleText?.message} className={styles.fullWidth}>
          <textarea {...form.register('ruleText')} rows={5} maxLength={12000} />
        </CardEditorField>
        <CardEditorField label="Flavour text" error={form.formState.errors.flavourText?.message} className={styles.fullWidth}>
          <textarea {...form.register('flavourText')} rows={3} maxLength={12000} />
        </CardEditorField>
      </div>
    </CardEditorDetailsGroup>
  </>;
}
