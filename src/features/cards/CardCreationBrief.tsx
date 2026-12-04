import { useId, useRef, useState } from 'react';
import type { CardRow } from './types';
import type { ClassLineageRoot, ClassRow } from '../classes/types';
import type { SceneSettings } from './card-scene';
import { artBriefLimits, extraPlaneNameLimit } from '../../../shared/card-art-brief.js';
import { buildCardArtBriefModel, scenePlans, type ArtBrief, type ClassChoiceOption } from './card-art-brief-model';
import { CardClassPicker } from './class-picker/CardClassPicker';
import type { CardClassChoice } from './class-picker/CardClassPicker';
import { ArtworkDepthGlyph } from './ArtworkDepthGlyph';
import { ArtworkDepthPlanPreview } from './ArtworkDepthPlanPreview';
import { ArtBriefProductionMap } from './ArtBriefProductionMap';
import { ForegroundDirectionField } from './ForegroundDirectionField';
import sharedStyles from './cards.module.css';
import styles from './CardCreationBrief.module.css';

export function CardCreationBrief({ card, rules, flavour, sceneSettings, planeCount, onPlaneCountChange, direction, onDirectionChange,
  classOptions, classChoice, classChoiceLocked = false, onClassChoiceChange, onForegroundBreakoutChange, classRoots = [], selectedClass, classCatalogState, onRetryClassCatalog, onClassSelected, suggestedRootSlot }: {
  card: CardRow;
  rules: string;
  flavour: string;
  sceneSettings: SceneSettings;
  planeCount: number;
  onPlaneCountChange: (count: number) => void;
  direction: ArtBrief;
  onDirectionChange: (patch: Partial<ArtBrief>) => void;
  onForegroundBreakoutChange: (enabled: boolean) => void;
  classOptions: ClassChoiceOption[];
  classChoice: string;
  classChoiceLocked?: boolean;
  onClassChoiceChange: (choice: string) => void;
  classRoots?: ClassLineageRoot[];
  selectedClass?: CardClassChoice | null;
  classCatalogState?: 'loading' | 'error' | 'empty' | 'ready';
  onRetryClassCatalog?: (() => void) | undefined;
  onClassSelected?: ((choice: ClassRow | null) => void) | undefined;
  suggestedRootSlot?: string | null;
}) {
  const { scene, gesture, subject, palette, finishFocus, extraPlaneNames } = direction;
  const [copyStatus, setCopyStatus] = useState('');
  const [treatmentExpanded, setTreatmentExpanded] = useState(() => Boolean(palette.trim() || finishFocus.trim()));
  const promptDisclosureRef = useRef<HTMLDetailsElement>(null);
  const promptFieldRef = useRef<HTMLTextAreaElement>(null);
  const sceneLabelId = useId();
  const { plan, directionChecklist, activeExtraPlanes, hasForegroundPlane, foregroundBreakoutIntent, selectedEffects, particlePlanes, frameFoil, brief } = buildCardArtBriefModel({
    card, rules, flavour, sceneSettings, planeCount, direction, classOptions, classChoice,
  });
  const deliveryFileCount = plan.files.length + (plan.layers > 1 ? 1 : 0);
  const readyDirectionItems = directionChecklist.filter(item => item.ready).length;
  const directionIsReady = readyDirectionItems === directionChecklist.length;

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(brief);
      setCopyStatus('Prompt copied. Paste it into your image generator.');
    } catch {
      setCopyStatus('Clipboard unavailable. The prompt is open and selected below for manual copy.');
      if (promptDisclosureRef.current) promptDisclosureRef.current.open = true;
      requestAnimationFrame(() => {
        promptFieldRef.current?.focus();
        promptFieldRef.current?.select();
      });
    }
  }

  return <section className={styles.creationBrief} aria-labelledby="art-brief-title">
    <header className={styles.briefIntro}>
      <span className="eyebrow">Art direction</span>
      <h4 id="art-brief-title">Build the artwork</h4>
      <p>Set the depth and describe the moment. The prompt and layer checklist follow your choices.</p>
      <div className={styles.briefIntroDepth} aria-hidden="true">
        <ArtworkDepthGlyph layers={planeCount} size="feature" />
        <span>5 : 7</span>
      </div>
    </header>
    <div className={styles.briefBody} onChange={() => setCopyStatus('')}>
      <section className={styles.promptDock} aria-label="Image generation prompt">
        <div className={styles.promptDockCopy}>
          <div className={styles.promptDockMeta}>
            <span className={styles.promptDockLabel}>Image brief</span>
            <span className={styles.promptDockSpec}>{plan.layers} {plan.layers === 1 ? 'plane' : 'planes'}</span>
            <span className={styles.promptDockSpec}>{deliveryFileCount} {deliveryFileCount === 1 ? 'file' : 'files'}</span>
            <span className={styles.promptDockSpec}>1000 × 1400 px</span>
            <span className={styles.promptDockSpec}>5:7</span>
          </div>
          <strong>Start with a prompt built for this card</strong>
          <p>Your class, scene and depth choices are built in. Copy now or add details below; missing essentials stay in the prompt.</p>
        </div>
        <div className={styles.promptDockAction}>
          <button type="button" className="button button-primary" onClick={() => void copyBrief()}>Copy art prompt</button>
          <small role="status" aria-live="polite">{copyStatus || 'The prompt updates with your choices'}</small>
        </div>
      </section>
      <CardClassPicker
        fieldKey="class"
        label="Which class and frame should guide the artwork?"
        emptyChoiceHint="Choose a class tier or mark this card independent"
        hint="Choose the family and tier for this card. Veyr is only a visual example."
        roots={classRoots}
        value={classChoice}
        selectedClass={selectedClass ?? classOptions.find(option => option.id === classChoice) ?? null}
        suggestedRootSlot={suggestedRootSlot}
        catalogState={classCatalogState}
        onRetryRoots={onRetryClassCatalog}
        disabled={classChoiceLocked}
        onChoose={choice => {
          onClassSelected?.(choice);
          onClassChoiceChange(choice?.id ?? 'independent');
        }}
      />
      <section className={styles.briefPlanPicker} aria-labelledby="plane-plan-heading">
        <header className={styles.briefPlanHeading}>
          <div><span>Depth &amp; composition</span><strong id="plane-plan-heading">Choose the artwork depth</strong><small>More layers create richer parallax. You can tune each layer later.</small></div>
          <span>{planeCount} {planeCount === 1 ? 'layer' : 'layers'}</span>
        </header>
        <div className={styles.briefPlanChoices} role="group" aria-label="Artwork depth plan">
        {scenePlans.map(({ layers, label, detail }) => <button key={layers} type="button" aria-pressed={planeCount === layers}
          className={styles.briefPlan} onClick={() => { onPlaneCountChange(layers); setCopyStatus(''); }}>
          <span className={styles.briefPlanVisual} data-count={layers} aria-hidden="true">
            <ArtworkDepthPlanPreview layers={layers} selected={planeCount === layers} />
            <b>{layers}</b>
          </span>
          <span className={styles.briefPlanCopy}><strong>{label}</strong><small>{detail}</small></span>
        </button>)}
        <div className={styles.expandedPlanePlan} data-selected={planeCount > 4}>
          <button type="button" className={styles.briefPlan} aria-pressed={planeCount > 4}
            onClick={() => { onPlaneCountChange(Math.max(5, planeCount)); setCopyStatus(''); }}>
            <span className={styles.briefPlanVisual} data-count={5} aria-hidden="true">
              <ArtworkDepthPlanPreview layers={Math.max(5, planeCount)} selected={planeCount > 4} />
              <b>{planeCount > 4 ? planeCount : '+'}</b>
            </span>
            <span className={styles.briefPlanCopy}><strong>Expanded depth stack</strong><small>5–11 named planes for finer control</small></span>
          </button>
          {planeCount > 4 && <div className={styles.expandedPlaneStepper} aria-label="Expanded stack size">
            <button type="button" aria-label="Remove one depth layer" disabled={planeCount <= 5}
              onClick={() => { onPlaneCountChange(Math.max(5, planeCount - 1)); setCopyStatus(''); }}>−</button>
            <span>{planeCount} / 11 layers</span>
            <button type="button" aria-label="Add one depth layer" disabled={planeCount >= 11}
              onClick={() => { onPlaneCountChange(Math.min(11, planeCount + 1)); setCopyStatus(''); }}>＋</button>
          </div>}
        </div>
      </div>
      </section>
      <section className={styles.briefReadiness} data-ready={directionIsReady} aria-label="Art direction readiness">
        <div className={styles.briefReadinessHeading}>
          <div><span>{directionIsReady ? 'Brief complete' : 'Brief checklist'}</span><strong>{directionIsReady ? 'Ready to generate' : 'Four choices shape the prompt'}</strong></div>
          <span className={styles.briefReadinessCount}>{readyDirectionItems}<i>/</i>{directionChecklist.length}</span>
        </div>
        <progress value={readyDirectionItems} max={directionChecklist.length} aria-label="Art direction essentials complete" />
        <ul className={styles.briefChecklist} aria-label="Art direction essentials">
          {directionChecklist.map((item, index) => <li key={item.id} data-ready={item.ready} data-actionable={!item.ready || undefined}>
            <span aria-hidden="true">{item.ready ? '✓' : String(index + 1).padStart(2, '0')}</span>
            {item.ready ? <span className={styles.briefChecklistLabel}>{item.label}</span> : <button type="button" className={styles.briefChecklistAction} onClick={() => focusDirectionField(item.id)} aria-label={`Go to ${item.label}`}>
              {item.label}<span aria-hidden="true">↗</span>
            </button>}
            <span className={styles.briefChecklistState}>{item.ready ? 'Complete' : 'Needs input'}</span>
          </li>)}
        </ul>
        <small>{directionIsReady
          ? 'Your class, scene, subject and foreground are ready. You can still refine the prompt.'
          : 'Choose a pending item to jump straight to its field. The copied prompt will ask about anything left open.'}</small>
      </section>
      <ArtBriefProductionMap layers={plan.ids} fileCount={deliveryFileCount} />
      <section className={styles.briefDirection} aria-labelledby="brief-direction-title">
        <header className={styles.briefSectionHeading}>
          <div><span>Written by you</span><h5 id="brief-direction-title">Describe the moment</h5><p>Set the scene and the focal read. The Studio carries your direction into the image prompt.</p></div>
          <small>Author direction</small>
        </header>
        <div className={styles.briefDirectionFields}>
          <div className={styles.briefNarrativeColumn}>
            <label className={`${sharedStyles.field} ${styles.briefAuthorField}`}><span id={sceneLabelId}><i aria-hidden="true">01</i>Scene moment</span>
              <textarea data-art-brief-field="scene" aria-labelledby={sceneLabelId} rows={3} maxLength={artBriefLimits.scene} value={scene} onChange={event => onDirectionChange({ scene: event.target.value })} placeholder="Ex.: A scout raises a lantern as fog opens across the ravine…" />
              <small>Describe the action, place and atmosphere you want the image to capture.</small>
            </label>
            <label className={`${sharedStyles.field} ${styles.briefAuthorField}`}><span><i aria-hidden="true">02</i>Focal subject and placement</span>
              <input data-art-brief-field="subject" maxLength={artBriefLimits.subject} value={subject} onChange={event => onDirectionChange({ subject: event.target.value })} placeholder="Ex.: face and sword hand, in the upper center" />
              <small>Anchor the composition around one readable subject and its position.</small>
            </label>
          </div>
          <div className={styles.briefForegroundCard}>
            <div className={styles.briefForegroundHead}><span>03 · Foreground</span><small>Separate front plane</small></div>
            <ForegroundDirectionField fieldKey={hasForegroundPlane ? 'foreground' : 'foreground-plan'} value={gesture} hasForegroundPlane={hasForegroundPlane}
              breakoutEnabled={sceneSettings.front?.breakout ?? false}
              breakoutIntent={foregroundBreakoutIntent}
              onAddForegroundPlane={() => onPlaneCountChange(Math.max(3, planeCount))}
              onDescriptionChange={value => onDirectionChange({ gesture: value })}
              onBreakoutChange={onForegroundBreakoutChange} />
          </div>
          {activeExtraPlanes.length > 0 && <fieldset className={`${styles.extraPlaneBrief} ${styles.briefFieldWide}`}>
            <legend>Name each extra depth layer</legend>
            <p>Describe one subject per layer so the image model keeps the cutouts separate and in the right depth order.</p>
            {activeExtraPlanes.map(({ id }) => {
              const planeIndex = Number(id.slice(-2)) - 5;
              const planeNumber = planeIndex + 5;
              return <label className={sharedStyles.field} key={id}>
                <span>Layer {String(planeNumber).padStart(2, '0')}</span>
                <input data-art-brief-field={id} maxLength={extraPlaneNameLimit} value={extraPlaneNames[planeIndex] ?? ''}
                  onChange={event => {
                    const names = Array.from({ length: Math.max(extraPlaneNames.length, planeIndex + 1) }, (_, index) => extraPlaneNames[index] ?? '');
                    names[planeIndex] = event.target.value;
                    onDirectionChange({ extraPlaneNames: names });
                  }}
                  placeholder={planeNumber === 5 ? 'Ex.: a cape fragment close to the camera' : 'Ex.: the trailing sash between subject and background'} />
              </label>;
            })}
          </fieldset>}
        </div>
      </section>
      <details className={styles.briefTreatmentDisclosure} open={treatmentExpanded} onToggle={event => setTreatmentExpanded(event.currentTarget.open)} aria-label="Optional palette and foil direction">
        <summary className={styles.briefTreatmentSummary}>
          <span className={styles.briefTreatmentSummaryCopy}>
            <span>Optional art direction</span>
            <strong>Palette &amp; foil focus</strong>
            <small>{[palette.trim() && 'Palette added', finishFocus.trim() && 'Foil target added'].filter(Boolean).join(' · ') || 'Set the color mood or mark a detail for foil.'}</small>
          </span>
          <span className={styles.briefTreatmentChevron} aria-hidden="true" />
        </summary>
        <div className={styles.briefTreatment}>
          <p className={styles.briefTreatmentNote}>Palette guides the painting. Foil coverage stays a separate in-game effect.</p>
          <div className={styles.briefTreatmentFields}>
            <label className={sharedStyles.field}><span>Palette and art style</span>
              <input maxLength={artBriefLimits.palette} value={palette} onChange={event => onDirectionChange({ palette: event.target.value })} placeholder="Ex.: violet lacquer, warm lantern light and cool blue rain" />
              <small>Guides the illustration itself; it does not set the card frame colors.</small>
            </label>
            <label className={sharedStyles.field}><span>Which detail should catch the finish?</span>
              <input maxLength={artBriefLimits.finishFocus} value={finishFocus} onChange={event => onDirectionChange({ finishFocus: event.target.value })} placeholder="Ex.: bronze reflections on the blade and guard only" />
              <small>Target detail for the Studio’s separate foil or glow coverage.</small>
            </label>
          </div>
        </div>
      </details>
      <details className={styles.assetPack} aria-label="Art asset delivery kit">
        <summary className={styles.assetPackHead}>
          <span className={styles.assetPackGlyph} aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M5 9.5 16 4l11 5.5-11 5.7L5 9.5Z" />
              <path d="m5 15.5 11 5.7 11-5.7M5 21.5l11 5.7 11-5.7" />
              <path d="M16 9v16" />
            </svg>
          </span>
          <span className={styles.assetPackCopy}>
            <span>Image kit · {plan.layers} {plan.layers === 1 ? 'plane' : 'planes'}</span>
            <strong>Files for your image model</strong>
            <small>{deliveryFileCount} {deliveryFileCount === 1 ? 'file' : 'files'}{finishFocus.trim() ? ' + optional mask' : ''} · 1000 × 1400 px · 5:7 portrait</small>
          </span>
          <span className={styles.assetPackChevron} aria-hidden="true" />
        </summary>
        <div className={styles.assetPackContent}>
          <ol className={styles.assetPackList} aria-label="Files to request from the image generator">
            {plan.files.map((file, index) => <li key={file.plane}>
              <span className={styles.assetOrder}>{String(index + 1).padStart(2, '0')}</span>
              <div><strong>{file.filename}</strong><small>{file.content}</small></div>
              <span className={styles.assetFormat}>{file.expectedAlpha === 'opaque' ? 'PNG · opaque' : 'PNG · alpha'}</span>
            </li>)}
            {plan.layers > 1 && <li>
              <span className={styles.assetOrder}>{String(plan.files.length + 1).padStart(2, '0')}</span>
              <div><strong>composition-proof.png</strong><small>Flattened proof to check the alignment before upload.</small></div>
              <span className={styles.assetFormat}>PNG · review</span>
            </li>}
            {finishFocus.trim() && <li className={styles.assetOptional}>
              <span className={styles.assetOrder}>+</span>
              <div><strong>Localized coverage mask</strong><small>Only needed when the finish covers a smaller area than its source plane.</small></div>
              <span className={styles.assetFormat}>PNG · mask</span>
            </li>}
          </ol>
          <p className={styles.assetPackSpec}><strong>Every plane</strong><span>Same crop &amp; scale</span><span>Transparent PNG cutouts</span></p>
          {(selectedEffects.length > 0 || frameFoil || particlePlanes.length > 0) && <ul className={styles.assetPackNotes}>
            {selectedEffects.flatMap(effect => effect.authorInputs.map((input, index) => <li key={`${effect.id}-${index}`}>{effect.label}: {input}</li>))}
            {frameFoil && <li>The game frame supplies its own foil mask; do not export another one.</li>}
            {particlePlanes.length > 0 && <li>Living Flair is generated by the game. Spirit motes are the only active particle shape; other particle styles are on standby for redesign.</li>}
          </ul>}
        </div>
      </details>
      <details ref={promptDisclosureRef} className={styles.generatedBrief}>
        <summary>Inspect the full prompt and project references</summary>
        <textarea ref={promptFieldRef} aria-label="Full image-generation prompt" readOnly rows={14} value={brief} onFocus={event => event.currentTarget.select()} />
      </details>
    </div>
  </section>;
}

function focusDirectionField(fieldId: string) {
  const field = Array.from(document.querySelectorAll<HTMLElement>('[data-art-brief-field]'))
    .find(element => element.dataset.artBriefField === fieldId);
  const control = fieldId === 'class'
    ? field?.querySelector<HTMLElement>('button[aria-haspopup="dialog"]')
    : field;
  if (!control) return;
  control.scrollIntoView({
    block: 'center',
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  });
  requestAnimationFrame(() => control.focus({ preventScroll: true }));
}
