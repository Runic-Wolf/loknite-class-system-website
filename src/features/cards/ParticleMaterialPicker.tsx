import type { CSSProperties } from 'react';
import { activeCardParticleTextures, cardParticleColors, standbyCardParticleTextures } from '../../../shared/card-particles.js';
import styles from './cards.module.css';

export type ParticleTexture = typeof activeCardParticleTextures[number]['id'];

export function ParticleMaterialPicker({ texture, color, disabled = false, onTextureChange, onColorChange }: {
  texture: ParticleTexture;
  color: string;
  disabled?: boolean;
  onTextureChange: (texture: ParticleTexture) => void;
  onColorChange: (color: string) => void;
}) {
  const colorStyle = (value: string) => ({ '--particle-color': value } as CSSProperties);
  return <div className={styles.particleMaterialPicker}>
    <fieldset className={styles.particleTexturePicker} disabled={disabled}>
      <legend>Particle texture</legend>
      <div className={styles.particleTextureGrid}>
        {activeCardParticleTextures.map(option => <button key={option.id} type="button" className={styles.particleTextureTile}
          data-selected={texture === option.id} aria-pressed={texture === option.id} onClick={() => onTextureChange(option.id)}>
          <span className={styles.particleTextureSwatch} data-texture={option.id} aria-hidden="true" style={colorStyle(color)}>
            <i /><i /><i /><i />
          </span>
          <span><strong>{option.label}</strong><small>{option.texture}</small></span>
        </button>)}
      </div>
      {standbyCardParticleTextures.length > 0 && <p className={styles.particleStandbyNote}>
        {standbyCardParticleTextures.length} other particle shapes are on standby for a visual remake.
      </p>}
    </fieldset>
    <fieldset className={styles.particleColorPicker} disabled={disabled}>
      <legend>Color wash</legend>
      <div className={styles.particleColorGrid}>
        {cardParticleColors.map(option => <button key={option.id} type="button" className={styles.particleColorTile}
          aria-label={option.label} title={option.label} aria-pressed={color.toLowerCase() === option.value}
          onClick={() => onColorChange(option.value)}>
          <i style={colorStyle(option.value)} aria-hidden="true" /><span>{option.label}</span>
        </button>)}
        <label className={styles.particleColorCustom}>
          <input type="color" aria-label="Custom particle color" value={color} onChange={event => onColorChange(event.currentTarget.value)} />
          <span>Custom</span>
        </label>
      </div>
    </fieldset>
  </div>;
}
