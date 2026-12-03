export type CardRarityTier = 'C1' | 'C2' | 'C3';
export type CardFrameMetalTier = CardRarityTier | 'neutral';

export type CardRarityMetal = {
  label: string;
  light: string;
  mid: string;
  deep: string;
  shadow: string;
  glint: string;
};

/** Shared material palette for the rarity crystal and the card frame hardware. */
export const cardRarityMetals: Record<CardRarityTier, CardRarityMetal> = {
  C1: { label: 'Bronze', light: '#f5cf98', mid: '#bd7951', deep: '#764331', shadow: '#3e2725', glint: '#fff0d5' },
  C2: { label: 'Silver', light: '#f6f8fb', mid: '#a9bdcb', deep: '#657f91', shadow: '#344654', glint: '#ffffff' },
  C3: { label: 'Gold', light: '#fff1b4', mid: '#d3a24c', deep: '#88602a', shadow: '#4b351b', glint: '#fff9df' },
};

/** Unranked, independent cards keep the original cool steel frame material. */
export const cardFrameMetals: Record<CardFrameMetalTier, CardRarityMetal> = {
  ...cardRarityMetals,
  neutral: { label: 'Steel', light: '#e1ebf0', mid: '#8296a3', deep: '#586a77', shadow: '#293943', glint: '#f8fcff' },
};

export function cardFrameMetalStops(metal: CardRarityMetal) {
  return [
    { offset: '0%', color: metal.mid },
    { offset: '12%', color: metal.glint },
    { offset: '27%', color: metal.light },
    { offset: '43%', color: metal.deep },
    { offset: '58%', color: metal.shadow },
    { offset: '75%', color: metal.mid },
    { offset: '89%', color: metal.glint },
    { offset: '100%', color: metal.deep },
  ];
}

export function cardFrameTrimStops(metal: CardRarityMetal) {
  return [
    { offset: '0%', color: metal.deep },
    { offset: '18%', color: metal.light },
    { offset: '42%', color: metal.mid },
    { offset: '62%', color: metal.shadow },
    { offset: '82%', color: metal.light },
    { offset: '100%', color: metal.deep },
  ];
}

export function cardFrameFadeStops(metal: CardRarityMetal) {
  return [
    { offset: '0%', color: metal.light, opacity: '1' },
    { offset: '36%', color: metal.mid, opacity: '.69' },
    { offset: '100%', color: metal.deep, opacity: '0' },
  ];
}
