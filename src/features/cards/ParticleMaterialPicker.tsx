import type { CSSProperties } from 'react';
import { activeCardParticleTextures, cardParticleColors, cardParticleTextures, standbyCardParticleTextures } from '../../../shared/card-particles.js';
import styles from './ParticleMaterialPicker.module.css';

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
      <p className={styles.particleTextureIntro}>The current card particle material is Spirit Motes.</p>
      <div className={styles.particleTextureGrid}>
        {activeCardParticleTextures.map(option => <button key={option.id} type="button" className={styles.particleTextureTile}
          data-selected={texture === option.id} aria-pressed={texture === option.id} disabled={disabled}
          onClick={() => onTextureChange(option.id)}>
          <span className={styles.particleTextureSwatch} data-texture={option.id} aria-hidden="true" style={colorStyle(color)}>
            <i /><i /><i /><i />
          </span>
          <span className={styles.particleTextureCopy}>
            <span className={styles.particleTextureTitle}><strong>{option.label}</strong>
              <small className={styles.particleTextureStatus}>Ready</small>
            </span>
            <small className={styles.particleTextureDescription}>{option.texture}</small>
          </span>
          <span className={styles.particleTextureCheck} aria-hidden="true">✓</span>
        </button>)}
      </div>
      {standbyCardParticleTextures.length > 0 && <details className={styles.particleStandby}>
        <summary>Other particle shapes <span>{standbyCardParticleTextures.length} in redesign</span></summary>
        <div className={styles.particleTextureGrid}>
          {standbyCardParticleTextures.map(option => <button key={option.id} type="button" className={styles.particleTextureTile}
            data-availability="standby" disabled aria-describedby={`particle-${option.id}-standby`}>
            <span className={styles.particleTextureSwatch} data-texture={option.id} aria-hidden="true" style={colorStyle(color)}>
              <i /><i /><i /><i />
            </span>
            <span className={styles.particleTextureCopy}>
              <span className={styles.particleTextureTitle}><strong>{option.label}</strong>
                <small className={styles.particleTextureStatus}>Standby</small>
              </span>
              <small className={styles.particleTextureDescription}>{option.texture}</small>
              <span className="sr-only" id={`particle-${option.id}-standby`}>Unavailable until this particle shape is redesigned.</span>
            </span>
          </button>)}
        </div>
      </details>}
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
