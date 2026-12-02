import { useMemo, useState } from 'react';
import { cardMasks } from '../../../shared/card-masks.js';
import { cardEffectEngineNotes, cardEffectSupportsPlane } from '../../../shared/card-effects.js';
import { foilOptions, foilPresets, sceneMediaUrl, type SceneFoil } from './card-scene';
import { ArtworkPlanePreview } from './ArtworkPlanePreview';
import { MediaUploadField } from '../../ui/MediaUploadField';
import styles from './cards.module.css';
import catalogStyles from './CardEffectsCatalog.module.css';

type Pass = {
  maskPath: string | null;
  phasePath?: string | null;
  intensity: number;
  tone?: 'tier' | 'bronze' | 'silver' | 'gold';
  shadowColor?: string;
  shadowBlur?: number;
  shadowDistance?: number;
  shadowAngle?: number;
};
type LinkedMask = { path: string; label: string };
type AvailableMask = { path: string; label: string; group: string; suggested?: boolean };

function unitySupportLabel(support: string | undefined) {
  if (support === 'prototype') return 'Unity prototype';
  if (support === 'partial') return 'Unity partial';
  return 'Unity pending';
}

function catalogReviewLabel(status: string | undefined) {
  if (status === 'approved') return 'Approved';
  if (status === 'unavailable') return 'Unavailable';
  return 'Experimental';
}

const effectPlaneLabels: Record<string, string> = {
  back: 'Background', smoke: 'Atmosphere', mid: 'Subject', front: 'Foreground', custom: 'Extra planes',
};

function effectPlaneLabel(plane: string) {
  return effectPlaneLabels[plane] ?? plane;
}

