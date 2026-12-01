import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { defaultSceneLayer, sceneStackFanOffset } from '../../../shared/card-scene.js';
import { defaultCardParticleColor, defaultCardParticleTexture, resolveCardParticleTexture } from '../../../shared/card-particles.js';
import { foilOptions, layerFoilPasses, sceneMediaUrl, type SceneFoil, type SceneFoilPass, type SceneLayer, type SceneLayerSettings, type ScenePlaneSource, type SceneSettings } from './card-scene';
import { CardParticleField } from './CardParticleField';
import styles from './card-parallax.module.css';

function foilPassStyle(pass: SceneFoilPass, source: string): CSSProperties {
  const mask = sceneMediaUrl(pass.maskPath);
  return {
    '--foil-mask': `url("${mask ?? source}")`,
    '--foil-art-mask': `url("${source}")`,
    '--foil-phase-map': pass.phasePath ? `url("${sceneMediaUrl(pass.phasePath)}")` : 'none',
    opacity: pass.intensity / 100,
  } as CSSProperties;
}

function shadowSourceStyle(pass: SceneFoilPass): CSSProperties {
  const hex = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(pass.shadowColor ?? '#17111f');
  const [, red = '17', green = '11', blue = '1f'] = hex ?? [];
  const radians = (pass.shadowAngle ?? 135) * Math.PI / 180;
  const distance = pass.shadowDistance ?? 8;
  const x = Math.cos(radians) * distance;
  const y = Math.sin(radians) * distance;
  return {
    filter: `brightness(0) drop-shadow(${x.toFixed(2)}px ${y.toFixed(2)}px ${pass.shadowBlur ?? 9}px rgba(${parseInt(red, 16)}, ${parseInt(green, 16)}, ${parseInt(blue, 16)}, 1))`,
    opacity: pass.intensity / 100,
  } as CSSProperties;
}

function auraEdgeStyle(passes: Partial<Record<SceneFoil, SceneFoilPass>>): CSSProperties | undefined {
  const pass = passes.aura;
  if (!pass || pass.intensity <= 0 || pass.maskPath) return undefined;
  const strength = pass.intensity / 100;
  return {
    '--aura-filter': `drop-shadow(0 0 ${3 + strength * 7}px rgba(255,208,109,${(strength * .72).toFixed(2)})) drop-shadow(0 0 ${6 + strength * 12}px rgba(246,170,79,${(strength * .32).toFixed(2)}))`,
  } as CSSProperties;
}

