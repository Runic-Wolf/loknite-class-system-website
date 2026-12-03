import { useState } from 'react';
import { cardEffectEngineNotes, cardEffectSupportsPlane } from '../../../shared/card-effects.js';
import { foilOptions, foilPresets, type SceneFoil } from './card-scene';
import { CardEffectTuningPanel } from './CardEffectTuningPanel';
import { CardEffectSwatch } from './CardEffectSwatch';
import type { CardEffectPass, LinkedEffectMask } from './card-effects-studio-types';
import catalogStyles from './CardEffectsCatalog.module.css';

function catalogReviewLabel(status: string | undefined) {
  if (status === 'approved') return 'Approved';
  if (status === 'unavailable') return 'Unavailable';
  return 'Experimental';
}

export function CardEffectsStudio({
  target, targetLabel, passes, linkedMasks, disabled = false, previewOnly = false, onToggleEffect, onApplyPreset, onChooseMask, onChoosePhaseTexture, onIntensityChange, onToneChange, onPassChange, onUploadMask, onUploadingChange,
}: {
  target: string;
  targetLabel: string;
  passes: Partial<Record<SceneFoil, CardEffectPass>>;
  linkedMasks: LinkedEffectMask[];
  disabled?: boolean;
  previewOnly?: boolean;
  onToggleEffect: (effect: SceneFoil) => void;
  onApplyPreset: (effects: readonly SceneFoil[], tone?: CardEffectPass['tone']) => void;
  onChooseMask: (effect: SceneFoil, path: string | null) => void;
  onChoosePhaseTexture: (effect: SceneFoil, path: string) => void;
  onIntensityChange: (effect: SceneFoil, intensity: number) => void;
  onToneChange: (effect: SceneFoil, tone: 'tier' | 'bronze' | 'silver' | 'gold') => void;
  onPassChange: (effect: SceneFoil, patch: Partial<CardEffectPass>) => void;
  onUploadMask: (effect: SceneFoil, path: string) => void;
  onUploadingChange: (effect: SceneFoil, active: boolean) => void;
}) {
  const [category, setCategory] = useState('All');
  const [combineEffects, setCombineEffects] = useState(true);
  const [focusedEffect, setFocusedEffect] = useState<SceneFoil | null>(null);
  const availableIds = new Set(foilOptions.filter(effect => cardEffectSupportsPlane(effect, target)).map(effect => effect.id));
  const targetEffects = foilOptions.filter(effect => availableIds.has(effect.id) || passes[effect.id]);
  const targetPresets = foilPresets.filter(preset => preset.effects.every(id => availableIds.has(id)));
  const experimentalCount = targetEffects.filter(effect => (effect.status ?? 'experimental') === 'experimental').length;
  const categories = ['All', ...new Set(targetEffects.map(effect => effect.category))];
  const categoryCounts = new Map<string, number>();
  for (const effect of targetEffects) categoryCounts.set(effect.category, (categoryCounts.get(effect.category) ?? 0) + 1);
  const visibleEffects = category === 'All' || !categories.includes(category)
    ? targetEffects : targetEffects.filter(effect => effect.category === category);
  const activeEffects = foilOptions.filter(effect => passes[effect.id]);
  const selectedId = focusedEffect && passes[focusedEffect] ? focusedEffect : activeEffects[0]?.id ?? null;
  const selectedEffect = foilOptions.find(effect => effect.id === selectedId) ?? null;
  const selectedPass = selectedId ? passes[selectedId] : null;
  const effectControlsLocked = Boolean(selectedId && selectedPass && !availableIds.has(selectedId));
  const activeIds = new Set(activeEffects.map(effect => effect.id));
  const appliedPreset = foilPresets.find(preset => preset.effects.length === activeIds.size && preset.effects.every(effect => activeIds.has(effect))
    && (!preset.tone || passes.metallic?.tone === preset.tone));
  function selectEffect(effect: SceneFoil) {
    if (!passes[effect]) {
      if (combineEffects) onToggleEffect(effect);
      else onApplyPreset([effect]);
    }
    setFocusedEffect(effect);
  }

  function removeEffect(effect: SceneFoil) {
    if (passes[effect]) onToggleEffect(effect);
    setFocusedEffect(current => current === effect ? null : current);
  }

  return <section className={catalogStyles.effectsStudio} data-target={target} aria-labelledby="finish-catalog-title">
    <header className={catalogStyles.studioHeading}>
      <div className={catalogStyles.headingCopy}>
        <span className={catalogStyles.studioEyebrow}>CARD FINISHES</span>
        <h4 id="finish-catalog-title">{targetLabel} finishes</h4>
        <p className={catalogStyles.studioIntro}>Start with a coordinated look, or build the finish one layer at a time.</p>
      </div>
      <span className={catalogStyles.activeCount} data-active={activeEffects.length > 0}>
        <strong>{activeEffects.length}</strong><small>{activeEffects.length === 1 ? 'finish applied' : 'finishes applied'}</small>
      </span>
    </header>

    <section className={catalogStyles.catalogSection} aria-labelledby="quick-look-title">
      <header className={catalogStyles.sectionHeading}>
        <div><h5 id="quick-look-title">Quick looks</h5><p>Each look replaces the finish stack on {targetLabel}.</p></div>
        {targetPresets.length > 0 && <span className={catalogStyles.sectionCount}>{targetPresets.length} recipes</span>}
      </header>
      {targetPresets.length > 0 ? <div className={catalogStyles.presetRail} aria-label="Effect combinations">
        {targetPresets.map(preset => <button key={preset.id} type="button" className={catalogStyles.effectPreset}
          aria-pressed={appliedPreset?.id === preset.id} data-applied={appliedPreset?.id === preset.id}
          onClick={() => { onApplyPreset(preset.effects as readonly SceneFoil[], preset.tone as CardEffectPass['tone']); setFocusedEffect(preset.effects[0] as SceneFoil ?? null); }} disabled={disabled}>
          <CardEffectSwatch effect={preset.effects[0] ?? 'metallic'} tone={preset.tone} recipe={preset.id} />
          <span className={catalogStyles.presetCopy}><strong>{preset.label}</strong><small>{preset.summary}</small><small className={catalogStyles.presetState}>{appliedPreset?.id === preset.id
            ? previewOnly ? 'In proof · not applied' : 'Applied to this plane'
            : 'Ready to apply'}</small></span>
        </button>)}
      </div> : <p className={catalogStyles.emptyLooks}>No quick looks include this target yet. Build a finish below.</p>}
    </section>

    <section className={catalogStyles.catalogSection} aria-labelledby="individual-finishes-title">
      <header className={catalogStyles.sectionHeading}>
        <div><h5 id="individual-finishes-title">Individual finishes</h5><p>Choose a material, light or depth pass for {targetLabel}.</p></div>
        <div className={catalogStyles.sectionMarkers}>
          <span className={catalogStyles.sectionCount}>{targetEffects.length} available</span>
          {experimentalCount > 0 && <span className={catalogStyles.experimentalShelf}>
            <i aria-hidden="true" />Experimental · {experimentalCount}
          </span>}
        </div>
      </header>
      <div className={catalogStyles.stackMode} role="group" aria-label="How individual finishes behave">
        <span className={catalogStyles.stackModeLabel}>Build mode</span>
        <button type="button" aria-pressed={combineEffects} onClick={() => setCombineEffects(true)}>Add a layer</button>
        <button type="button" aria-pressed={!combineEffects} onClick={() => setCombineEffects(false)}>Replace stack</button>
        <span className={catalogStyles.stackModeHint} data-replace={!combineEffects || undefined}>{combineEffects
          ? 'Keep the finishes already on this layer.'
          : 'The next finish replaces the current stack on this layer.'}</span>
      </div>
      <div className={catalogStyles.effectCategories} aria-label="Filter effects">
        {categories.map(value => <button key={value} type="button" aria-pressed={category === value}
          className={catalogStyles.effectCategory} aria-label={`${value}: ${value === 'All' ? targetEffects.length : categoryCounts.get(value) ?? 0} finishes`}
          data-category={value.toLowerCase()}
          onClick={() => setCategory(value)}><span>{value}</span><small>{value === 'All' ? targetEffects.length : categoryCounts.get(value) ?? 0}</small></button>)}
      </div>

      <div className={catalogStyles.effectWorkbench} data-inspector={Boolean(selectedEffect && selectedPass)}>
        <div className={catalogStyles.effectGrid} aria-label="Available card effects">
          {visibleEffects.map(effect => {
            const active = Boolean(passes[effect.id]);
            const focused = selectedId === effect.id;
            const reviewStatus = effect.status ?? 'experimental';
            return <div key={effect.id} className={catalogStyles.effectTile} data-category={effect.category.toLowerCase()} data-active={active} data-focused={focused}>
              <button type="button" className={catalogStyles.effectTileSelect} aria-pressed={active}
                aria-label={`${effect.label}, ${effect.category}. ${effect.summary} ${catalogReviewLabel(reviewStatus)}, ${active ? 'applied' : 'add finish'}`}
                onClick={() => selectEffect(effect.id)} disabled={disabled}>
                <CardEffectSwatch effect={effect.id} />
                <span className={catalogStyles.effectTileCopy}><strong>{effect.label}</strong>
                  <span className={catalogStyles.effectStatusRow}>
                    <small>{effect.category}</small>
                    {reviewStatus !== 'experimental' && <small className={catalogStyles.effectReviewStatus} data-review={reviewStatus}>{catalogReviewLabel(reviewStatus)}</small>}
                  </span>
                  <small className={catalogStyles.effectSummary}>{effect.summary}</small>
                </span>
                <span className={catalogStyles.effectState} aria-hidden="true">{active ? '✓' : '+'}</span>
              </button>
              {active && <button type="button" className={catalogStyles.effectTileRemove} aria-label={`Remove ${effect.label} from this plane`}
                onClick={() => removeEffect(effect.id)} disabled={disabled}>×</button>}
            </div>;
          })}
        </div>
        {selectedEffect && selectedPass && selectedId && <CardEffectTuningPanel
          targetLabel={targetLabel}
          effect={selectedEffect}
          pass={selectedPass}
          linkedMasks={linkedMasks}
          disabled={disabled}
          previewOnly={previewOnly}
          locked={effectControlsLocked}
          onRemove={removeEffect}
          onChooseMask={onChooseMask}
          onChoosePhaseTexture={onChoosePhaseTexture}
          onIntensityChange={onIntensityChange}
          onToneChange={onToneChange}
          onPassChange={onPassChange}
          onUploadMask={onUploadMask}
          onUploadingChange={onUploadingChange}
        />}
      </div>
    </section>

    <details className={catalogStyles.technicalNotes}>
      <summary><strong>Technical notes</strong><small>Rendering recipes and engine support</small></summary>
      <div className={catalogStyles.engineTechniqueGrid}>
        {cardEffectEngineNotes.map(note => <article key={note.id} className={catalogStyles.engineTechnique}>
          <span data-status={note.status.includes('WebGL') ? 'webgl' : 'live'}>{note.status}</span>
          <strong>{note.label}</strong><p>{note.summary}</p>
        </article>)}
      </div>
    </details>
  </section>;
}
