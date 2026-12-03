import { CardEditorDisclosure } from './CardEditorDisclosure';
import { CardEditorArtworkStage } from './CardEditorArtworkStage';
import { CardEditorFinishStage } from './CardEditorFinishStage';
import type { CardEditorFullArtStudioProps } from './CardEditorStudioTypes';
import editorStyles from './CardEditor.module.css';

export function CardEditorFullArtStudio({
  step, visible, sceneControls, visualOnly, saving, state, ...stageProps
}: CardEditorFullArtStudioProps) {
  if (!visible) return null;

  return <CardEditorDisclosure title="Full art studio" wide disabled={saving} detailsRef={sceneControls} initiallyOpen>
    {step === 'artwork' && <>
      <p className={editorStyles.studioRule}>Build from aligned 1000 × 1400 planes. Select one plane to upload it and adjust its crop; optional effects stay separate from the source art.</p>
      {state.hasPartialScene && <p className={editorStyles.studioRule} role="status">
        {stageProps.values.sceneBackPath ? 'Add another plane to preview the full scene.' : 'Add the background to preview the full scene.'}
        {!visualOnly && ' You can save this draft and finish the uploads later.'}
      </p>}
      <CardEditorArtworkStage saving={saving} state={state} {...stageProps} />
    </>}
    {step === 'finish' && <CardEditorFinishStage saving={saving} state={state} {...stageProps} />}
  </CardEditorDisclosure>;
}
