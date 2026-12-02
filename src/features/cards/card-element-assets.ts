import type { CardElement } from './types';

const assetNames: Record<CardElement, string> = {
  '': 'neutral',
  Neutral: 'neutral',
  Fire: 'fire',
  Earth: 'earth',
  Water: 'water',
  Wind: 'wind',
  Nature: 'nature',
  Spiritual: 'spiritual',
  Arcane: 'arcane',
  Profane: 'profane',
  Holy: 'holy',
};

export function cardElementAsset(element: CardElement) {
  return `/media/media_vault/official/final/element/${assetNames[element]}/transparent.png`;
}
