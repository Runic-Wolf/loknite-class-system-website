import type { CSSProperties } from 'react';
import { cardParticlePresets } from '../../../shared/card-particles.js';
import { CardParticleTargetMap } from './CardParticlePresetPicker';
import { CardEffectSwatch } from './CardEffectSwatch';
import { cardLivingPresets, type CardLivingPreset } from './card-living-presets';
import type { SceneLayerDescriptor } from './card-scene';
import cardStyles from './cards.module.css';
import styles from './CardLivingPresetShelf.module.css';

export function CardLivingPresetShelf({
  frameId,
  targets,
  activePresetId,
  onApply,
}: {
  frameId: string;
  targets: readonly SceneLayerDescriptor[];
  activePresetId: string | null;
  onApply: (preset: CardLivingPreset) => void;
}) {
  const presets = cardLivingPresets.filter(preset => !preset.frame || preset.frame === frameId);
  if (!presets.length) return null;

  const featuredLook = presets.length === 1;

  return <div className={styles.livingPresetShelf} data-preset-count={presets.length}>
    <div className={styles.livingPresetHead}>
      <div className={cardStyles.layerLibraryHead}><strong>Whole-card looks</strong><small>Choose a complete mood for the frame and every artwork plane.</small></div>
      <span className={styles.livingPresetCount}>{presets.length} {presets.length === 1 ? 'look' : 'looks'}</span>
    </div>
    <div className={styles.livingPresetGrid} role="group" aria-label="Whole-card looks" data-preset-count={presets.length}>
      {presets.map(preset => {
        const particlePreset = cardParticlePresets.find(option => option.id === preset.id);
        const isActive = activePresetId === preset.id;
        return <button key={preset.id} className={styles.livingPresetCard} data-look={preset.id}
          data-active={isActive} data-featured={featuredLook || undefined} aria-pressed={isActive}
          style={{ '--look-accent': preset.color } as CSSProperties} type="button" onClick={() => onApply(preset)}>
          <span className={styles.livingPresetMain}>
            <CardEffectSwatch effect="living" featured recipe={preset.id} />
            <span className={styles.livingPresetIntro}>
              <span className={styles.livingPresetKicker}>LIVING FINISH</span>
              <strong>{preset.title}</strong>
              <small>{preset.note}</small>
              <span className={styles.livingPresetSummary}>
                <i style={{ backgroundColor: preset.color }} aria-hidden="true" />
                Frame foil · {preset.foil}%
                <span>Subject shadow</span>
                {'arcaneFlairSpeed' in preset && <span>Arcane circles · {preset.arcaneFlairSpeed}%</span>}
              </span>
            </span>
          </span>
          {particlePreset && <CardParticleTargetMap preset={particlePreset} targets={targets} className={styles.presetTargets} />}
          <span className={styles.livingPresetAction}>{isActive ? 'Applied to this card' : 'Apply this look'} <i aria-hidden="true">{isActive ? '✓' : '↗'}</i></span>
        </button>;
      })}
    </div>
  </div>;
}
