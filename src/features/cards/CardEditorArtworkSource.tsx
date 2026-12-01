import type { UseFormReturn } from 'react-hook-form';
import { MediaUploadField } from '../../ui/MediaUploadField';
import { CardEditorDisclosure } from './CardEditorDisclosure';
import { type FormValues } from './card-editor-form';
import styles from './cards.module.css';
import editorStyles from './CardEditor.module.css';

const materialMasks = [
  { field: 'goldMaskPath', label: 'Gold outline mask', hint: 'Export the outline as a thin, opaque band on a transparent canvas.' },
  { field: 'prismMaskPath', label: 'Prism foil mask', hint: 'Use opacity to choose where the prism foil appears.' },
] as const;

type Props = {
  form: UseFormReturn<FormValues>;
  values: Partial<FormValues>;
  visualOnly: boolean;
  plannedPlaneCount: number;
  artPreview: string | null;
  saving: boolean;
  uploadStates: Record<string, boolean>;
  markUpload: (field: string, active: boolean) => void;
  updateArtPreview: (url: string | null) => void;
  registerFilePicker: (open: (() => void) | null) => void;
};

export function CardEditorArtworkSource({ form, values, visualOnly, plannedPlaneCount, artPreview, saving,
  uploadStates, markUpload, updateArtPreview, registerFilePicker }: Props) {
  return <>
    {visualOnly ? <p className={styles.inlineHint}>The confirmed artwork source is locked. You can adjust framing and upload scene planes.</p>
      : values.visualProfile === 'full-art-v1' && plannedPlaneCount > 1 && !values.artPath?.trim()
        ? <p className={editorStyles.studioRule}><strong>Layered scene selected.</strong> Upload each aligned piece in Full art studio below; this scene does not need a single-image artwork file.</p>
        : <MediaUploadField
          id="card-artwork"
          label={values.visualProfile === 'full-art-v1' && plannedPlaneCount === 1 ? 'Full illustration' : values.visualProfile === 'full-art-v1' && plannedPlaneCount > 1 ? 'Fallback artwork (optional)' : 'Artwork path'}
          hint={values.visualProfile === 'full-art-v1' && plannedPlaneCount === 1
            ? 'One finished 1000 × 1400 illustration. Choose 2+ planes here or add aligned planes below for parallax.'
            : values.visualProfile === 'full-art-v1' && plannedPlaneCount > 1
              ? 'Optional still image used only as a fallback while the layered scene is incomplete.'
              : 'Paste an existing media vault path or upload a new piece of art.'}
          value={form.watch('artPath')}
          error={form.formState.errors.artPath?.message}
          disabled={saving || Boolean(uploadStates.goldMaskPath || uploadStates.prismMaskPath)}
          onChange={path => {
            if (path !== form.getValues('artPath')) {
              for (const { field } of materialMasks) form.setValue(field, '', { shouldDirty: true });
            }
            form.setValue('artPath', path, { shouldDirty: true, shouldValidate: true });
          }}
          onUploadingChange={active => markUpload('artPath', active)}
          onPreviewChange={updateArtPreview}
          onOpenFilePickerChange={registerFilePicker}
        />}
    {values.visualProfile === 'full-art-v1' && values.type !== 'Class Mechanic' && values.artPath && !artPreview && (
      <CardEditorDisclosure title="Art materials" wide disabled={saving}>
        <p>Use transparent PNGs with the same canvas and crop as the original artwork. Both masks follow its zoom and position.</p>
        {materialMasks.map(({ field, label, hint }) => (
          <MediaUploadField key={field}
            id={`card-${field}`}
            label={label}
            hint={hint}
            artworkRole="mask"
            value={values[field] ?? ''}
            error={form.formState.errors[field]?.message}
            disabled={saving || Boolean(uploadStates.artPath)}
            onChange={path => form.setValue(field, path, { shouldDirty: true, shouldValidate: true })}
            onUploadingChange={active => markUpload(field, active)}
          />
        ))}
      </CardEditorDisclosure>
    )}
  </>;
}
