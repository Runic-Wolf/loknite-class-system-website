import { useMemo } from 'react';
import { cardMasks } from '../../../shared/card-masks.js';
import { foilOptions, sceneMediaUrl, type SceneFoil } from './card-scene';
import type { CardEffectPass, LinkedEffectMask } from './card-effects-studio-types';
import { CardEffectSwatch } from './CardEffectSwatch';
import { ArtworkPlanePreview } from './ArtworkPlanePreview';
import { MediaUploadField } from '../../ui/MediaUploadField';
import styles from './cards.module.css';
import catalogStyles from './CardEffectsCatalog.module.css';

type AvailableMask = LinkedEffectMask & { group: string; suggested?: boolean };
type Effect = typeof foilOptions[number];

function runtimeLabel(support: string | undefined) {
  if (support === 'prototype') return 'Unity prototype';
  if (support === 'partial') return 'Unity partial';
  return 'Unity pending';
}

function reviewLabel(status: string | undefined) {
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

export function CardEffectTuningPanel({
  targetLabel, effect, pass, linkedMasks, disabled, previewOnly, locked, onRemove, onChooseMask,
  onChoosePhaseTexture, onIntensityChange, onToneChange, onPassChange, onUploadMask, onUploadingChange,
}: {
  targetLabel: string;
  effect: Effect;
  pass: CardEffectPass;
  linkedMasks: LinkedEffectMask[];
  disabled: boolean;
  previewOnly: boolean;
  locked: boolean;
  onRemove: (effect: SceneFoil) => void;
  onChooseMask: (effect: SceneFoil, path: string | null) => void;
  onChoosePhaseTexture: (effect: SceneFoil, path: string) => void;
  onIntensityChange: (effect: SceneFoil, intensity: number) => void;
  onToneChange: (effect: SceneFoil, tone: 'tier' | 'bronze' | 'silver' | 'gold') => void;
  onPassChange: (effect: SceneFoil, patch: Partial<CardEffectPass>) => void;
  onUploadMask: (effect: SceneFoil, path: string) => void;
  onUploadingChange: (effect: SceneFoil, active: boolean) => void;
}) {
  const suggestedMaskId = effect.defaultMaskId ?? null;
  const availableMasks = useMemo(() => {
    const masks: AvailableMask[] = cardMasks.map(mask => ({
      path: mask.path, label: mask.label, group: mask.group, suggested: mask.id === suggestedMaskId,
    }));
    for (const mask of linkedMasks) {
      if (!masks.some(option => option.path === mask.path)) masks.push({ ...mask, group: 'This card' });
    }
    if (pass.maskPath && !masks.some(mask => mask.path === pass.maskPath)) {
      masks.unshift({ path: pass.maskPath, label: 'Uploaded mask', group: 'Author mask' });
    }
    return masks.sort((a, b) => Number(Boolean(b.suggested)) - Number(Boolean(a.suggested)));
  }, [linkedMasks, pass.maskPath, suggestedMaskId]);
  const suggestedMaskLabel = availableMasks.find(mask => mask.suggested)?.label;
  const selectedEffectOtherTargets = effect.allowedTargets
    .filter(plane => plane !== effect.defaultTarget)
    .map(effectPlaneLabel);
  const selectedEffectAllowedTargets = effect.allowedTargets.map(effectPlaneLabel);
  return <section className={catalogStyles.effectBinding} aria-labelledby="effect-binding-title">
    <div className={catalogStyles.effectBindingSpecimen}>
      <CardEffectSwatch effect={effect.id} featured />
      <div className={catalogStyles.effectBindingHead}>
        <div><span className={catalogStyles.effectBindingEyebrow}>TUNING THIS FINISH</span><h5 id="effect-binding-title">{effect.label}</h5></div>
        <button type="button" className={catalogStyles.removeEffect} onClick={() => onRemove(effect.id)} disabled={disabled}>Remove</button>
      </div>
    </div>
    <p>{effect.summary}</p>
    <div className={catalogStyles.effectPlacement} aria-label="Effect placement">
      <div><small>Suggested layer</small><strong>{effectPlaneLabel(effect.defaultTarget)}</strong></div>
      <div><small>Also allowed on</small><strong>{selectedEffectOtherTargets.length ? selectedEffectOtherTargets.join(' · ') : 'This layer only'}</strong></div>
    </div>
    {locked && <p role="note">This saved finish isn’t supported on {targetLabel}. Its settings are locked. Remove it here, then reapply it on {selectedEffectAllowedTargets.join(' · ')}.</p>}
    <details className={styles.engineNotes}>
      <summary><strong>Availability in game</strong><small>{effect.runtime.web} · Catalog: {reviewLabel(effect.status)} · {runtimeLabel(effect.availability?.unity)}</small></summary>
      <p>{effect.runtime.collection}</p>
      <p>{effect.runtime.unity}</p>
    </details>
    {Boolean(effect.referenceFamilies?.length) && <p className={catalogStyles.effectReferenceLine}>
      Style lineage <span>{effect.referenceFamilies?.join(' · ')}</span>
    </p>}
    {effect.id === 'metallic' && <fieldset className={catalogStyles.metalTonePicker} disabled={disabled || locked}>
      <legend>Metal tone</legend>
      <div className={catalogStyles.metalToneGrid}>
        {([
          ['tier', 'Match card tier'], ['bronze', 'Bronze'], ['silver', 'Silver'], ['gold', 'Gold'],
        ] as const).map(([tone, label]) => <button key={tone} type="button" className={catalogStyles.metalToneTile}
          data-tone={tone} aria-pressed={(pass.tone ?? 'tier') === tone} onClick={() => onToneChange(effect.id, tone)}>
          <i aria-hidden="true" /><span>{label}</span>
        </button>)}
      </div>
    </fieldset>}
    <label className={catalogStyles.intensityControl}>
      <span>Intensity <output>{pass.intensity}%</output></span>
      <input type="range" min="0" max="100" value={pass.intensity}
        onChange={event => onIntensityChange(effect.id, Number(event.currentTarget.value))} disabled={disabled || locked}
        aria-label={effect.label + ' intensity'} />
    </label>
    {effect.id === 'phase' && <div className={catalogStyles.phaseTextureInput}>
      <div><strong>Holo phase texture</strong><small>A tileable material map. It controls the foil pattern, not where the foil appears.</small></div>
      {pass.phasePath && <img src={sceneMediaUrl(pass.phasePath) ?? undefined} alt="Current holo phase texture" loading="lazy" />}
      <MediaUploadField id="card-effect-phase-texture" presentation="studio" label="Import phase texture" hint="Upload a small tileable texture; grayscale works best for interference." accept="image/png,image/webp"
        value={pass.phasePath ?? ''} onChange={path => onChoosePhaseTexture(effect.id, path)}
        onUploadingChange={active => onUploadingChange(effect.id + '-phase', active)} disabled={disabled || locked} />
    </div>}
    {effect.id === 'shadow' ? <fieldset className={catalogStyles.shadowControls} disabled={disabled || locked}>
      <legend>Cutout shadow</legend>
      <label className={catalogStyles.shadowColorControl}><span>Shadow tint</span><input type="color" value={pass.shadowColor ?? '#17111f'}
        onChange={event => onPassChange(effect.id, { shadowColor: event.currentTarget.value })} /></label>
      {([
        ['shadowBlur', 'Softness', 0, 24], ['shadowDistance', 'Distance', 0, 24], ['shadowAngle', 'Direction', 0, 359],
      ] as const).map(([key, label, min, max]) => <label className={catalogStyles.intensityControl} key={key}>
        <span>{label}<output>{pass[key] ?? (key === 'shadowBlur' ? 9 : key === 'shadowDistance' ? 8 : 135)}{key === 'shadowAngle' ? '°' : 'px'}</output></span>
        <input type="range" min={min} max={max} value={pass[key] ?? (key === 'shadowBlur' ? 9 : key === 'shadowDistance' ? 8 : 135)}
          onChange={event => onPassChange(effect.id, { [key]: Number(event.currentTarget.value) })} aria-label={label} />
      </label>)}
      <p className={catalogStyles.authorMaskNeeded}>Follows the alpha of this plane. No extra mask upload needed.</p>
    </fieldset> : <>
      <div className={catalogStyles.maskGalleryHead}><strong>{effect.id === 'reverse-field' ? 'Protect an area (optional)' : 'Limit the effect (optional)'}</strong><small>Only affects {targetLabel}. Tiles show alpha on transparency; imported masks must align to this artwork plane.</small></div>
      {suggestedMaskLabel && <p className={catalogStyles.maskRecommendation}>Suggested for {effect.label}: <strong>{suggestedMaskLabel}</strong>. Other catalog shapes remain available.</p>}
      {!pass.maskPath && <p className={catalogStyles.authorMaskNeeded} role="note">{effect.id === 'aura'
        ? 'The rim glow follows this image’s alpha and leaves its colors intact. Add a mask to confine the light further.'
        : effect.id === 'reverse-field' ? 'The reflection covers the whole plane. Choose a mask to protect that region from the foil.'
        : 'Showing on the whole transparent plane. Choose an artwork mask to keep the finish on a smaller detail.'}</p>}
      <div className={catalogStyles.maskGallery} aria-label={`${effect.label} masks`}>
        {availableMasks.map(mask => <button key={mask.path} type="button" className={catalogStyles.maskTile}
          aria-pressed={pass.maskPath === mask.path} data-suggested={mask.suggested || undefined}
          onClick={() => onChooseMask(effect.id, mask.path)} disabled={disabled || locked}>
          <span className={catalogStyles.maskTileImage}><img src={sceneMediaUrl(mask.path) ?? undefined} alt="" loading="lazy" /></span>
          <span><strong>{mask.label}</strong><small>{mask.suggested ? 'Suggested · ' + mask.group : mask.group}</small></span>
        </button>)}
        <button type="button" className={`${catalogStyles.maskTile} ${catalogStyles.wholePlaneMask}`} aria-pressed={!pass.maskPath}
          onClick={() => onChooseMask(effect.id, null)} disabled={disabled || locked}>
          <span className={catalogStyles.maskTileImage + ' ' + catalogStyles.noMask}><i>∅</i></span>
          <span><strong>Whole plane</strong><small>Use its PNG transparency</small></span>
        </button>
      </div>
      <MediaUploadField key={effect.id} id={`card-effect-${effect.id}-mask`} presentation="studio" label="Import your mask" hint={effect.hint} artworkRole="mask"
        accept="image/png,image/webp" value={pass.maskPath ?? ''} onChange={path => onUploadMask(effect.id, path)}
        onUploadingChange={active => onUploadingChange(effect.id, active)} disabled={disabled || locked} />
      {pass.maskPath && !cardMasks.some(({ path }) => path === pass.maskPath) &&
        <ArtworkPlanePreview key={pass.maskPath} path={pass.maskPath} cutout mask label={effect.label + ' mask'} />}
    </>}
    <div className={catalogStyles.finishSource}>
      <span><i data-source="collection" /><strong>Collection</strong><small>Reusable finish recipe</small></span>
      <span><i data-source="artwork" /><strong>This artwork</strong><small>Optional mask & texture</small></span>
    </div>
    {previewOnly && <p className={catalogStyles.proofNote} role="status">Preview only. Confirm the proof to save this finish.</p>}
  </section>;
}
