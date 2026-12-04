import styles from './CardEditorStepProgress.module.css';
import type { CSSProperties } from 'react';
import {
  cardEditorSteps,
  type ArtworkChecklistEntry,
  type CardEditorStepId,
  type CardEditorStepProgress,
} from './card-editor-workflow-model';

type CardEditorStepNavigationProps = {
  steps: readonly (typeof cardEditorSteps[number])[];
  activeStep: CardEditorStepId;
  progress: CardEditorStepProgress;
  visualOnly: boolean;
  finishTrial: boolean;
  stepNumber: number;
  onNavigate: (step: CardEditorStepId) => void;
};

export function CardEditorStepNavigation({ steps, activeStep, progress, visualOnly, finishTrial, stepNumber, onNavigate }: CardEditorStepNavigationProps) {
  const trackProgress = steps.length > 1 ? ((stepNumber - 1) / (steps.length - 1)) * 80 : 0;

  return <nav className={styles.editorSteps} data-visual-only={visualOnly || undefined}
    style={{ '--step-progress-width': `${trackProgress}%` } as CSSProperties}
    aria-label={`${visualOnly ? 'Visual editing steps' : 'Card creation steps'}, step ${stepNumber} of ${steps.length}`}>
    {steps.map((step, index) => <button key={step.id} type="button" className={styles.editorStep} data-active={activeStep === step.id}
      data-state={progress[step.id].state}
      aria-label={`${step.label}: ${progress[step.id].label}`}
      disabled={finishTrial && step.id !== 'finish'} aria-current={activeStep === step.id ? 'step' : undefined} onClick={() => onNavigate(step.id)}>
      <span aria-hidden="true">{progress[step.id].state === 'ready' ? '✓' : String(index + 1).padStart(2, '0')}</span><strong>{step.short}</strong><small data-state={progress[step.id].state}>{progress[step.id].label}</small>
    </button>)}
  </nav>;
}

type CardEditorArtworkChecklistProps = {
  visible: boolean;
  visualOnly: boolean;
  samplePreview: boolean;
  linkedCount: number;
  checklist: ArtworkChecklistEntry[];
  nextArtwork: ArtworkChecklistEntry | undefined;
  disabled: boolean;
  onOpenSlot: (entry: ArtworkChecklistEntry) => void;
};

export function CardEditorArtworkChecklist({ visible, visualOnly, samplePreview, linkedCount, checklist, nextArtwork, disabled, onOpenSlot }: CardEditorArtworkChecklistProps) {
  if (!visible) return null;

  return <section className={styles.artworkProgress} aria-label="Artwork in this draft" data-sample-preview={samplePreview || undefined}>
    <div className={styles.artworkProgressHeading}>
      <div><span className={styles.artworkProgressEyebrow}>IN THIS DRAFT</span><strong>Artwork planes</strong></div>
      <span className={styles.artworkProgressCount} role="status"><b>{linkedCount}</b><i>/</i>{checklist.length}<small>linked</small></span>
    </div>
    {samplePreview && <p className={styles.artworkSampleNote}>
      <span aria-hidden="true">✦</span><span><strong>Veyr is a live example.</strong> Its four layers appear in the preview but are not part of this draft.</span>
    </p>}
    <progress value={linkedCount} max={checklist.length} aria-label="Artwork planes linked to this draft" />
    {nextArtwork && (!visualOnly || nextArtwork.layer) && <button className="button button-quiet" type="button"
      onClick={() => onOpenSlot(nextArtwork)} disabled={disabled}>Add {nextArtwork.label.toLowerCase()}</button>}
  </section>;
}
