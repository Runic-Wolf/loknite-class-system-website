import { useLayoutEffect, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import type { CardRow } from './types';
import styles from './cards.module.css';
import { ManaSlot } from './ManaSlot';
import { FullArtFrame } from './FullArtFrame';
import { FullArtPlate } from './FullArtPlate';
import fullArtStyles from './full-art-plate.module.css';
import { BushiFrame } from './BushiFrame';
import { ArcaneArtOrbit, ArcanistFrame } from './ArcanistFrame';
import { ArtworkMaterials } from './ArtworkMaterials';
import { defaultSceneLayer, hasLayeredScene, normalizeLegacySceneFlair } from '../../../shared/card-scene.js';
import { layerFoilPasses, sceneLayers, scenePlanesFor, type SceneLayer, type SceneLayerSettings, type ScenePlaneSource } from './card-scene';
import { CardBreakoutPlane, CardParallax } from './CardParallax';
import { CardParticleField } from './CardParticleField';
import { useCardMotion } from './useCardMotion';
import { defaultCardParticleColor, defaultCardParticleTexture, resolveCardParticleTexture } from '../../../shared/card-particles.js';
import { cardFrameGeometryStyle } from './frame-kit/geometry';

const classNames = ['FIGHTER', 'BARBARIAN', 'NATURALIST', 'ROGUE', 'ARCANIST', 'CLERIC', 'INNOVATOR', 'SORCERER', 'ACOLYTE', 'DISCIPLE', 'BUSHI', 'SPIRITUALIST', 'ARTIST', 'OUTLAW', 'SWORDSMAN'];
const tierFolders: Record<string, string> = { C1: '01_C1_BRONZE', C2: '02_C2_PRATA', C3: '03_C3_OURO' };

function mediaUrl(path: string | null | undefined): string | null {
  return path ? '/media/' + path.split('/').map(encodeURIComponent).join('/') : null;
}

function layoutPath(item: CardRow): string | null {
  const root = /^C1_(\d+)/.exec(item.ownerSlot ?? '');
  const index = Number(root?.[1] ?? item.slot);
  if (!Number.isInteger(index) || index < 0 || index >= classNames.length) return null;
  const filename = `${String(index + 1).padStart(2, '0')}_${classNames[index]}.png`;
  if (item.type === 'Class Mechanic') return '/class-mechanics/' + filename;
  const tier = item.ownerTier === 'SPEC' ? 'C3' : item.ownerTier ?? (item.category === 'class' ? 'C1' : null);
  const folder = tier ? tierFolders[tier] : null;
  return folder ? `/card-layouts/${folder}/${filename}` : null;
}

type EditableField = 'name' | 'type' | 'element' | 'cost' | 'ruleText' | 'flavourText';

export function CardFace({ row, fullRule, fullFlavour, artPreview, editable = false, fitText = false, animatedMana = false, previewScene = false, previewSceneMotion = false, freezeMotion = false, fanLayers = false, selectedLayer, onSceneLayerMove, onSelectField, onChooseArtwork, onArtworkOffsetChange }: {
  row: CardRow;
  fullRule?: string | undefined;
  fullFlavour?: string | undefined;
  artPreview?: string | null | undefined;
  editable?: boolean;
  fitText?: boolean;
  animatedMana?: boolean;
  previewScene?: boolean;
  previewSceneMotion?: boolean;
  freezeMotion?: boolean;
  fanLayers?: boolean;
  selectedLayer?: SceneLayer | null;
  onSceneLayerMove?: (layer: SceneLayer, x: number, y: number) => void;
  onSelectField?: ((field: EditableField) => void) | undefined;
  onChooseArtwork?: (() => void) | undefined;
  onArtworkOffsetChange?: ((x: number, y: number) => void) | undefined;
}) {
  const poster = row.visualProfile === 'full-art-v1' && row.type !== 'Class Mechanic' ? row.scenePosterPath : null;
  const previewBackground = previewScene && row.visualProfile === 'full-art-v1' && row.type !== 'Class Mechanic' ? row.sceneBackPath : null;
  const art = artPreview ?? mediaUrl(poster || row.artPath || previewBackground) ?? row.ownerIcon;
  const background = mediaUrl(row.ownerArtwork);
  const hasArtwork = Boolean(row.artPath || poster || artPreview || previewScene);
  const mechanic = row.type === 'Class Mechanic';
  const fullArt = !mechanic && row.visualProfile === 'full-art-v1';
  const mirrored = Boolean(row.artFlipX);
  const fighter = row.ownerSlot ? /^C1_0(?:\/|$)/.test(row.ownerSlot) : row.category === 'class' && row.slot === 0;
  const bushi = row.ownerSlot ? /^C1_10(?:\/|$)/.test(row.ownerSlot) : row.category === 'class' && row.slot === 10;
  const sceneSettings = normalizeLegacySceneFlair(row.sceneSettings ?? {}, {
    hasFrontSource: Boolean(row.sceneFrontPath?.trim()), bushiFrame: bushi,
  });
  const frame = fullArt ? null : layoutPath(row);
  const arcanist = row.ownerSlot ? row.ownerSlot.split('/')[0] === 'C1_4' : row.category === 'class' && row.slot === 4;
  const fullArtFrame = arcanist ? 'arcanist' : bushi ? 'bushi' : fighter ? 'fighter' : undefined;
  const tier = row.ownerTier ?? (row.category === 'class' ? 'C1' : null);
  const frameTier = tier === 'SPEC' ? 'C3' : tier ?? 'neutral';
  const faceRef = useRef<HTMLDivElement>(null);
  const motionActive = useCardMotion(faceRef, !freezeMotion && (animatedMana || previewSceneMotion));
  const artDragRef = useRef<{ pointerId: number; startX: number; startY: number; startOffsetX: number; startOffsetY: number; offsetX: number; offsetY: number; moved: boolean; layer: SceneLayer | null; root: HTMLElement } | null>(null);
  const artZoom = row.artZoomPercent ?? 100;
  const artOffsetX = row.artOffsetXPercent ?? 0;
  const artOffsetY = row.artOffsetYPercent ?? 0;
  const framing = {
    '--art-offset-x': `${hasArtwork ? artOffsetX : 0}%`,
    '--art-offset-y': `${hasArtwork ? artOffsetY : 0}%`,
    '--art-zoom': hasArtwork ? artZoom / 100 : 1,
  } as CSSProperties;
  const goldMask = fullArt && hasArtwork && !artPreview ? mediaUrl(row.goldMaskPath) : null;
  const prismMask = fullArt && hasArtwork && !artPreview ? mediaUrl(row.prismMaskPath) : null;
  const sceneEnabled = fullArt && hasArtwork && !artPreview && (animatedMana || previewScene);
  const hasScene = sceneEnabled && hasLayeredScene(row);
  const layeredPlanes = hasScene ? scenePlanesFor(row, sceneSettings).map(plane => ({
    ...plane,
    source: plane.source ? mediaUrl(plane.source) : null,
  })) : [];
  const flatSettings = sceneSettings.back;
  const flatSource = sceneEnabled && !hasScene && flatSettings
    && Object.values(layerFoilPasses(flatSettings)).some(pass => pass && pass.intensity > 0) ? mediaUrl(row.artPath) : null;
  const scenePlanes: ScenePlaneSource[] = flatSource && flatSettings ? [{
    ...sceneLayers[0]!, source: flatSource, settings: { ...defaultSceneLayer('back'), foilPasses: layerFoilPasses(flatSettings) },
  }] : layeredPlanes;
  const sceneBack = scenePlanes.find(({ id }) => id === 'back')?.source ?? null;
  const sceneMid = scenePlanes.find(({ id }) => id === 'mid')?.source ?? null;
  const sceneFront = scenePlanes.find(({ id }) => id === 'front')?.source ?? null;
  const breakoutPlanes = scenePlanes.filter(({ id, source, settings }) => source && settings.visible
    && (settings.breakout ?? false));
  const arcaneFlairSpeed = fullArt && arcanist ? sceneSettings.back?.arcaneFlairSpeed ?? 0 : 0;
  const sceneBreakout = breakoutPlanes.length > 0;
  const frameFoilIntensity = sceneSettings.back?.frameFoil ?? 0;
  const focusLayer = sceneSettings.back?.focusLayer ?? 'mid';
  const focusDepth = sceneSettings[focusLayer]?.depth ?? defaultSceneLayer(focusLayer).depth;
  const focusPlaneSettings = scenePlanes.find(({ id }) => id === focusLayer)?.settings ?? defaultSceneLayer(focusLayer) as SceneLayerSettings;
  const focusAura = layerFoilPasses(focusPlaneSettings).aura;
  const particlePlanes = scenePlanes.filter(({ id, settings }) => settings.particles && settings.visible
    && (settings.breakout ?? false));
  const hasParticleScene = Boolean(sceneBack && scenePlanes.some(({ id, source }) => id !== 'back' && source) && particlePlanes.length);
  const orbit = (half: 'rear' | 'front') => arcaneFlairSpeed > 0
    ? <ArcaneArtOrbit half={half} speed={arcaneFlairSpeed} animate={motionActive} /> : null;
  const compositedScene = flatSource || (sceneBack && scenePlanes.some(({ id, source }) => id !== 'back' && source));
  const overflowActive = Boolean(sceneBreakout || hasParticleScene);

  useLayoutEffect(() => {
    if (!overflowActive) return;
    const face = faceRef.current;
    const stack = face?.parentElement;
    const panel = face?.querySelector<HTMLElement>('[data-full-art-plate]');
    if (!face || !stack || !panel) return;
    const syncSafeArea = () => {
      if (!face.clientHeight) return;
      stack.style.setProperty('--breakout-bottom', `${100 - panel.offsetTop / face.clientHeight * 100}%`);
    };
    const observer = new ResizeObserver(syncSafeArea);
    observer.observe(face);
    observer.observe(panel);
    syncSafeArea();
    return () => { observer.disconnect(); stack.style.removeProperty('--breakout-bottom'); };
  }, [overflowActive]);

  function startArtworkDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (!editable || !hasArtwork || !event.isPrimary || event.button !== 0 || (event.target instanceof Element && event.target.closest('button'))) return;
    const layer = previewScene && selectedLayer ? selectedLayer : null;
    const position = layer ? sceneSettings[layer] ?? defaultSceneLayer(layer) : { x: artOffsetX, y: artOffsetY };
    const root = event.currentTarget.closest<HTMLElement>('[data-card-stack]') ?? event.currentTarget;
    const drag = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
      startOffsetX: position.x, startOffsetY: position.y, offsetX: position.x, offsetY: position.y, moved: false, layer, root };
    artDragRef.current = drag;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveArtwork(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = artDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    drag.moved ||= Math.abs(event.clientX - drag.startX) > 2 || Math.abs(event.clientY - drag.startY) > 2;
    const zoom = drag.layer ? artZoom / 100 : 1;
    drag.offsetX = Math.max(-50, Math.min(50, drag.startOffsetX + (event.clientX - drag.startX) / Math.max(1, bounds.width * zoom) * (mirrored ? -100 : 100)));
    drag.offsetY = Math.max(-50, Math.min(50, drag.startOffsetY + (event.clientY - drag.startY) / Math.max(1, bounds.height * zoom) * 100));
    if (drag.moved) {
      drag.root.style.setProperty(drag.layer ? '--layer-drag-x' : '--art-drag-x', `${drag.offsetX}%`);
      drag.root.style.setProperty(drag.layer ? '--layer-drag-y' : '--art-drag-y', `${drag.offsetY}%`);
    }
  }

  function endArtworkDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = artDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    artDragRef.current = null;
    drag.root.style.removeProperty('--art-drag-x');
    drag.root.style.removeProperty('--art-drag-y');
    drag.root.style.removeProperty('--layer-drag-x');
    drag.root.style.removeProperty('--layer-drag-y');
    if (!drag.moved || event.type !== 'pointerup') return;
    const x = Math.round(drag.offsetX);
    const y = Math.round(drag.offsetY);
    if (drag.layer) onSceneLayerMove?.(drag.layer, x, y);
    else onArtworkOffsetChange?.(x, y);
  }

  useLayoutEffect(() => {
    const face = faceRef.current;
    if (!fitText || !face) return;
    const fields = [...face.querySelectorAll<HTMLElement>('[data-fit-text]')];
    let frameId = 0;
    const measureContext = document.createElement('canvas').getContext('2d');
    const fitsText = (field: HTMLElement, fontSize: number, maxWidth: number, maxHeight: number, lineRatio: number) => {
      if (!measureContext) return true;
      const computed = getComputedStyle(field);
      measureContext.font = `${computed.fontStyle} ${computed.fontWeight} ${fontSize}px ${computed.fontFamily}`;
      const text = field.textContent ?? '';
      const paragraphs = text.split(/\n+/);
      let lineCount = 0;
      let widestLine = 0;
      for (const paragraph of paragraphs) {
        const words = paragraph.trim().split(/\s+/).filter(Boolean);
        if (!words.length) { lineCount++; continue; }
        let line = '';
        for (const word of words) {
          const candidate = line ? `${line} ${word}` : word;
          const candidateWidth = measureContext.measureText(candidate).width;
          if (line && candidateWidth > maxWidth) {
            widestLine = Math.max(widestLine, measureContext.measureText(line).width);
            lineCount++;
            line = word;
          } else {
            line = candidate;
          }
          if (measureContext.measureText(line).width > maxWidth) {
            // Long unbroken words can wrap at character boundaries in the card frame.
            let fragment = '';
            for (const character of line) {
              const next = fragment + character;
              if (fragment && measureContext.measureText(next).width > maxWidth) {
                widestLine = Math.max(widestLine, measureContext.measureText(fragment).width);
                lineCount++;
                fragment = character;
              } else fragment = next;
            }
            line = fragment;
          }
        }
        widestLine = Math.max(widestLine, measureContext.measureText(line).width);
        lineCount++;
      }
      return widestLine <= maxWidth + 1 && lineCount * fontSize * lineRatio <= maxHeight + 1;
    };
    const fitNow = () => {
      cancelAnimationFrame(frameId);
      for (const field of fields) {
        field.style.removeProperty('font-size');
        const max = Number.parseFloat(getComputedStyle(field).fontSize);
        const min = Number(field.dataset.fitMin ?? 6);
        if (!Number.isFinite(max) || max <= min || !field.clientWidth || !field.clientHeight) continue;
        const computed = getComputedStyle(field);
        const lineHeight = Number.parseFloat(computed.lineHeight);
        const lineRatio = Number.isFinite(lineHeight) ? lineHeight / max : 1.2;
        if (computed.whiteSpace === 'nowrap') {
          const content = document.createRange();
          content.selectNodeContents(field);
          const width = content.getBoundingClientRect().width;
          const size = Math.max(min, Math.min(max, (field.clientWidth - 2) / Math.max(width, 1) * max, (field.clientHeight - 1) / lineRatio));
          if (size < max) field.style.fontSize = `${size.toFixed(2)}px`;
          continue;
        }
        let low = min;
        let high = max;
        let best = min;
        for (let step = 0; step < 8; step++) {
          const candidate = (low + high) / 2;
          if (fitsText(field, candidate, field.clientWidth, field.clientHeight, lineRatio)) { best = candidate; low = candidate; }
          else high = candidate;
        }
        field.style.fontSize = best >= max - 0.5 ? '' : `${best.toFixed(2)}px`;
      }
    };
    const fitAfterResize = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(fitNow);
    };
    const observer = new ResizeObserver(fitAfterResize);
    observer.observe(face);
    fitNow();
    return () => { observer.disconnect(); cancelAnimationFrame(frameId); };
  }, [fitText, fullArt, tier, row.name, row.type, row.element, row.cost, row.nameFontSize, row.typeFontSize, row.elementFontSize, row.ruleFontSize, row.flavourFontSize, row.ruleTextOffsetY, row.flavourTextOffsetY, fullRule, fullFlavour]);

  function text(field: EditableField, className: string, value: string, size: number, style?: CSSProperties) {
    const content = value || (field === 'name' ? '?' : '');
    const styleWithSize = { ...style, '--preview-font-size': `${size}px` } as CSSProperties;
    const canEditText = editable && Boolean(onSelectField);
    const classNameWithEdit = `${styles[className as keyof typeof styles]}${canEditText ? ` ${styles.previewField}` : ''}`;
    const minSize = className === 'printTitle' || className === 'mechanicTitle' ? 8 : className === 'printRules' || className === 'mechanicRules' ? 7 : 6;
    const fit = !fullArt || field === 'name' ? 'true' : undefined;
    return canEditText
      ? <button className={classNameWithEdit} type="button" data-fit-text={fit} data-fit-min={minSize} data-full-art-field={fullArt ? field : undefined} data-composition-guide-target={field === 'name' ? 'title' : undefined} style={styleWithSize} onClick={() => onSelectField?.(field)}>{content}</button>
      : <span className={classNameWithEdit} data-fit-text={fit} data-fit-min={minSize} data-full-art-field={fullArt ? field : undefined} data-composition-guide-target={field === 'name' ? 'title' : undefined} style={styleWithSize}>{content}</span>;
  }

  const rules = fullRule ?? row.ruleTextPreview;
  const flavour = fullFlavour ?? row.flavourTextPreview;
  const compactRules = Boolean(rules && rules.length <= 100 && !rules.includes('\n'));
  const title = text('name', mechanic ? 'mechanicTitle' : 'printTitle', row.name || '?', row.nameFontSize ?? 17);

  return <div className={styles.cardStack} data-card-stack="true" style={framing} data-breakout={sceneBreakout || undefined}
    data-particle-breakout={hasParticleScene && particlePlanes.length ? 'true' : undefined}
    data-scene-motion={previewSceneMotion && motionActive ? 'true' : undefined} data-card-motion={motionActive ? 'active' : 'idle'}
    data-art-mirrored={mirrored || undefined}>
    <div ref={faceRef} className={styles.cardFace} style={fullArt ? cardFrameGeometryStyle : undefined}
      data-generic={!frame ? 'true' : undefined} data-layout={fullArt ? 'full-art' : mechanic ? 'mechanic' : 'standard'} data-frame={fullArt ? fullArtFrame : undefined}>
      {background && <img className={styles.cardBackground} src={background} alt="" loading="lazy" decoding="async" />}
      <div
        className={`${styles.cardArt}${mechanic ? ` ${styles.mechanicArt}` : ''}${hasArtwork ? ` ${styles.hasArtwork}` : art ? ` ${styles.hasClassIcon}` : ` ${styles.noArtwork}`}${editable && hasArtwork ? ` ${styles.artAdjustable}` : ''}`}
        style={framing}
        onPointerDown={editable && hasArtwork ? startArtworkDrag : undefined}
        onPointerMove={editable && hasArtwork ? moveArtwork : undefined}
        onPointerUp={editable && hasArtwork ? endArtworkDrag : undefined}
        onPointerCancel={editable && hasArtwork ? endArtworkDrag : undefined}
        onLostPointerCapture={editable && hasArtwork ? endArtworkDrag : undefined}
      >
        <div className={styles.artSurface}>
        {art ? <img data-artwork-poster src={art} alt="" draggable={false} loading="lazy" decoding="async" /> : <span className={styles.cardPlaceholder} aria-hidden="true">◇</span>}
        {compositedScene
          ? <CardParallax key={scenePlanes.map(({ id, source }) => `${id}:${source ?? ''}`).join('|')}
            planes={scenePlanes.filter(({ id }) => !breakoutPlanes.some(plane => plane.id === id))}
            settings={sceneSettings} selectedLayer={selectedLayer} tier={tier === 'SPEC' ? 'C3' : tier ?? 'C1'}
            behindSubject={orbit('rear')} overSubject={orbit('front')}
            motionActive={motionActive} fanLayers={fanLayers} />
          : (goldMask || prismMask) && <ArtworkMaterials gold={goldMask} prism={prismMask} reactive={motionActive} />}
        </div>
        {editable && onChooseArtwork && <button className={styles.artPickerButton} type="button" onClick={onChooseArtwork} aria-label={hasArtwork ? 'Replace card artwork' : 'Add card artwork'}><span>{hasArtwork ? 'Replace artwork' : 'Add artwork'}</span></button>}
      </div>
      {!compositedScene && <>{orbit('rear')}{orbit('front')}</>}
      {fullArt && (arcanist ? <ArcanistFrame reactive={motionActive} flairSpeed={arcaneFlairSpeed} tier={frameTier} foilIntensity={frameFoilIntensity} /> : bushi
        ? <BushiFrame reactive={motionActive} tier={frameTier} foilIntensity={frameFoilIntensity} />
        : <FullArtFrame fighter={fighter} reactive={motionActive} tier={frameTier} foilIntensity={frameFoilIntensity} />)}
      {frame && <img className={styles.cardFrame} src={frame} alt="" loading="lazy" decoding="async" />}
      {!mechanic && <ManaSlot cost={row.cost || '0'} animated={animatedMana && motionActive} editable={editable && Boolean(onSelectField)} frameSrc={frame} backgroundSrc={fullArt ? null : background} aboveArt={fullArt} onSelectCost={() => onSelectField?.('cost')} />}
      {fullArt ? <FullArtPlate frame={fullArtFrame} title={title} compact={compactRules} rarity={tier === 'SPEC' ? null : tier}
        metadata={<>{text('type', 'printType', row.type || 'Other', row.typeFontSize ?? 6)}{text('element', 'printElement', row.element || 'Neutral', row.elementFontSize ?? 6)}</>}
        rules={(rules || editable) && text('ruleText', 'printRules', rules || 'Write the card rules…', row.ruleFontSize ?? 10)}
        flavour={flavour && text('flavourText', 'printFlavour', flavour, row.flavourFontSize ?? 7)} /> : <>
      {title}
      {!mechanic && text('type', 'printType', row.type || 'Other', row.typeFontSize ?? 6)}
      {text('ruleText', mechanic ? 'mechanicRules' : 'printRules', fullRule ?? (row.ruleTextPreview || 'Write the card rules…'), row.ruleFontSize ?? 10, { top: `calc(var(--rules-top, ${mechanic ? 72 : 64}%) + ${(row.ruleTextOffsetY ?? 0) / 14.84}%)` })}
      {!mechanic && (fullFlavour || (editable && fullFlavour !== undefined) || (!fullArt && fullFlavour !== undefined)) && text('flavourText', 'printFlavour', fullFlavour || 'Flavour text', row.flavourFontSize ?? 7, { top: `calc(var(--flavour-top, 85%) + ${(row.flavourTextOffsetY ?? 0) / 14.84}%)` })}
      {!mechanic && text('element', 'printElement', row.element || 'Neutral', row.elementFontSize ?? 6)}
      </>}
      {fullArt && row.ownerIcon && <img className={fullArtStyles.fullArtEmblem} src={row.ownerIcon} alt="" loading="lazy" decoding="async" />}
    </div>
    {breakoutPlanes.map(({ id, source, settings }, index) => <div key={id} className={styles.breakoutWindow}
      data-art-breakout
      data-over-rules={settings.breakoutOverRules || undefined} style={{ zIndex: 3 + index }}>
      <CardBreakoutPlane layerId={id} source={source!} settings={settings}
      anchorSettings={focusLayer === id ? undefined : focusPlaneSettings}
      anchorSelected={focusLayer !== id && selectedLayer === focusLayer}
      linkedAura={Boolean(settings.inheritFocusAura && focusLayer !== id && focusAura?.intensity)}
      focusDepth={focusDepth} selected={selectedLayer === id} stackOrder={index}
      tier={tier === 'SPEC' ? 'C3' : tier ?? 'C1'} />
    </div>)}
    {hasParticleScene && particlePlanes.length > 0 && <div className={styles.breakoutWindow} style={{ zIndex: 3 + breakoutPlanes.length }}>
    {particlePlanes.map(({ id, settings }, index) => {
      return <CardParticleField key={`breakout-${id}`} layer={id} texture={resolveCardParticleTexture(settings.particleTexture ?? defaultCardParticleTexture)}
        color={settings.particleColor ?? defaultCardParticleColor} layerSettings={settings} focusDepth={focusDepth}
        breakout animate={motionActive} stackOrder={index + 1} />;
    })}
    </div>}
  </div>;
}