export function CardEffectsStudio({
  target, targetLabel, passes, linkedMasks, disabled = false, previewOnly = false, onToggleEffect, onApplyPreset, onChooseMask, onChoosePhaseTexture, onIntensityChange, onToneChange, onPassChange, onUploadMask, onUploadingChange,
}: {
  target: string;
  targetLabel: string;
  passes: Partial<Record<SceneFoil, Pass>>;
  linkedMasks: LinkedMask[];
  disabled?: boolean;
  previewOnly?: boolean;
  onToggleEffect: (effect: SceneFoil) => void;
  onApplyPreset: (effects: readonly SceneFoil[], tone?: Pass['tone']) => void;
  onChooseMask: (effect: SceneFoil, path: string | null) => void;
  onChoosePhaseTexture: (effect: SceneFoil, path: string) => void;
  onIntensityChange: (effect: SceneFoil, intensity: number) => void;
  onToneChange: (effect: SceneFoil, tone: 'tier' | 'bronze' | 'silver' | 'gold') => void;
  onPassChange: (effect: SceneFoil, patch: Partial<Pass>) => void;
  onUploadMask: (effect: SceneFoil, path: string) => void;
  onUploadingChange: (effect: SceneFoil, active: boolean) => void;
}) {
  const [category, setCategory] = useState('All');
  const [combineEffects, setCombineEffects] = useState(true);
  const [focusedEffect, setFocusedEffect] = useState<SceneFoil | null>(null);
  const availableIds = new Set(foilOptions.filter(effect => cardEffectSupportsPlane(effect, target)).map(effect => effect.id));
  const targetEffects = foilOptions.filter(effect => availableIds.has(effect.id) || passes[effect.id]);
  const targetPresets = foilPresets.filter(preset => preset.effects.every(id => availableIds.has(id)));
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
  const selectedEffectOtherTargets = selectedEffect?.allowedTargets
    .filter(plane => plane !== selectedEffect.defaultTarget)
    .map(effectPlaneLabel) ?? [];
  const selectedEffectAllowedTargets = selectedEffect?.allowedTargets.map(effectPlaneLabel) ?? [];
  const activeIds = new Set(activeEffects.map(effect => effect.id));
  const appliedPreset = foilPresets.find(preset => preset.effects.length === activeIds.size && preset.effects.every(effect => activeIds.has(effect))
    && (!preset.tone || passes.metallic?.tone === preset.tone));
  const suggestedMaskId = selectedEffect?.defaultMaskId ?? null;
  const availableMasks = useMemo(() => {
    const masks: AvailableMask[] = cardMasks.map(mask => ({
      path: mask.path, label: mask.label, group: mask.group, suggested: mask.id === suggestedMaskId,
    }));
    for (const mask of linkedMasks) {
      if (!masks.some(option => option.path === mask.path)) masks.push({ ...mask, group: 'This card' });
    }
    if (selectedPass?.maskPath && !masks.some(mask => mask.path === selectedPass.maskPath)) {
      masks.unshift({ path: selectedPass.maskPath, label: 'Uploaded mask', group: 'Author mask' });
    }
    return masks.sort((a, b) => Number(Boolean(b.suggested)) - Number(Boolean(a.suggested)));
  }, [linkedMasks, selectedPass?.maskPath, suggestedMaskId]);
  const suggestedMaskLabel = availableMasks.find(mask => mask.suggested)?.label;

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
          onClick={() => { onApplyPreset(preset.effects as readonly SceneFoil[], preset.tone as Pass['tone']); setFocusedEffect(preset.effects[0] as SceneFoil ?? null); }} disabled={disabled}>
          <span className={catalogStyles.presetGlyph} data-preset={preset.id} aria-hidden="true"><i /><i /><i /></span>
          <span className={catalogStyles.presetCopy}><strong>{preset.label}</strong><small>{preset.summary}</small><small className={catalogStyles.presetState}>{appliedPreset?.id === preset.id
            ? previewOnly ? 'In proof · not applied' : 'Applied to this plane'
            : 'Click to preview'}</small></span>
        </button>)}
      </div> : <p className={catalogStyles.emptyLooks}>No quick looks include this target yet. Build a finish below.</p>}
    </section>

    <section className={catalogStyles.catalogSection} aria-labelledby="individual-finishes-title">
      <header className={catalogStyles.sectionHeading}>
        <div><h5 id="individual-finishes-title">Individual finishes</h5><p>Choose a material, light or depth pass for {targetLabel}.</p></div>
        <span className={catalogStyles.sectionCount}>{targetEffects.length} available</span>
      </header>
      <div className={styles.effectMode} role="group" aria-label="How individual finishes behave">
        <button type="button" aria-pressed={combineEffects} onClick={() => setCombineEffects(true)}>Add a layer</button>
        <button type="button" aria-pressed={!combineEffects} onClick={() => setCombineEffects(false)}>Replace stack</button>
        <span>{combineEffects
          ? 'New finishes keep the other layers on this target.'
          : 'Choosing a new finish clears every other layer on this target.'}</span>
      </div>
      <div className={catalogStyles.effectCategories} aria-label="Filter effects">
        {categories.map(value => <button key={value} type="button" aria-pressed={category === value}
          className={catalogStyles.effectCategory} aria-label={`${value}: ${value === 'All' ? targetEffects.length : categoryCounts.get(value) ?? 0} finishes`}
          onClick={() => setCategory(value)}><span>{value}</span><small>{value === 'All' ? targetEffects.length : categoryCounts.get(value) ?? 0}</small></button>)}
      </div>

      <div className={catalogStyles.effectGrid} aria-label="Available card effects">
        {visibleEffects.map(effect => {
          const active = Boolean(passes[effect.id]);
          const focused = selectedId === effect.id;
          const unitySupport = effect.availability?.unity ?? 'pending';
          const reviewStatus = effect.status ?? 'experimental';
          return <div key={effect.id} className={catalogStyles.effectTile} data-active={active} data-focused={focused}>
            <button type="button" className={catalogStyles.effectTileSelect} aria-pressed={active}
              aria-label={`${effect.label}, ${effect.category}; visual review: ${catalogReviewLabel(reviewStatus)}; Unity support: ${unitySupportLabel(unitySupport)}`}
              onClick={() => selectEffect(effect.id)} disabled={disabled}>
              <span className={catalogStyles.effectSwatch} data-effect-swatch={effect.id} aria-hidden="true"><i /><i /><i /></span>
              <span className={catalogStyles.effectTileCopy}><strong>{effect.label}</strong><small>{effect.category}</small>
                {(reviewStatus !== 'experimental' || unitySupport !== 'pending') && <span className={catalogStyles.effectStatusRow}>
                  {reviewStatus !== 'experimental' && <small className={catalogStyles.effectReviewStatus} data-review={reviewStatus}>{catalogReviewLabel(reviewStatus)}</small>}
                  {unitySupport !== 'pending' && <small className={catalogStyles.effectSupportStatus} data-support={unitySupport}>{unitySupportLabel(unitySupport)}</small>}
                </span>}
              </span>
              <span className={catalogStyles.effectState} aria-hidden="true">{active ? '✓' : '+'}</span>
            </button>
            {active && <button type="button" className={catalogStyles.effectTileRemove} aria-label={`Remove ${effect.label} from this plane`}
              onClick={() => removeEffect(effect.id)} disabled={disabled}>×</button>}
          </div>;
        })}
      </div>
    </section>

    {selectedEffect && selectedPass && selectedId && <section className={catalogStyles.effectBinding} aria-labelledby="effect-binding-title">
      <div className={catalogStyles.effectBindingHead}>
        <div><span className="eyebrow">LIVE PREVIEW · THIS PLANE</span><h5 id="effect-binding-title">{selectedEffect.label}</h5></div>
        <button type="button" className={catalogStyles.removeEffect} onClick={() => removeEffect(selectedId)} disabled={disabled}>Remove</button>
      </div>
      <p>{selectedEffect.summary}</p>
      <div className={catalogStyles.effectPlacement} aria-label="Effect placement">
        <div><small>Suggested layer</small><strong>{effectPlaneLabel(selectedEffect.defaultTarget)}</strong></div>
        <div><small>Also allowed on</small><strong>{selectedEffectOtherTargets.length ? selectedEffectOtherTargets.join(' · ') : 'This layer only'}</strong></div>
      </div>
      {effectControlsLocked && <p role="note">This saved finish isn’t supported on {targetLabel}. Its settings are locked. Remove it here, then reapply it on {selectedEffectAllowedTargets.join(' · ')}.</p>}
      <details className={styles.engineNotes}>
        <summary><strong>Availability in game</strong><small>{selectedEffect.runtime.web} · Catalog: {catalogReviewLabel(selectedEffect.status)} · {unitySupportLabel(selectedEffect.availability?.unity)}</small></summary>
        <p>{selectedEffect.runtime.collection}</p>
        <p>{selectedEffect.runtime.unity}</p>
      </details>
      {Boolean(selectedEffect.referenceFamilies?.length) && <p className={catalogStyles.effectReferenceLine}>
        Style lineage <span>{selectedEffect.referenceFamilies?.join(' · ')}</span>
      </p>}
      {selectedId === 'metallic' && <fieldset className={catalogStyles.metalTonePicker} disabled={disabled || effectControlsLocked}>
        <legend>Metal tone</legend>
        <div className={catalogStyles.metalToneGrid}>
          {([
            ['tier', 'Match card tier'], ['bronze', 'Bronze'], ['silver', 'Silver'], ['gold', 'Gold'],
          ] as const).map(([tone, label]) => <button key={tone} type="button" className={catalogStyles.metalToneTile}
            data-tone={tone} aria-pressed={(selectedPass.tone ?? 'tier') === tone} onClick={() => onToneChange(selectedId, tone)}>
            <i aria-hidden="true" /><span>{label}</span>
          </button>)}
        </div>
      </fieldset>}
      <label className={catalogStyles.intensityControl}>
        <span>Intensity <output>{selectedPass.intensity}%</output></span>
        <input type="range" min="0" max="100" value={selectedPass.intensity}
          onChange={event => onIntensityChange(selectedId, Number(event.currentTarget.value))} disabled={disabled || effectControlsLocked}
          aria-label={selectedEffect.label + ' intensity'} />
      </label>
      {selectedId === 'phase' && <div className={catalogStyles.phaseTextureInput}>
        <div><strong>Holo phase texture</strong><small>A tileable material map. It controls the foil pattern, not where the foil appears.</small></div>
        {selectedPass.phasePath && <img src={sceneMediaUrl(selectedPass.phasePath) ?? undefined} alt="Current holo phase texture" loading="lazy" />}
        <MediaUploadField id="card-effect-phase-texture" label="Import phase texture" hint="Upload a small tileable texture; grayscale works best for interference." accept="image/png,image/webp"
          value={selectedPass.phasePath ?? ''} onChange={path => onChoosePhaseTexture(selectedId, path)}
          onUploadingChange={active => onUploadingChange(selectedId + '-phase', active)} disabled={disabled || effectControlsLocked} />
      </div>}
      {selectedId === 'shadow' ? <fieldset className={catalogStyles.shadowControls} disabled={disabled || effectControlsLocked}>
        <legend>Cutout shadow</legend>
        <label className={catalogStyles.shadowColorControl}><span>Shadow tint</span><input type="color" value={selectedPass.shadowColor ?? '#17111f'}
          onChange={event => onPassChange(selectedId, { shadowColor: event.currentTarget.value })} /></label>
        {([
          ['shadowBlur', 'Softness', 0, 24], ['shadowDistance', 'Distance', 0, 24], ['shadowAngle', 'Direction', 0, 359],
        ] as const).map(([key, label, min, max]) => <label className={catalogStyles.intensityControl} key={key}>
          <span>{label}<output>{selectedPass[key] ?? (key === 'shadowBlur' ? 9 : key === 'shadowDistance' ? 8 : 135)}{key === 'shadowAngle' ? '°' : key === 'shadowDistance' ? 'px' : 'px'}</output></span>
          <input type="range" min={min} max={max} value={selectedPass[key] ?? (key === 'shadowBlur' ? 9 : key === 'shadowDistance' ? 8 : 135)}
            onChange={event => onPassChange(selectedId, { [key]: Number(event.currentTarget.value) })} aria-label={label} />
        </label>)}
        <p className={catalogStyles.authorMaskNeeded}>Follows the alpha of this plane. No extra mask upload needed.</p>
      </fieldset> : <>
        <div className={catalogStyles.maskGalleryHead}><strong>{selectedId === 'reverse-field' ? 'Protect an area (optional)' : 'Limit the effect (optional)'}</strong><small>Only affects {targetLabel}. Tiles show alpha on transparency; imported masks must align to this artwork plane.</small></div>
        {suggestedMaskLabel && <p className={catalogStyles.maskRecommendation}>Suggested for {selectedEffect.label}: <strong>{suggestedMaskLabel}</strong>. Other catalog shapes remain available.</p>}
        {!selectedPass.maskPath && <p className={catalogStyles.authorMaskNeeded} role="note">{selectedId === 'aura'
          ? 'The rim glow follows this image’s alpha and leaves its colors intact. Add a mask to confine the light further.'
          : selectedId === 'reverse-field' ? 'The reflection covers the whole plane. Choose a mask to protect that region from the foil.'
          : 'Showing on the whole transparent plane. Choose an artwork mask to keep the finish on a smaller detail.'}</p>}
        <div className={catalogStyles.maskGallery} aria-label={`${selectedEffect.label} masks`}>
          {availableMasks.map(mask => <button key={mask.path} type="button" className={catalogStyles.maskTile}
            aria-pressed={selectedPass.maskPath === mask.path} data-suggested={mask.suggested || undefined}
            onClick={() => onChooseMask(selectedId, mask.path)} disabled={disabled || effectControlsLocked}>
            <span className={catalogStyles.maskTileImage}><img src={sceneMediaUrl(mask.path) ?? undefined} alt="" loading="lazy" /></span>
            <span><strong>{mask.label}</strong><small>{mask.suggested ? 'Suggested · ' + mask.group : mask.group}</small></span>
          </button>)}
          <button type="button" className={`${catalogStyles.maskTile} ${catalogStyles.wholePlaneMask}`} aria-pressed={!selectedPass.maskPath}
            onClick={() => onChooseMask(selectedId, null)} disabled={disabled || effectControlsLocked}>
            <span className={catalogStyles.maskTileImage + ' ' + catalogStyles.noMask}><i>∅</i></span>
            <span><strong>Whole plane</strong><small>Use its PNG transparency</small></span>
          </button>
        </div>
        <MediaUploadField key={selectedId} id={`card-effect-${selectedId}-mask`} label="Import your mask" hint={selectedEffect.hint} artworkRole="mask"
          accept="image/png,image/webp" value={selectedPass.maskPath ?? ''} onChange={path => onUploadMask(selectedId, path)}
          onUploadingChange={active => onUploadingChange(selectedId, active)} disabled={disabled || effectControlsLocked} />
        {selectedPass.maskPath && !cardMasks.some(({ path }) => path === selectedPass.maskPath) &&
          <ArtworkPlanePreview key={selectedPass.maskPath} path={selectedPass.maskPath} cutout mask label={selectedEffect.label + ' mask'} />}
      </>}
    </section>}

    <div className={catalogStyles.effectDataLegend}>
      <span><i data-legend="catalog" /> Game catalog <small>CSS recipe</small></span>
      <span><i data-legend="author" /> Card author <small>Art plane + mask</small></span>
    </div>
    <details className={styles.engineNotes}>
      <summary><strong>Renderer index</strong><small>CSS recipes and advanced engine techniques</small></summary>
      <div className={catalogStyles.engineTechniqueGrid}>
        {cardEffectEngineNotes.map(note => <article key={note.id} className={catalogStyles.engineTechnique}>
          <span data-status={note.status.includes('WebGL') ? 'webgl' : 'live'}>{note.status}</span>
          <strong>{note.label}</strong><p>{note.summary}</p>
        </article>)}
      </div>
    </details>
  </section>;
}
