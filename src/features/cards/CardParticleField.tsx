import type { CSSProperties } from 'react';
import { sceneStackFanOffset } from '../../../shared/card-scene.js';
import type { SceneLayer, SceneLayerSettings } from './card-scene';
import type { ParticleTexture } from './ParticleMaterialPicker';
import styles from './card-parallax.module.css';

type Pose = { x: string; y: string; dx: string; dy: string; duration: string; delay: string; size: string; turn: string };

const depthPoses: Pose[] = [
  { x: '4%', y: '78%', dx: '28cqi', dy: '-36cqi', duration: '7.4s', delay: '-2.7s', size: '3.2cqi', turn: '430deg' },
  { x: '24%', y: '92%', dx: '35cqi', dy: '-50cqi', duration: '8.9s', delay: '-6.1s', size: '2.4cqi', turn: '-390deg' },
  { x: '94%', y: '72%', dx: '-39cqi', dy: '-33cqi', duration: '6.8s', delay: '-4.4s', size: '2.8cqi', turn: '520deg' },
  { x: '72%', y: '98%', dx: '-24cqi', dy: '-44cqi', duration: '9.6s', delay: '-1.2s', size: '2cqi', turn: '-460deg' },
  { x: '46%', y: '90%', dx: '14cqi', dy: '-49cqi', duration: '8.2s', delay: '-7.3s', size: '2.6cqi', turn: '380deg' },
];

const breakoutPoses: Pose[] = [
  { x: '-2%', y: '46%', dx: '108cqi', dy: '-25cqi', duration: '11.2s', delay: '-4.1s', size: '3.8cqi', turn: '570deg' },
  { x: '102%', y: '31%', dx: '-108cqi', dy: '31cqi', duration: '12.6s', delay: '-9.2s', size: '3.2cqi', turn: '-620deg' },
  { x: '-1%', y: '26%', dx: '104cqi', dy: '29cqi', duration: '10.4s', delay: '-6.8s', size: '2.7cqi', turn: '500deg' },
];

const windPoses: Pose[] = [
  { x: '-16%', y: '28%', dx: '63cqi', dy: '6cqi', duration: '9.8s', delay: '-2.1s', size: '18cqi', turn: '8deg' },
  { x: '18%', y: '62%', dx: '72cqi', dy: '-10cqi', duration: '11.6s', delay: '-7.2s', size: '15cqi', turn: '-7deg' },
  { x: '46%', y: '43%', dx: '67cqi', dy: '9cqi', duration: '10.4s', delay: '-4.6s', size: '20cqi', turn: '6deg' },
];

const windBreakoutPoses: Pose[] = [
  { x: '-18%', y: '39%', dx: '135cqi', dy: '11cqi', duration: '11s', delay: '-3.5s', size: '21cqi', turn: '8deg' },
  { x: '-22%', y: '29%', dx: '138cqi', dy: '7cqi', duration: '12.5s', delay: '-8.4s', size: '16cqi', turn: '-6deg' },
  { x: '-12%', y: '49%', dx: '130cqi', dy: '-8cqi', duration: '10.2s', delay: '-5.8s', size: '13cqi', turn: '5deg' },
];

export function CardParticleField({ layer, texture, color, layerSettings, focusDepth = 160, breakout = false, animate = true, stackOrder = 0, exploded = false }: {
  layer: SceneLayer;
  texture: ParticleTexture;
  color: string;
  layerSettings?: SceneLayerSettings;
  focusDepth?: number;
  breakout?: boolean;
  animate?: boolean;
  stackOrder?: number;
  exploded?: boolean;
}) {
  const poses = texture === 'wind' ? (breakout ? windBreakoutPoses : windPoses) : breakout ? breakoutPoses : depthPoses;
  const pinned = breakout || layer === 'front';
  const depthOffset = (layerSettings?.depth ?? focusDepth) - focusDepth;
  const fan = sceneStackFanOffset(depthOffset, pinned || !exploded);
  const style = {
    '--particle-color': color,
    '--stack-fan-x': `${fan.x}%`,
    '--stack-fan-y': `${fan.y}%`,
    ...(breakout ? { zIndex: stackOrder } : {}),
    ...(layerSettings ? {
      '--layer-x': `${layerSettings.x}%`, '--layer-y': `${layerSettings.y}%`,
      '--layer-scale': layerSettings.zoom / 100,
      opacity: layerSettings.opacity / 100,
    } : {}),
  } as CSSProperties;
  return <div className={styles.particleField} data-texture={texture} data-depth={layer} data-breakout={breakout} data-scene-layer={layer}
    data-parallax-pinned={pinned} data-parallax-shift-x={pinned ? 0 : Math.max(-12, Math.min(12, depthOffset * .035))}
    data-parallax-shift-y={pinned ? 0 : Math.max(-6, Math.min(6, depthOffset * .0175))}
    data-motion={animate} style={style} aria-hidden="true">
    {poses.map((pose, index) => <i key={index} className={styles.particle} style={{
      left: pose.x, top: pose.y, width: pose.size, height: `calc(${pose.size} * .64)`,
      '--flight-x': pose.dx, '--flight-y': pose.dy, '--flight-turn': pose.turn,
      '--flight-duration': pose.duration, '--flight-delay': `${Number.parseFloat(pose.delay) - stackOrder * 1.1}s`,
      '--particle-seed': String(index + stackOrder * 3),
    } as CSSProperties} />)}
  </div>;
}
