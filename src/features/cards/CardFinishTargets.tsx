import { foilOptions, layerFoilPasses, type SceneLayer, type SceneSettings } from './card-scene';
import { cardParticleTextures, defaultCardParticleTexture, resolveCardParticleTexture } from '../../../shared/card-particles.js';
import { ArtworkPlaneSpecimen } from './ArtworkPlaneSpecimen';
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
  const showFlairs = planes.length > 1 || mageFullArt;
  const frameFinishCount = Number((settings.back?.frameFoil ?? 0) > 0);
  const frameEffectNames = [
    (settings.back?.frameFoil ?? 0) > 0 ? 'Frame foil' : '',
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
    : 'No flairs yet';
  const fullFlairSummary = [
    ...(arcaneCirclesActive ? ['Arcane circles'] : []),
    ...activeParticlePlanes.map(({ id }) => {
      return `${particleTextureLabel(settings[id]?.particleTexture)} on ${planes.find(plane => plane.id === id)?.label ?? id}`;
    }),
  ].join(', ') || 'No flairs yet';

  function finishNamesFor(layer: SceneLayer) {
    const layerSettings = settings[layer];
    if (!layerSettings) return [];
    return Object.keys(layerFoilPasses(layerSettings)).map(id => foilOptions.find(effect => effect.id === id)?.label ?? id);
  }

  function compositionLinkFor(layer: SceneLayer) {
    const layerSettings = settings[layer];
    if (layer === focusLayerId) return 'Motion anchor · stays in place';
    if (!layerSettings?.breakout) return '';
    const relation = layerSettings.followFocusPlane === false
      ? 'Crosses the frame · moves independently'
      : `Crosses the frame · follows ${focusLayerLabel} zoom`;
    return layerSettings.inheritFocusAura ? `${relation} · linked glow` : relation;
  }

  return <div className={styles.finishTargets} data-has-flairs={showFlairs} role="group" aria-label="Finish target">
    <button className={`${styles.targetGroup} ${styles.frameGroup}`} type="button"
      aria-pressed={scope === 'frame'} data-active={frameFinishCount > 0}
      aria-label={`Frame, ${frameFinishSummary}`} onClick={onSelectFrame}>
      <TargetGlyph kind="frame" className={styles.targetGlyph} />
      <span className={styles.targetCopy}>
        <strong>Frame</strong>
        <small>{frameFinishSummary}</small>
      </span>
      <span className={styles.targetCount} aria-hidden="true">{frameFinishCount}</span>
    </button>

    <section className={`${styles.targetGroup} ${styles.planesGroup}`} role="group" aria-label="Artwork layers">
      <header className={styles.planesHeading}>
        <span className={styles.planesHeadingCopy}>
          <TargetGlyph kind="planes" className={`${styles.targetGlyph} ${styles.groupGlyph}`} />
          <span className={styles.planesHeadingText}>
            <strong>Artwork layers</strong>
            <small>Each plane keeps its own finishes</small>
          </span>
        </span>
        <span className={styles.planeTotal}>{planes.length} {planes.length === 1 ? 'layer' : 'layers'}</span>
      </header>
      <div className={styles.planeTargets}>
        {planes.map(({ id, label }, index) => {
          const names = finishNamesFor(id);
          const count = names.length;
          const summary = summarizeNames(names, 'No finishes yet');
          const compositionLink = compositionLinkFor(id);
          return <button key={id} className={styles.planeTarget} type="button" data-plane={id} data-active={count > 0}
            aria-pressed={scope === 'art' && selectedLayer === id}
            aria-label={`${label}, ${count ? `${count} active finish${count === 1 ? '' : 'es'}: ${names.join(', ')}` : summary}${compositionLink ? `, ${compositionLink}` : ''}`}
            onClick={() => onSelectPlane(id)}>
            <span className={styles.planeTargetSpecimen} data-plane={id}>
              <ArtworkPlaneSpecimen layer={id} showAddMark={false} />
              <span className={styles.planeTargetIndex}>{String(index + 1).padStart(2, '0')}</span>
            </span>
            <span className={styles.planeCopy}>
              <small className={styles.planeTargetRole}>Artwork plane {String(index + 1).padStart(2, '0')}</small>
              <strong>{label}</strong>
              <small>{summary}</small>
              {compositionLink && <small className={styles.targetRelationship}>{compositionLink}</small>}
            </span>
            <span className={styles.targetCount} aria-hidden="true">{count}</span>
          </button>;
        })}
      </div>
    </section>

    {showFlairs && <button className={`${styles.targetGroup} ${styles.flairsGroup}`} type="button"
      data-active={activeFlairCount > 0} aria-pressed={scope === 'flairs'}
      aria-label={`Living Flairs, ${fullFlairSummary}`} onClick={onSelectFlairs}>
      <TargetGlyph kind="flairs" className={styles.targetGlyph} />
      <span className={styles.targetCopy}>
        <small className={styles.targetEyebrow}>Particles &amp; magic</small>
        <strong>Living Flairs</strong>
        <small>{flairSummary}</small>
      </span>
      <span className={styles.targetCount} aria-hidden="true">{activeFlairCount}</span>
    </button>}
  </div>;
}

