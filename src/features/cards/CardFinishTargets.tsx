import { foilOptions, layerFoilPasses, type SceneLayer, type SceneSettings } from './card-scene';
import { cardParticleTextures, defaultCardParticleTexture } from '../../../shared/card-particles.js';
import styles from './CardFinishTargets.module.css';

export type FinishTargetScope = 'art' | 'frame' | 'flairs';
type TargetPlane = { id: SceneLayer; label: string };

export function CardFinishTargets({
  planes, settings, mageFullArt, scope, selectedLayer, onSelectFrame, onSelectPlane, onSelectFlairs,
}: {
  planes: readonly TargetPlane[];
  settings: SceneSettings;
  mageFullArt: boolean;
  scope: FinishTargetScope;
  selectedLayer: SceneLayer | null;
  onSelectFrame: () => void;
  onSelectPlane: (id: SceneLayer) => void;
  onSelectFlairs: () => void;
}) {
  const frameFinishCount = Number((settings.back?.frameFoil ?? 0) > 0) + Number(Boolean(settings.back?.framePetals));
  const frameEffectNames = [
    (settings.back?.frameFoil ?? 0) > 0 ? 'Frame foil' : '',
    settings.back?.framePetals ? 'Bushi petals' : '',
  ].filter(Boolean);
  const frameFinishSummary = summarizeNames(frameEffectNames, 'No effects yet');
  const activeParticlePlanes = planes.filter(({ id }) => settings[id]?.particles);
  const activeParticlePlaneCount = activeParticlePlanes.length;
  const arcaneCirclesActive = mageFullArt && (settings.back?.arcaneFlairSpeed ?? 0) > 0;
  const focusLayerId = settings.back?.focusLayer ?? 'mid';
  const focusLayerLabel = planes.find(plane => plane.id === focusLayerId)?.label ?? 'focus plane';
  const activeFlairCount = activeParticlePlaneCount + Number(arcaneCirclesActive);
  const activeParticleNames = [...new Set(activeParticlePlanes.map(({ id }) => {
    return particleTextureLabel(settings[id]?.particleTexture);
  }))];
  const flairNames = [
    ...(arcaneCirclesActive ? ['Arcane circles'] : []),
    ...activeParticleNames,
  ];
  const flairSummary = flairNames.length
    ? `${summarizeNames(flairNames, '')}${activeParticlePlaneCount ? ` · ${activeParticlePlaneCount} plane${activeParticlePlaneCount === 1 ? '' : 's'}` : ''}`
    : 'No motion yet';
  const fullFlairSummary = [
    ...(arcaneCirclesActive ? ['Arcane circles'] : []),
    ...activeParticlePlanes.map(({ id }) => {
      return `${particleTextureLabel(settings[id]?.particleTexture)} on ${planes.find(plane => plane.id === id)?.label ?? id}`;
    }),
  ].join(', ') || 'No motion yet';

  function finishNamesFor(layer: SceneLayer) {
    const layerSettings = settings[layer];
    if (!layerSettings) return [];
    return Object.keys(layerFoilPasses(layerSettings)).map(id => foilOptions.find(effect => effect.id === id)?.label ?? id);
  }

  function compositionLinkFor(layer: SceneLayer) {
    const layerSettings = settings[layer];
    if (layer === focusLayerId) return 'Parallax focus · stays still';
    if (!layerSettings?.breakout) return '';
    const relation = layerSettings.followFocusPlane === false
      ? 'Frame breakout · independent framing'
      : `Frame breakout · follows ${focusLayerLabel} zoom`;
    return layerSettings.inheritFocusAura ? `${relation} · aura linked` : relation;
  }

  return <div className={styles.finishTargets} role="group" aria-label="Finish target">
    <button type="button" aria-pressed={scope === 'frame'} data-active={frameFinishCount > 0}
      aria-label={`Frame, ${frameFinishSummary}`} onClick={onSelectFrame}>
      <span className={styles.finishTargetCopy}><strong>Frame</strong><small>{frameFinishSummary}</small></span>
      <span className={styles.finishTargetCount} aria-hidden="true">{frameFinishCount}</span>
    </button>
    {planes.map(({ id, label }) => {
      const names = finishNamesFor(id);
      const count = names.length;
      const summary = summarizeNames(names, 'No finishes yet');
      const compositionLink = compositionLinkFor(id);
      return <button key={id} type="button" data-active={count > 0}
        aria-pressed={scope === 'art' && selectedLayer === id}
        aria-label={`${label}, ${count ? `${count} active finish${count === 1 ? '' : 'es'}: ${names.join(', ')}` : summary}${compositionLink ? `, ${compositionLink}` : ''}`}
        onClick={() => onSelectPlane(id)}>
        <span className={styles.finishTargetCopy}><strong>{label}</strong><small>{summary}</small>
          {compositionLink && <small className={styles.finishTargetRelationship}>{compositionLink}</small>}
        </span>
        <span className={styles.finishTargetCount} aria-hidden="true">{count}</span>
      </button>;
    })}
    {(planes.length > 1 || mageFullArt) && <button type="button" data-active={activeFlairCount > 0}
      aria-pressed={scope === 'flairs'} aria-label={`Living Flairs, ${fullFlairSummary}`} onClick={onSelectFlairs}>
      <span className={styles.finishTargetCopy}><strong>Living Flairs</strong><small>{flairSummary}</small></span>
      <span className={styles.finishTargetCount} aria-hidden="true">{activeFlairCount}</span>
    </button>}
  </div>;
}

function summarizeNames(names: string[], emptyLabel: string) {
  if (!names.length) return emptyLabel;
  const visible = names.slice(0, 2).join(' · ');
  return names.length > 2 ? `${visible} +${names.length - 2}` : visible;
}

function particleTextureLabel(textureId: string | undefined) {
  const resolvedId = textureId ?? defaultCardParticleTexture;
  return cardParticleTextures.find(texture => texture.id === resolvedId)?.label ?? 'Sakura petals';
}
