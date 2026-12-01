import { CardEditorDisclosure } from './CardEditorDisclosure';
import { CardEditorRangeControl } from './CardEditorRangeControl';
import type { FormValues } from './card-editor-form';
import styles from './cards.module.css';

type TypographyField = 'nameFontSize' | 'typeFontSize' | 'elementFontSize' | 'ruleFontSize' | 'flavourFontSize' | 'ruleTextOffsetY' | 'flavourTextOffsetY';
type Props = {
  values: Partial<Pick<FormValues, TypographyField | 'visualProfile' | 'type'>>;
  disabled: boolean;
  onChange: (field: TypographyField, value: number) => void;
};

export function CardEditorTypographyControls({ values, disabled, onChange }: Props) {
  const fullArtCopy = values.visualProfile === 'full-art-v1' && values.type !== 'Class Mechanic';
  return <CardEditorDisclosure title="Typography and text placement" description="Optional fine tuning" disabled={disabled}>
    <p>{fullArtCopy
      ? 'The rules panel grows with its text. Adjust the preferred type sizes here.'
      : 'Text automatically fits its card area. These settings adjust the preferred maximum and vertical placement.'}</p>
    <div className={styles.visualGrid}>
      <CardEditorRangeControl label="Name size" min={8} max={32} value={values.nameFontSize ?? 17} onChange={value => onChange('nameFontSize', value)} />
      <CardEditorRangeControl label="Type size" min={4} max={24} value={values.typeFontSize ?? 6} onChange={value => onChange('typeFontSize', value)} />
      <CardEditorRangeControl label="Element size" min={4} max={24} value={values.elementFontSize ?? 6} onChange={value => onChange('elementFontSize', value)} />
      <CardEditorRangeControl label="Rules size" min={4} max={32} value={values.ruleFontSize ?? 10} onChange={value => onChange('ruleFontSize', value)} />
      <CardEditorRangeControl label="Flavour size" min={4} max={32} value={values.flavourFontSize ?? 7} onChange={value => onChange('flavourFontSize', value)} />
      {!fullArtCopy && <>
        <CardEditorRangeControl label="Rules vertical position" min={-50} max={50} suffix=" px" value={values.ruleTextOffsetY ?? 0} onChange={value => onChange('ruleTextOffsetY', value)} />
        <CardEditorRangeControl label="Flavour vertical position" min={-50} max={50} suffix=" px" value={values.flavourTextOffsetY ?? 0} onChange={value => onChange('flavourTextOffsetY', value)} />
      </>}
    </div>
  </CardEditorDisclosure>;
}
