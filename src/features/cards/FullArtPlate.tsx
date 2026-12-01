import type { ReactNode } from 'react';
import { ArcanistGrimoire, arcanistBookClass } from './ArcanistFrame';
import { FighterFortress } from './FighterFortress';
import { BushiTorii } from './BushiTorii';
import styles from './cards.module.css';
import bronzeCrystal from './rarity-bronze.svg';
import silverCrystal from './rarity-silver.svg';
import goldCrystal from './rarity-gold.svg';
import raritySocket from './rarity-socket.svg';

export type FullArtFrameStyle = 'arcanist' | 'bushi' | 'fighter' | undefined;

const crystals = {
  C1: { src: bronzeCrystal, metal: 'Bronze' },
  C2: { src: silverCrystal, metal: 'Silver' },
  C3: { src: goldCrystal, metal: 'Gold' },
};

function CardRarityCrystal({ tier }: { tier: keyof typeof crystals }) {
  const { src, metal } = crystals[tier];
  return <div className={styles.fullArtTierSocket} data-rarity-socket>
    <img src={raritySocket} alt="" width="72" height="48" draggable={false} />
    <img className={styles.fullArtTierCrystal} data-tier={tier} src={src} alt={`${tier} ${metal}`} width="72" height="48" draggable={false} />
  </div>;
}

export function FullArtPlate({ frame, title, metadata, rules, flavour, compact, rarity }: {
  frame: FullArtFrameStyle;
  title: ReactNode;
  metadata: ReactNode;
  rules: ReactNode;
  flavour: ReactNode;
  compact: boolean;
  rarity: keyof typeof crystals | null;
}) {
  return <>
    <div className={styles.fullArtTitle} data-full-art-title>{title}</div>
    <div className={frame === 'arcanist' ? `${styles.fullArtCopy} ${arcanistBookClass}` : styles.fullArtCopy}
      data-composition-guide-target="copy"
      data-full-art-plate data-compact-rules={compact}>
      {frame === 'arcanist' && <ArcanistGrimoire />}
      {frame === 'fighter' && <FighterFortress />}
      {frame === 'bushi' && <BushiTorii />}
      <div className={styles.fullArtMeta} data-full-art-meta>{metadata}</div>
      {rules}
      {flavour}
      {rarity && <CardRarityCrystal tier={rarity} />}
    </div>
  </>;
}
