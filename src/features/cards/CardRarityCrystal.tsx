import { useId } from 'react';
import styles from './card-rarity-crystal.module.css';

export type CardRarityTier = 'C1' | 'C2' | 'C3';

const tierDetails: Record<CardRarityTier, { metal: string; light: string; mid: string; deep: string; shadow: string; glint: string }> = {
  C1: { metal: 'Bronze', light: '#f5cf98', mid: '#bd7951', deep: '#764331', shadow: '#3e2725', glint: '#fff0d5' },
  C2: { metal: 'Silver', light: '#f6f8fb', mid: '#a9bdcb', deep: '#657f91', shadow: '#344654', glint: '#ffffff' },
  C3: { metal: 'Gold', light: '#fff1b4', mid: '#d3a24c', deep: '#88602a', shadow: '#4b351b', glint: '#fff9df' },
};

/** Shared rarity mount. Tier changes the metal finish, never the crystal's footprint or socket. */
export function CardRarityCrystal({ tier }: { tier: CardRarityTier }) {
  const id = useId().replaceAll(':', '');
  const detail = tierDetails[tier];
  const mountGradient = `rarity-mount-${id}`;
  const gemGradient = `rarity-gem-${id}`;

  return <span className={styles.crystal} data-rarity-crystal data-tier={tier} role="img" aria-label={`${tier} ${detail.metal}`}>
    <svg viewBox="0 0 72 48" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={mountGradient} x1=".2" y1=".05" x2=".78" y2="1">
          <stop stopColor="#f1dfc5" />
          <stop offset=".2" stopColor="#9e8777" />
          <stop offset=".48" stopColor="#30252a" />
          <stop offset=".68" stopColor="#756055" />
          <stop offset="1" stopColor="#d0b394" />
        </linearGradient>
        <linearGradient id={gemGradient} x1=".22" y1=".06" x2=".8" y2=".96">
          <stop stopColor={detail.light} />
          <stop offset=".3" stopColor={detail.mid} />
          <stop offset=".66" stopColor={detail.deep} />
          <stop offset="1" stopColor={detail.light} />
        </linearGradient>
      </defs>

      {/* Shared angular mount is a fixed socket; only the tier metal changes. */}
      <path d="M3 17h16l8-7 9-2 9 2 8 7h16l-5 11H55l-7 9-12 7-12-7-7-9H8Z" fill="#171218" stroke="#09070c" strokeWidth="3" strokeLinejoin="round" />
      <path d="M3 17h16l8-7 9-2 9 2 8 7h16l-5 11H55l-7 9-12 7-12-7-7-9H8Z" fill={`url(#${mountGradient})`} stroke="#c8ad91" strokeWidth=".9" strokeLinejoin="round" />
      <path d="M8 20h10l9-8 8-2 8 2 9 8h10l-2 5h-8l-8 11-9 5-9-5-8-11h-8Z" fill="#17131b" stroke="#493c3d" strokeWidth="1.15" strokeLinejoin="round" />
      <path d="M8 20h8m40 0h8M27 36l9 5 9-5" fill="none" stroke="#e7d2b8" strokeOpacity=".82" strokeWidth=".8" />

      {/* The same shield-cut gem receives bronze, silver or gold metal facets. */}
      <path d="m36 4 18 11-4 14-14 15-14-15-4-14Z" fill={detail.shadow} />
      <path d="m36 5.8 15.2 9.5-3.4 13L36 41.2 24.2 28.3l-3.4-13Z" fill={detail.deep} stroke={detail.glint} strokeOpacity=".84" strokeWidth=".9" strokeLinejoin="round" />
      <path d="m36 8.2 11 7.2-3.4 11.8L36 38 28.4 27.2 25 15.4Z" fill={detail.shadow} stroke={detail.mid} strokeWidth=".8" strokeLinejoin="round" />
      <path d="m36 9.7 9.1 6-9.1 4.6-9.1-4.6Z" fill={`url(#${gemGradient})`} />
      <path d="m26.9 15.7 9.1 4.6-1.3 8.2-5.8-1.6Z" fill={detail.deep} />
      <path d="m45.1 15.7-9.1 4.6 1.3 8.2 5.8-1.6Z" fill={detail.light} fillOpacity=".9" />
      <path d="m28.9 26.9 5.8 1.6 1.3 8.3-7.1-9.6Z" fill={detail.mid} />
      <path d="m43.1 26.9-5.8 1.6-1.3 8.3 7.1-9.6Z" fill={detail.deep} />
      <path d="m36 11.2-9.1 4.5m9.1 4.6-1.3 8.2m1.3-8.2 1.3 8.2m-2.6 0L36 36.8m1.3-8.3L36 36.8" fill="none" stroke={detail.glint} strokeWidth=".7" strokeLinejoin="round" opacity=".82" />
      <path d="m29.2 14.8 5.4-3.6m10.2 3.6 1.2 3.2" fill="none" stroke="#fff" strokeWidth=".9" strokeLinecap="round" opacity=".84" />
    </svg>
  </span>;
}
