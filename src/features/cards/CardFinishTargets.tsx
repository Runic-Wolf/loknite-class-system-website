import { layerFoilPasses, type SceneLayer, type SceneSettings } from './card-scene';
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
  const frameFinishSummary = frameFinishCount === 0 ? 'No effects yet'
    : `${frameFinishCount} active effect${frameFinishCount === 1 ? '' : 's'}`;
  const activeParticlePlaneCount = planes.filter(({ id }) => settings[id]?.particles).length;
  const arcaneCirclesActive = mageFullArt && (settings.back?.arcaneFlairSpeed ?? 0) > 0;
  const activeFlairCount = activeParticlePlaneCount + Number(arcaneCirclesActive);
  const flairSummary = [
    arcaneCirclesActive ? 'Arcane circles' : '',
    activeParticlePlaneCount ? `${activeParticlePlaneCount} particle plane${activeParticlePlaneCount === 1 ? '' : 's'}` : '',
  ].filter(Boolean).join(' · ') || 'No motion yet';

  function finishCountFor(layer: SceneLayer) {
    const layerSettings = settings[layer];
    return layerSettings ? Object.keys(layerFoilPasses(layerSettings)).length : 0;
  }

  return <div className={styles.finishTargets} role="group" aria-label="Finish target">
    <button type="button" aria-pressed={scope === 'frame'} data-active={frameFinishCount > 0}
      aria-label={`Frame, ${frameFinishSummary}`} onClick={onSelectFrame}>
      <span className={styles.finishTargetCopy}><strong>Frame</strong><small>{frameFinishSummary}</small></span>
      <span className={styles.finishTargetCount} aria-hidden="true">{frameFinishCount}</span>
    </button>
    {planes.map(({ id, label }) => {
      const count = finishCountFor(id);
      const summary = count === 0 ? 'No finishes yet' : `${count} active finish${count === 1 ? '' : 'es'}`;
      return <button key={id} type="button" data-active={count > 0}
        aria-pressed={scope === 'art' && selectedLayer === id}
        aria-label={`${label}, ${summary}`} onClick={() => onSelectPlane(id)}>
        <span className={styles.finishTargetCopy}><strong>{label}</strong><small>{summary}</small></span>
        <span className={styles.finishTargetCount} aria-hidden="true">{count}</span>
      </button>;
    })}
    {(planes.length > 1 || mageFullArt) && <button type="button" data-active={activeFlairCount > 0}
      aria-pressed={scope === 'flairs'} aria-label={`Living Flairs, ${flairSummary}`} onClick={onSelectFlairs}>
      <span className={styles.finishTargetCopy}><strong>Living Flairs</strong><small>{flairSummary}</small></span>
      <span className={styles.finishTargetCount} aria-hidden="true">{activeFlairCount}</span>
    </button>}
  </div>;
}
