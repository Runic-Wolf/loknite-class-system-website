import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ArcanistGrimoire, arcanistBookClass } from './ArcanistFrame';
import { FighterFortress } from './FighterFortress';
import { BushiTorii } from './BushiTorii';
import styles from './full-art-plate.module.css';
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
  const copyRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const copy = copyRef.current;
    const content = contentRef.current;
    const face = copy?.parentElement;
    if (!copy || !content || !face) return;

    const syncHeight = () => {
      const copyStyle = getComputedStyle(copy);
      const verticalChrome = ['padding-top', 'padding-bottom', 'border-top-width', 'border-bottom-width']
        .reduce((total, property) => total + (Number.parseFloat(copyStyle.getPropertyValue(property)) || 0), 0);
      const minimum = copy.clientWidth * .25;
      const maximum = face.clientHeight * .8;
      const contentHeight = content.getBoundingClientRect().height + verticalChrome;
      const height = Math.min(maximum, Math.max(minimum, contentHeight));
      copy.style.setProperty('--full-art-copy-height', `${height}px`);
      copy.dataset.contentOverflow = contentHeight > maximum + 1 ? 'true' : 'false';
    };

    const observer = new ResizeObserver(syncHeight);
    observer.observe(content);
    syncHeight();
    return () => observer.disconnect();
  }, []);

  return <>
    <div className={styles.fullArtTitle} data-frame={frame ?? 'neutral'} data-full-art-title>{title}</div>
    <div ref={copyRef} className={frame === 'arcanist' ? `${styles.fullArtCopy} ${arcanistBookClass}` : styles.fullArtCopy}
      data-frame={frame ?? 'neutral'}
      data-composition-guide-target="copy"
      data-full-art-plate data-compact-rules={compact}>
      {frame === 'arcanist' && <ArcanistGrimoire />}
      {frame === 'fighter' && <FighterFortress />}
      {frame === 'bushi' && <BushiTorii />}
      <div ref={contentRef} className={styles.fullArtCopyContent} data-full-art-copy-content>
        <div className={styles.fullArtMeta} data-full-art-meta>{metadata}</div>
        {rules}
        {flavour}
      </div>
      {rarity && <CardRarityCrystal tier={rarity} />}
    </div>
  </>;
}
