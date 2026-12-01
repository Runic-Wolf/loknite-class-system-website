import { cardParticlePresets } from '../../../shared/card-particles.js';
import { CardParticleTargetMap } from './CardParticlePresetPicker';
import { cardLivingPresets, type CardLivingPreset } from './card-living-presets';
import type { SceneLayerDescriptor } from './card-scene';
import cardStyles from './cards.module.css';
import styles from './CardLivingPresetShelf.module.css';

export function CardLivingPresetShelf({
  frameId,
  targets,
  onApply,
}: {
  frameId: string;
  targets: readonly SceneLayerDescriptor[];
  onApply: (preset: CardLivingPreset) => void;
}) {
  const presets = cardLivingPresets.filter(preset => !preset.frame || preset.frame === frameId);
  if (!presets.length) return null;

  return <div className={styles.livingPresetShelf}>
    <div className={cardStyles.layerLibraryHead}><strong>Whole-card looks</strong><small>Preview a coordinated finish across the frame and several art planes.</small></div>
    <div className={styles.livingPresetGrid} role="group" aria-label="Whole-card looks">
      {presets.map(preset => {
        const particlePreset = cardParticlePresets.find(option => option.id === preset.id);
        return <button key={preset.id} type="button" onClick={() => onApply(preset)}>
          <span className={styles.livingPresetIntro}>
            <i className={styles.livingPresetIcon} style={{ backgroundColor: preset.color }} aria-hidden="true">✦</i>
            <span><strong>{preset.title}</strong><small>{preset.note}</small></span>
          </span>
          <span className={styles.livingPresetEffects}>
            <span>Frame foil · {preset.foil}%</span>
            <span>Subject shadow</span>
            {'arcaneFlairSpeed' in preset && <span>Arcane circles · {preset.arcaneFlairSpeed}%</span>}
          </span>
          {particlePreset && <CardParticleTargetMap preset={particlePreset} targets={targets} className={styles.presetTargets} />}
        </button>;
      })}
    </div>
  </div>;
}