export function CardParallax({ planes, settings, selectedLayer, tier = 'C1', motionActive, fanLayers = false, behindSubject, overSubject }: {
  planes: ScenePlaneSource[];
  motionActive: boolean;
  behindSubject?: import('react').ReactNode;
  overSubject?: import('react').ReactNode;
  fanLayers?: boolean;
  settings?: SceneSettings | null | undefined;
  selectedLayer?: SceneLayer | null | undefined;
  tier?: 'C1' | 'C2' | 'C3' | undefined;
}) {
  const [ready, setReady] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const planeSignature = planes.map(plane => `${plane.id}:${plane.source ?? ''}`).join('|');

  useEffect(() => {
    let current = true;
    setReady(false);
    Promise.all(planes.flatMap(({ source }) => {
      if (!source) return [];
      const image = new Image();
      image.src = source;
      return [image.decode()];
    })).then(() => {
      if (current) setReady(true);
    }).catch(() => {
      // Keep the static poster if an image cannot be decoded.
    });
    return () => { current = false; };
  }, [planeSignature]);

  useEffect(() => {
    if (!motionActive) return;
    const element = stage.current;
    const card = element?.closest<HTMLElement>('[data-layout]');
    if (!element || !card) return;
    const surface = element.closest<HTMLElement>('[data-card-stack]') ?? element;
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference) and (any-pointer: fine)');
    let frame = 0;
    const pose = { tx: 0, ty: 0, x: 0, y: 0, lx: 0, ly: 0, vx: 0, vy: 0, angle: 90, delayedAngle: 90, active: false };

    function reset() {
      pose.tx = 0;
      pose.ty = 0;
      pose.active = false;
      schedule();
    }
    function point(event: PointerEvent) {
      if (event.pointerType === 'touch' || !motion.matches || !card) return;
      const bounds = card.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const normalize = (position: number, start: number, size: number) => Math.min(1, Math.max(-1, (position - start) / size * 2 - 1));
      pose.tx = normalize(event.clientX, bounds.left, bounds.width);
      pose.ty = normalize(event.clientY, bounds.top, bounds.height);
      pose.active = true;
      schedule();
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(tick);
    }
    function tick() {
      frame = 0;
      const ease = motion.matches ? .16 : .34;
      pose.x += (pose.tx - pose.x) * ease;
      pose.y += (pose.ty - pose.y) * ease;
      pose.vx = (pose.vx + (pose.x - pose.lx) * .018) * .86;
      pose.vy = (pose.vy + (pose.y - pose.ly) * .018) * .86;
      pose.lx += pose.vx;
      pose.ly += pose.vy;
      const light = Math.min(1, Math.hypot(pose.x, pose.y));
      const velocity = Math.hypot(pose.vx, pose.vy);
      if (light > .025) pose.angle = Math.atan2(pose.y, pose.x) * 180 / Math.PI + 90;
      const delta = ((pose.angle - pose.delayedAngle + 540) % 360) - 180;
      pose.delayedAngle += delta * .09;
      const set = (name: string, value: string) => surface.style.setProperty(name, value);
      set('--foil-light-x', `${50 + pose.x * 40}%`);
      set('--foil-light-y', `${50 + pose.y * 40}%`);
      set('--foil-light', String(light));
      set('--foil-angle', `${115 + pose.x * 48 + pose.y * 24}deg`);
      set('--foil-phase-angle', `${pose.angle}deg`);
      set('--foil-delay-angle', `${pose.delayedAngle}deg`);
      set('--foil-delay-span', `${Math.min(155, Math.abs(delta) * 2.5 + velocity * 380)}deg`);
      set('--foil-motion-x', String(pose.lx));
      set('--foil-motion-y', String(pose.ly));
      set('--foil-shift-x', `${pose.x * 4}px`);
      set('--foil-shift-y', `${pose.y * 3}px`);
      set('--foil-shift-inverse-x', `${pose.x * -4}px`);
      set('--foil-shift-inverse-y', `${pose.y * -3}px`);
      set('--foil-marble-x', `${pose.lx * 18}%`);
      set('--foil-marble-y', `${pose.ly * 18}%`);
      set('--card-tilt-x', `${pose.y * -4}deg`);
      set('--card-tilt-y', `${pose.x * 5}deg`);
      const parallaxEnabled = motion.matches;
      for (const plane of element?.querySelectorAll<HTMLElement>('[data-parallax-shift-x]') ?? []) {
        if (!parallaxEnabled) {
          plane.style.removeProperty('--parallax-offset-x');
          plane.style.removeProperty('--parallax-offset-y');
          continue;
        }
        const pinned = plane.dataset.parallaxPinned === 'true';
        const rangeX = Number(plane.dataset.parallaxShiftX ?? 0);
        const rangeY = Number(plane.dataset.parallaxShiftY ?? 0);
        plane.style.setProperty('--parallax-offset-x', `${pinned ? 0 : pose.x * rangeX}px`);
        plane.style.setProperty('--parallax-offset-y', `${pinned ? 0 : pose.y * rangeY}px`);
      }
      const unsettled = Math.abs(pose.tx - pose.x) + Math.abs(pose.ty - pose.y) + Math.abs(pose.vx) + Math.abs(pose.vy)
        + Math.abs(pose.x - pose.lx) + Math.abs(pose.y - pose.ly) + Math.abs(delta);
      if (!pose.active && unsettled < .002) {
        pose.x = pose.y = pose.lx = pose.ly = pose.vx = pose.vy = 0;
        pose.angle = pose.delayedAngle = 90;
        clearPose();
        return;
      }
      if (unsettled > .0006) schedule();
    }
    function clearPose() {
      for (const name of ['--foil-light-x', '--foil-light-y', '--foil-light', '--foil-angle', '--foil-phase-angle', '--foil-delay-angle', '--foil-delay-span', '--foil-motion-x', '--foil-motion-y', '--foil-shift-x', '--foil-shift-y', '--foil-shift-inverse-x', '--foil-shift-inverse-y', '--foil-marble-x', '--foil-marble-y', '--card-tilt-x', '--card-tilt-y']) {
        surface.style.removeProperty(name);
      }
      for (const plane of element?.querySelectorAll<HTMLElement>('[data-parallax-shift-x]') ?? []) {
        plane.style.removeProperty('--parallax-offset-x');
        plane.style.removeProperty('--parallax-offset-y');
      }
    }
    motion.addEventListener('change', reset);
    card.addEventListener('pointermove', point, { passive: true });
    card.addEventListener('pointerleave', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      cancelAnimationFrame(frame);
      clearPose();
      motion.removeEventListener('change', reset);
      card.removeEventListener('pointermove', point);
      card.removeEventListener('pointerleave', reset);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [planeSignature, motionActive]);

  const focusLayer = settings?.back?.focusLayer ?? 'mid';
  const focusDepth = settings?.[focusLayer]?.depth ?? defaultSceneLayer(focusLayer).depth;
  return <div className={styles.stage} ref={stage} data-parallax data-ready={ready} data-tier={tier} data-motion={motionActive}
    data-focus-layer={focusLayer} data-exploded={fanLayers} aria-hidden="true">
    {ready && planes.map(({ id, source, settings: planeSettings }, stackOrder) => {
      const layer: SceneLayerSettings = planeSettings ?? settings?.[id] ?? defaultSceneLayer(id);
      if (!layer.visible) return null;
      const pinned = id === 'front' || Boolean(layer.breakout);
      const depthOffset = layer.depth - focusDepth;
      const fan = sceneStackFanOffset(depthOffset, pinned);
      const style = {
        '--layer-x': `${layer.x}%`,
        '--layer-y': `${layer.y}%`,
        '--layer-scale': layer.zoom / 100,
        '--stack-fan-x': `${fan.x}%`,
        '--stack-fan-y': `${fan.y}%`,
        opacity: layer.opacity / 100,
        zIndex: stackOrder,
      } as CSSProperties;
      const passes = layerFoilPasses(layer);
      const auraOnSilhouette = Boolean(passes.aura && !passes.aura.maskPath && passes.aura.intensity > 0);
      const shadow = passes.shadow;
      return <Fragment key={id}>
        {source && <div className={styles.layer} data-scene-layer={id} data-selected-layer={selectedLayer === id}
          data-parallax-pinned={pinned} data-parallax-shift-x={pinned ? 0 : Math.max(-12, Math.min(12, depthOffset * .035))}
          data-parallax-shift-y={pinned ? 0 : Math.max(-6, Math.min(6, depthOffset * .0175))} style={style}>
          <div className={styles.layerContents} data-aura-edge={auraOnSilhouette ? 'true' : undefined} style={auraEdgeStyle(passes)}>
            {shadow && shadow.intensity > 0 && <img className={styles.shadowSource} src={source} alt="" style={shadowSourceStyle(shadow)} />}
            <img src={source} alt="" />
            {foilOptions.map(({ id: material }) => {
              const pass = passes[material];
              return pass && pass.intensity > 0 && !(material === 'aura' && auraOnSilhouette) ? <span
                key={material}
                className={styles.foil}
                data-foil={material}
                data-metal-tone={material === 'metallic' ? pass.tone ?? 'tier' : undefined}
                data-whole-plane={!pass.maskPath || undefined}
                data-foil-mask="true"
                style={foilPassStyle(pass, source)}
              /> : null;
            })}
          </div>
        </div>}
        {layer.particles && !layer.breakout && <CardParticleField layer={id}
          texture={resolveCardParticleTexture(layer.particleTexture ?? defaultCardParticleTexture)}
          color={layer.particleColor ?? defaultCardParticleColor}
          layerSettings={layer} focusDepth={focusDepth} exploded={fanLayers}
          stackOrder={stackOrder} animate={motionActive} />}
      </Fragment>;
    })}
    {behindSubject && <div className={styles.sceneBehindSubject}
      style={{ zIndex: Math.max(0, planes.findIndex(({ id }) => id === 'back')) }}>{behindSubject}</div>}
    {overSubject && <div className={styles.sceneOverSubject} style={{ zIndex: planes.length + 1 }}>{overSubject}</div>}
  </div>;
}

export function CardBreakoutPlane({ source, settings, layerId, anchorSettings, anchorSelected = false, linkedAura = false, selected = false, tier = 'C1', focusDepth = defaultSceneLayer('mid').depth, stackOrder = 0 }: {
  source: string;
  settings: SceneLayerSettings;
  layerId: SceneLayer;
  anchorSettings?: SceneLayerSettings | undefined;
  anchorSelected?: boolean;
  linkedAura?: boolean | undefined;
  focusDepth?: number;
  stackOrder?: number;
  selected?: boolean;
  tier?: 'C1' | 'C2' | 'C3';
}) {
  const style = {
    '--layer-x': `${settings.x}%`,
    '--layer-y': `${settings.y}%`,
    '--layer-scale': settings.zoom / 100,
    opacity: settings.opacity / 100,
    zIndex: 3 + stackOrder,
  } as CSSProperties;
  const anchor = (settings.followFocusPlane ?? true) ? anchorSettings : undefined;
  const anchorX = `${anchor?.x ?? 0}%`;
  const anchorY = `${anchor?.y ?? 0}%`;
  const focusStyle = {
    '--focus-x': anchor && anchorSelected ? `var(--layer-drag-x, ${anchorX})` : anchorX,
    '--focus-y': anchor && anchorSelected ? `var(--layer-drag-y, ${anchorY})` : anchorY,
    '--focus-scale': (anchor?.zoom ?? 100) / 100,
  } as CSSProperties;
  const passes = layerFoilPasses(settings);
  const auraOnSilhouette = Boolean(passes.aura && !passes.aura.maskPath && passes.aura.intensity > 0);
  const shadow = passes.shadow;
  return <div className={styles.breakoutPlane} data-scene-layer={layerId} data-selected-layer={selected} data-tier={tier}
    data-linked-aura={linkedAura ? 'true' : undefined} style={style}>
    <div className={styles.breakoutAnchor} style={focusStyle}>
      <div className={styles.layerContents} data-aura-edge={auraOnSilhouette ? 'true' : undefined} style={auraEdgeStyle(passes)}>
        {shadow && shadow.intensity > 0 && <img className={styles.shadowSource} src={source} alt="" draggable={false} style={shadowSourceStyle(shadow)} />}
        <img src={source} alt="" draggable={false} />
        {foilOptions.map(({ id: material }) => {
          const pass = passes[material];
          return pass && pass.intensity > 0 && !(material === 'aura' && auraOnSilhouette) ? <span key={material}
            className={styles.foil} data-foil={material}
            data-metal-tone={material === 'metallic' ? pass.tone ?? 'tier' : undefined}
            data-whole-plane={!pass.maskPath || undefined}
            data-foil-mask="true"
            style={foilPassStyle(pass, source)} /> : null;
        })}
      </div>
    </div>
  </div>;
}
