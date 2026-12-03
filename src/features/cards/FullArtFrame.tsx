import { FighterFullArtFrame } from './FighterFullArtFrame';
import { NeutralFullArtFrame } from './NeutralFullArtFrame';

type Props = { fighter: boolean; reactive: boolean; bronze: boolean; foilIntensity?: number };

/** Keeps the shared neutral frame separate from the Fighter class identity. */
export function FullArtFrame({ fighter, reactive, bronze, foilIntensity = 0 }: Props) {
  return fighter
    ? <FighterFullArtFrame reactive={reactive} bronze={bronze} foilIntensity={foilIntensity} />
    : <NeutralFullArtFrame reactive={reactive} foilIntensity={foilIntensity} />;
}
