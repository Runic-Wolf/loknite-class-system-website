import { FighterFullArtFrame } from './FighterFullArtFrame';
import { NeutralFullArtFrame } from './NeutralFullArtFrame';
import type { CardFrameMetalTier } from './card-rarity-metal';

type Props = { fighter: boolean; reactive: boolean; tier: CardFrameMetalTier; foilIntensity?: number };

/** Keeps the shared neutral frame separate from the Fighter class identity. */
export function FullArtFrame({ fighter, reactive, tier, foilIntensity = 0 }: Props) {
  return fighter
    ? <FighterFullArtFrame reactive={reactive} tier={tier} foilIntensity={foilIntensity} />
    : <NeutralFullArtFrame reactive={reactive} tier={tier} foilIntensity={foilIntensity} />;
}
