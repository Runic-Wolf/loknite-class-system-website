import { defaultCardParticleColor, defaultCardParticleTexture, resolveCardParticleTexture } from '../../../shared/card-particles.js';
import { CardEffectsStudio } from './CardEffectsStudio';
import { ParticleMaterialPicker } from './ParticleMaterialPicker';
import { layerFoilPasses, type SceneFoil, type SceneFoilPass, type SceneLayerDescriptor, type SceneLayerSettings } from './card-scene';
import type { FinishTargetScope } from './CardFinishTargets';
import galleryStyles from './cards.module.css';
import styles from './CardEditorFinishLayerEffects.module.css';

type Props = {
  target: Pick<SceneLayerDescriptor, 'id' | 'label'>;
  planes: readonly Pick<SceneLayerDescriptor, 'id' | 'label'>[];
  scope: FinishTargetScope;
  settings: SceneLayerSettings;
  focusLayerId: string;
  previewOnly: boolean;
  linkedMasks: { path: string; label: string }[];
  saving: boolean;
  uploading: boolean;
  actions: {
    change: (patch: Partial<SceneLayerSettings>) => void;
    toggleEffect: (material: SceneFoil) => void;
    applyPreset: (materials: readonly SceneFoil[], tone?: SceneFoilPass['tone']) => void;
    changeEffect: (material: SceneFoil, intensity: number, patch: Partial<SceneFoilPass>) => void;
    markUpload: (material: SceneFoil, active: boolean) => void;
    enableSceneMotion: () => void;
    clearFinishes: () => void;
  };
};

export function CardEditorFinishLayerEffects({
  target,
  planes,
  scope,
  settings,
  focusLayerId,
  previewOnly,
  linkedMasks,
  saving,
  uploading,
  actions,
}: Props) {
  const showParticles = scope === 'flairs' && planes.length > 1;
  const showArtFinishes = scope === 'art';
  const passes = layerFoilPasses(settings);
  const intensityFor = (material: SceneFoil) => passes[material]?.intensity ?? 50;

  if (!showParticles && !showArtFinishes) return null;

  return <>
    {showParticles && <>
      <label className={styles.option}>
        <input type="checkbox" checked={settings.particles ?? false} onChange={event => {
          const enabled = event.currentTarget.checked;
          actions.change({
            particles: enabled,
            ...(enabled ? {
              particleTexture: resolveCardParticleTexture(settings.particleTexture ?? defaultCardParticleTexture),
              particleColor: settings.particleColor ?? defaultCardParticleColor,
            } : {}),
          });
          if (enabled) actions.enableSceneMotion();
        }} />
        <span className={styles.glyph} aria-hidden="true">✧</span>
        <span><strong>Particle stream on this plane</strong><small>{settings.breakout
          ? 'Crosses the frame with this artwork.' : 'Stays inside the frame, just above this artwork.'}</small></span>
      </label>
      {settings.particles && <ParticleMaterialPicker
        texture={resolveCardParticleTexture(settings.particleTexture ?? defaultCardParticleTexture)}
        color={settings.particleColor ?? defaultCardParticleColor}
        disabled={saving}
        onTextureChange={particleTexture => actions.change({ particleTexture })}
        onColorChange={particleColor => actions.change({ particleColor })}
      />}
      <p className={galleryStyles.inlineHint}>Particle streams are saved with the draft. They appear once a background and at least one transparent scene plane are in place.</p>
    </>}
    {showArtFinishes && <>
      <CardEffectsStudio
        key={target.id}
        target={target.id}
        targetLabel={target.label}
        passes={passes}
        previewOnly={previewOnly}
        linkedMasks={linkedMasks}
        disabled={saving}
        onToggleEffect={actions.toggleEffect}
        onApplyPreset={actions.applyPreset}
        onChooseMask={(material, path) => actions.changeEffect(material, intensityFor(material), { maskPath: path })}
        onIntensityChange={(material, intensity) => actions.changeEffect(material, intensity, {})}
        onPassChange={(material, patch) => actions.changeEffect(material, intensityFor(material), patch)}
        onToneChange={(material, tone) => actions.changeEffect(material, intensityFor(material), { tone })}
        onUploadMask={(material, path) => actions.changeEffect(material, intensityFor(material), { maskPath: path.trim() || null })}
        onChoosePhaseTexture={(material, path) => actions.changeEffect(material, intensityFor(material), { phasePath: path.trim() || null })}
        onUploadingChange={actions.markUpload}
      />
      {(settings.breakout ?? false) && target.id !== focusLayerId && <label className={styles.option}>
        <input type="checkbox" checked={settings.inheritFocusAura ?? false}
          onChange={event => actions.change({ inheritFocusAura: event.currentTarget.checked })} />
        <span className={styles.glyph} aria-hidden="true">✧</span>
        <span><strong>Share the focus plane’s aura</strong><small>Give this cutout a warm rim when the focus plane has a golden aura.</small></span>
      </label>}
      <button type="button" className="button button-quiet" disabled={uploading} onClick={actions.clearFinishes}>
        Clear this plane’s finishes
      </button>
    </>}
  </>;
}
