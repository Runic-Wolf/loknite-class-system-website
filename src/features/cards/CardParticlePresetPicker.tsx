import type { CSSProperties } from 'react';
import { cardParticleColors, cardParticlePresets, cardParticleTextures } from '../../../shared/card-particles.js';
import type { SceneLayerDescriptor } from './card-scene';
import styles from './CardParticlePresetPicker.module.css';

export function CardParticlePresetPicker({ value, targets, disabled, onSelect }: {
  value: string | null;
  targets: readonly SceneLayerDescriptor[];
  disabled: boolean;
  onSelect: (presetId: string) => void;
}) {
  return <div className={styles.particlePresetPicker} role="group" aria-label="Living Flair recipes">
    <div className={styles.particlePresetHeading}><strong>Living Flair recipes</strong><small>Preview on {targets.map(({ label }) => label).join(', ')}.</small></div>
    <div className={styles.particlePresetGrid}>
      {cardParticlePresets.map(preset => <button key={preset.id} type="button" className={styles.particlePresetTile}
        aria-pressed={value === preset.id} data-selected={value === preset.id} disabled={disabled} onClick={() => onSelect(preset.id)}>
        <span className={styles.particlePresetSwatch} data-preset={preset.id} aria-hidden="true">
          {targets.map(({ id }) => {
            const material = preset.layers[id as keyof typeof preset.layers] ?? preset.layers.front;
            return <i key={id} data-texture={material.texture} data-depth={id}
              style={{ '--particle-color': material.color } as CSSProperties} />;
          })}
        </span>
        <span className={styles.particlePresetCopy}><strong>{preset.label}</strong><small>{preset.summary}</small></span>
        <i className={styles.particlePresetMark} aria-hidden="true">{value === preset.id ? '✓' : '＋'}</i>
        <CardParticleTargetMap preset={preset} targets={targets} />
      </button>)}
    </div>
  </div>;
}

export function CardParticleTargetMap({ preset, targets, className }: {
  preset: typeof cardParticlePresets[number];
  targets: readonly SceneLayerDescriptor[];
  className?: string | undefined;
}) {
  return <span className={[styles.particlePresetTargets, className].filter(Boolean).join(' ')}>
    {targets.map(({ id, label }) => {
      const material = preset.layers[id as keyof typeof preset.layers] ?? preset.layers.front;
      const texture = cardParticleTextures.find(option => option.id === material.texture)?.label ?? material.texture;
      const color = cardParticleColors.find(option => option.value.toLowerCase() === material.color.toLowerCase())?.label ?? material.color.toUpperCase();
      const targetTitle = `${label}: ${texture}, ${color}`;
      return <span key={id} className={styles.particlePresetTarget} title={targetTitle}>
        <small>{label}</small>
        <span className={styles.particlePresetColor}>
          <i style={{ '--particle-color': material.color } as CSSProperties} aria-hidden="true" />
          <strong>{color}</strong>
        </span>
        {material.texture !== 'motes' && <em>{texture}</em>}
      </span>;
    })}
  </span>;
}
