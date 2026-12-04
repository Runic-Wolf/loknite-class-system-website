import type { CSSProperties } from 'react';
import { manaOrbConfig } from '../mana-orb-config';

const canvas = { width: 500, height: 700, viewBox: '0 0 500 700', aspectRatio: '5 / 7' } as const;
const manaSlotWidth = manaOrbConfig.slotWidthPercent / 100;
const manaSlotHeight = manaOrbConfig.slotHeightPercent / 100;

/** Shared registration grid for every full-art card frame. */
export const CARD_FRAME_GEOMETRY = {
  canvas,
  mana: {
    x: canvas.width * (manaOrbConfig.slotOffsetXPercentOfCard / 100 + manaSlotWidth / 2),
    y: canvas.height * (manaOrbConfig.slotOffsetYPercentOfCard / 100 + manaSlotHeight / 2),
    seatRadius: 42,
    orbRadius: Math.min(canvas.width * manaSlotWidth, canvas.height * manaSlotHeight) * manaOrbConfig.diameterPercentOfSlot / 200,
  },
  title: { left: 95, right: 55, top: 36.4, height: 40.6 },
  rarity: { centerX: 250, socketWidth: '16cqi', contentClearance: '8cqi', crystalBottom: '-7.1cqi' },
} as const;

/**
 * CSS variables derived from the same 500 × 700 registration grid used by
 * frame SVGs. The title slot clears the mana seat and shares one right edge
 * across Fighter, Arcanist, Bushi and neutral frames.
 */
export const cardFrameGeometryStyle = {
  '--card-title-inset-left': `${CARD_FRAME_GEOMETRY.title.left / CARD_FRAME_GEOMETRY.canvas.width * 100}%`,
  '--card-title-inset-right': `${CARD_FRAME_GEOMETRY.title.right / CARD_FRAME_GEOMETRY.canvas.width * 100}%`,
  '--card-title-offset-top': `${CARD_FRAME_GEOMETRY.title.top / CARD_FRAME_GEOMETRY.canvas.height * 100}%`,
  '--card-title-height': `${CARD_FRAME_GEOMETRY.title.height / CARD_FRAME_GEOMETRY.canvas.height * 100}%`,
  '--card-rarity-socket-span': CARD_FRAME_GEOMETRY.rarity.socketWidth,
  '--card-rarity-socket-clearance': CARD_FRAME_GEOMETRY.rarity.contentClearance,
  '--card-rarity-crystal-bottom': CARD_FRAME_GEOMETRY.rarity.crystalBottom,
} as CSSProperties;

/** Keep the DOM mana slot and SVG frame anchors derived from the same config. */
export function manaOrbSlotStyle(aboveArt: boolean): CSSProperties {
  return {
    '--mana-slot-offset-x': `${manaOrbConfig.slotOffsetXPercentOfCard}%`,
    '--mana-slot-offset-y': `${manaOrbConfig.slotOffsetYPercentOfCard}%`,
    '--mana-slot-width': `${manaOrbConfig.slotWidthPercent}%`,
    '--mana-slot-height': `${manaOrbConfig.slotHeightPercent}%`,
    '--mana-orb-diameter': `${aboveArt ? 55 : manaOrbConfig.diameterPercentOfSlot}%`,
    '--mana-cost-font': `${manaOrbConfig.costFontCqi}cqi`,
  } as CSSProperties;
}