type TargetGlyphKind = 'frame' | 'planes' | 'background' | 'atmosphere' | 'subject' | 'foreground' | 'custom' | 'flairs';

function planeGlyphKind(id: SceneLayer): TargetGlyphKind {
  if (id === 'back') return 'background';
  if (id === 'smoke') return 'atmosphere';
  if (id === 'mid') return 'subject';
  if (id === 'front') return 'foreground';
  return 'custom';
}

function TargetGlyph({ kind, className }: { kind: TargetGlyphKind; className: string | undefined }) {
  const glyph = {
    frame: <><rect x="7" y="3.5" width="18" height="25" rx="3" /><path d="M10 7.5h12v17H10z" /><path d="M13 11h6M13 14h6" /></>,
    planes: <><path d="m16 4 11 5.5-11 5.5L5 9.5 16 4Z" /><path d="m5 15 11 5.5L27 15M5 20.5 16 26l11-5.5" /></>,
    background: <><path d="M4 24h24" /><path d="m5 22 7-9 5 5 4-7 6 11" /><circle cx="22.5" cy="8" r="2.5" /></>,
    atmosphere: <><path d="M9 5c-5 4 3 6-1 10s2 6-2 10" /><path d="M17 4c-5 4 3 6-1 10s2 6-2 10" /><path d="M25 6c-5 4 3 6-1 10s2 6-2 10" /></>,
    subject: <><circle cx="16" cy="10" r="4" /><path d="M7 27c.6-5.2 3.8-8 9-8s8.4 2.8 9 8" /><path d="M11 20.5 16 24l5-3.5" /></>,
    foreground: <><path d="M5 26V8l5-4h12l5 4v18" /><path d="M9 26V10h14v16" /><path d="M4 26h24" /></>,
    custom: <><path d="m16 4 9 5-9 5-9-5 9-5Z" /><path d="m7 14 9 5 9-5M7 19l9 5 9-5" /></>,
    flairs: <><path d="m16 3 2.5 8.5L27 14l-8.5 2.5L16 25l-2.5-8.5L5 14l8.5-2.5L16 3Z" /><path d="m25 22 .9 2.1L28 25l-2.1.9L25 28l-.9-2.1L22 25l2.1-.9L25 22Z" /></>,
  }[kind];

  return <span className={className} aria-hidden="true">
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {glyph}
    </svg>
  </span>;
}

function summarizeNames(names: string[], emptyLabel: string) {
  if (!names.length) return emptyLabel;
  const visible = names.slice(0, 2).join(' · ');
  return names.length > 2 ? `${visible} +${names.length - 2}` : visible;
}

function particleTextureLabel(textureId: string | undefined) {
  const resolvedId = resolveCardParticleTexture(textureId ?? defaultCardParticleTexture);
  return cardParticleTextures.find(texture => texture.id === resolvedId)?.label ?? 'Spirit motes';
}
