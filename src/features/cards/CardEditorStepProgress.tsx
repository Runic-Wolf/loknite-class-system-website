import styles from './CardEditorStepProgress.module.css';
import type { SceneLayer } from './card-scene';

export const cardEditorSteps = [
  { id: 'brief', label: 'Art direction', short: 'Brief' },
  { id: 'card', label: 'Card details', short: 'Card' },
  { id: 'artwork', label: 'Artwork planes', short: 'Artwork' },
  { id: 'finish', label: 'Materials and motion', short: 'Finish' },
  { id: 'review', label: 'Final review', short: 'Review' },
] as const;

export type CardEditorStepId = typeof cardEditorSteps[number]['id'];
export type ArtworkChecklistEntry = {
  layer: SceneLayer | null;
  label: string;
  id: string;
  linked: boolean;
};

type StepProgress = Record<CardEditorStepId, {
  state: 'ready' | 'in-progress' | 'pending' | 'required' | 'optional' | 'current';
  label: string;
}>;

type CardEditorStepNavigationProps = {
  steps: readonly (typeof cardEditorSteps[number])[];
  activeStep: CardEditorStepId;
  progress: StepProgress;
  visualOnly: boolean;
  finishTrial: boolean;
  stepNumber: number;
  onNavigate: (step: CardEditorStepId) => void;
};

export function CardEditorStepNavigation({ steps, activeStep, progress, visualOnly, finishTrial, stepNumber, onNavigate }: CardEditorStepNavigationProps) {
  return <nav className={styles.editorSteps} data-visual-only={visualOnly || undefined}
    aria-label={`${visualOnly ? 'Visual editing steps' : 'Card creation steps'}, step ${stepNumber} of ${steps.length}`}>
    {steps.map((step, index) => <button key={step.id} type="button" className={styles.editorStep} data-active={activeStep === step.id}
      data-state={progress[step.id].state}
      aria-label={`${step.label}: ${progress[step.id].label}`}
      disabled={finishTrial && step.id !== 'finish'} aria-current={activeStep === step.id ? 'step' : undefined} onClick={() => onNavigate(step.id)}>
      <span>{String(index + 1).padStart(2, '0')}</span><strong>{step.short}</strong><small data-state={progress[step.id].state}>{progress[step.id].label}</small>
    </button>)}
  </nav>;
}

type CardEditorArtworkChecklistProps = {
  visible: boolean;
  visualOnly: boolean;
  linkedCount: number;
  checklist: ArtworkChecklistEntry[];
  nextArtwork: ArtworkChecklistEntry | undefined;
  disabled: boolean;
  onOpenSlot: (entry: ArtworkChecklistEntry) => void;
};

export function CardEditorArtworkChecklist({ visible, visualOnly, linkedCount, checklist, nextArtwork, disabled, onOpenSlot }: CardEditorArtworkChecklistProps) {
  if (!visible) return null;

  return <section className={styles.artworkProgress} aria-label="Artwork checklist">
    <div>
      <strong>Artwork checklist</strong>
      <span role="status">{linkedCount} of {checklist.length} paths assigned</span>
    </div>
    <progress value={linkedCount} max={checklist.length} aria-label="Planned artwork paths assigned" />
    {nextArtwork && (!visualOnly || nextArtwork.layer) && <button className="button button-quiet" type="button"
      onClick={() => onOpenSlot(nextArtwork)} disabled={disabled}>Add {nextArtwork.label.toLowerCase()}</button>}
  </section>;
}
