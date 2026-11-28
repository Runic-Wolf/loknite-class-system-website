import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { defaultSceneLayer } from '../../../shared/card-scene.js';
import { sceneLayers, sceneMediaUrl, type SceneLayer, type SceneLayerSettings, type SceneSettings } from './card-scene';
import styles from './card-parallax.module.css';

export function CardParallax({ back, mid, front, smoke, settings, selectedLayer, tier = 'C1', motionPreview = false, preview = false }: {
  back: string;
  mid: string;
  front: string;
  smoke: string | null;
  preview?: boolean;
  motionPreview?: boolean;
  settings?: SceneSettings | null | undefined;
  selectedLayer?: SceneLayer | null | undefined;
  tier?: 'C1' | 'C2' | 'C3' | undefined;
}) {
  const [ready, setReady] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = stage.current;
    const card = element?.closest<HTMLElement>('[data-layout]');
    if (!element || !card) return;
    const surface = element;
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference) and (any-pointer: fine)');
    let frame = 0;
    let revision = 0;
    let pointer: { x: number; y: number } | null = null;

    async function prepare() {
      const attempt = ++revision;
      reset();
      setReady(false);
      try {
        await Promise.all([back, mid, front, smoke].filter(Boolean).map(async url => {
          const image = new Image();
          image.src = url!;
          await image.decode();
        }));
        if (attempt === revision) setReady(true);
      } catch {
        // The static poster stays visible when any layer is unavailable.
      }
    }
    function reset() {
      pointer = null;
      cancelAnimationFrame(frame);
      frame = 0;
      surface.style.removeProperty('--scene-x');
      surface.style.removeProperty('--scene-y');
      surface.style.removeProperty('--foil-light-x');
      surface.style.removeProperty('--foil-light-y');
      surface.style.removeProperty('--foil-angle');
    }
    function point(event: PointerEvent) {
      if (event.pointerType === 'touch' || !card) return;
      const bounds = card.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const normalize = (position: number, start: number, size: number) => Math.min(1, Math.max(-1, (position - start) / size * 2 - 1));
      pointer = {
        x: normalize(event.clientX, bounds.left, bounds.width),
        y: normalize(event.clientY, bounds.top, bounds.height),
      };
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!pointer) return;
        surface.style.setProperty('--foil-light-x', String(50 + pointer.x * 40) + '%');
        surface.style.setProperty('--foil-light-y', String(50 + pointer.y * 40) + '%');
        surface.style.setProperty('--foil-angle', String(80 + pointer.x * 28) + 'deg');
        if (motion.matches && !(preview && !motionPreview)) {
          surface.style.setProperty('--scene-x', String(pointer.x));
          surface.style.setProperty('--scene-y', String(pointer.y));
        } else {
          surface.style.removeProperty('--scene-x');
          surface.style.removeProperty('--scene-y');
        }
      });
    }
    void prepare();
    motion.addEventListener('change', prepare);
    card.addEventListener('pointermove', point, { passive: true });
    card.addEventListener('pointerleave', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      revision += 1;
      reset();
      motion.removeEventListener('change', prepare);
      card.removeEventListener('pointermove', point);
      card.removeEventListener('pointerleave', reset);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [back, mid, front, smoke, preview, motionPreview]);

  const sources = { back, smoke, mid, front };
  return <div className={styles.stage} ref={stage} data-parallax data-ready={ready} data-tier={tier} aria-hidden="true">
    {ready && sceneLayers.map(({ id }) => {
      const layer: SceneLayerSettings = settings?.[id] ?? defaultSceneLayer(id);
      const source = sources[id];
      if (!source || !layer.visible) return null;
      const style = {
        '--layer-x': `${layer.x}%`,
        '--layer-y': `${layer.y}%`,
        '--layer-scale': layer.zoom / 100,
        '--travel-x': `${layer.depth / 100}%`,
        '--travel-y': `${layer.depth / 200}%`,
        opacity: layer.opacity / 100,
      } as CSSProperties;
      const mask = layer.foilMaskPath ? sceneMediaUrl(layer.foilMaskPath) : null;
      return <div key={id} className={styles.layer} data-scene-layer={id} data-selected-layer={selectedLayer === id} style={style}>
        <img src={source} alt="" />
        {mask && layer.foilMaterial && <span
          className={styles.foil}
          data-foil={layer.foilMaterial}
          data-foil-mask="true"
          style={{ '--foil-mask': 'url("' + mask + '")' } as CSSProperties}
        />}
      </div>;
    })}
  </div>;
}
