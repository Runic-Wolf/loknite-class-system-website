import { useId, type CSSProperties } from 'react';
import { useFrameFoil } from './useFrameFoil';
import { cardFrameMetalStops, cardFrameMetals, type CardFrameMetalTier } from './card-rarity-metal';
import styles from './cards.module.css';
import mage from './arcanist-frame.module.css';
import { CARD_FRAME_GEOMETRY } from './frame-kit/geometry';

// Engraved coordinates share the card's 500 × 700 registration grid and the live mana socket.
const plaque = 'M69 31H462L479 53L462 75H69Z';
const rim = 'M22 6H477L494 23V677L477 694H23L6 677V22Z';
const bookLeaf = 'M250 32C242 23 231 17 213 18Q195 20 178 15L186 23L179 26Q202 31 216 27C230 25 240 29 250 34Z';
const sigil = 'M0 -47L40.7 23.5H-40.7ZM0 47L-40.7 -23.5H40.7Z';
const glyphs = [
  'M-2.2 2.8L0 -2.8L2.2 2.8M-1.3 .6H1.3',
  'M-2.4 -2.7L2.4 0L-2.4 2.7M0 -1.5V1.5',
  'M0 -3V3M-2.3 1L0 -1.3L2.3 1',
  'M-2.6 0L0 -2.6L2.6 0L0 2.6ZM0 -1V1',
  'M-2.1 -2.6V2.6M-2.1 -2.6L2.1 -.7L-2.1 1.1',
  'M-2.3 -2.6L2.3 2.6M2.3 -2.6L-2.3 2.6M0 -1V1',
];

function RuneRing({ flairSpeed, animate }: { flairSpeed: number; animate: boolean }) {
  const style = { '--arcane-duration': `${28 - flairSpeed * .21}s` } as CSSProperties;
  return <g transform={`translate(${CARD_FRAME_GEOMETRY.mana.x} ${CARD_FRAME_GEOMETRY.mana.y})`} fill="none">
    <path d={sigil} stroke="#d7afd8" opacity=".62" strokeWidth=".8" />
    <circle r="42" stroke="#c294c5" strokeWidth=".8" />
    <circle r="39.6" stroke="#f1c69f" strokeWidth="1.15" />
    <circle r="32" stroke="#b88dba" strokeWidth="1" />
    <g className={styles.arcaneManaRunes} data-animate={animate && flairSpeed > 0} style={style} stroke="#f0c7a5" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
      {Array.from({ length: 20 }, (_, index) => <path key={index}
        d={glyphs[(index * 7 + Math.floor(index / 3)) % glyphs.length]}
        transform={`rotate(${index * 18}) translate(0 -36)`} />)}
    </g>
  </g>;
}

export function ArcanistFrame({ foilIntensity = 0, reactive = true, flairSpeed = 0, tier }: { foilIntensity?: number; reactive?: boolean; flairSpeed?: number; tier: CardFrameMetalTier }) {
  const id = useId();
  const mana = CARD_FRAME_GEOMETRY.mana;
  const foil = useFrameFoil(reactive && foilIntensity > 0);
  const metal = cardFrameMetals[tier];
  const paint = (name: string) => `url(#${id}-${name})`;
  return <svg ref={foil.svg} className={styles.fullArtFrame} viewBox={CARD_FRAME_GEOMETRY.canvas.viewBox} preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id + '-brass'} x1="0" y1="0" x2=".92" y2=".78">
        {cardFrameMetalStops(metal).map(stop => <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />)}
      </linearGradient>
      <linearGradient id={id + '-enamel'} x1="0" y1="0" x2=".14" y2="1">
        <stop stopColor="#39334d" /><stop offset=".36" stopColor="#252136" /><stop offset="1" stopColor="#111323" />
      </linearGradient>
      <linearGradient id={id + '-vellum'} x1="0" y1="0" x2=".25" y2="1">
        <stop stopColor="#ffecc7" /><stop offset=".42" stopColor="#dcc095" /><stop offset=".7" stopColor="#9a7c63" /><stop offset="1" stopColor="#523f41" />
      </linearGradient>
      <radialGradient ref={foil.gradient} id={id + '-foil'} gradientUnits="userSpaceOnUse" cx="250" cy="300" r="300">
        <stop stopColor="#fff4d9" /><stop offset=".3" stopColor="#ecc5ff" stopOpacity=".82" />
        <stop offset=".65" stopColor="#ffcf98" stopOpacity=".42" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
      <g id={id + '-corner'} fill="none">
        <path d="M5 58V22Q5 17 10 12L17 6Q19 5 24 5H58L44 8H24L10 23V44Z" fill={paint('brass')} stroke="#1c1521" strokeWidth="1.2"/>
        <path d="M13 39V24L24 13H39M15 30Q28 27 29 15" stroke={metal.light} strokeWidth="1.3"/>
        <path d="M18 26L21 20L26 18L23 23Z" fill="#e1c1b0"/>
      </g>
      <g id={id + '-bookHalf'}>
        <path d={bookLeaf} fill={paint('vellum')} stroke="#30202a" strokeWidth="2" strokeLinejoin="round" />
        <path d="M182 19Q199 24 213 21C232 18 241 26 246 31M187 23Q203 27 216 23Q231 21 243 29" fill="none" stroke="#72543f" strokeWidth="1"/>
        <path d="M196 19Q208 20 216 19Q228 18 236 23" fill="none" stroke="#fff0cb" strokeWidth="1.15"/>
      </g>
    </defs>
    <g fill="none">
      <path d={rim} stroke="#171222" strokeWidth="7" opacity=".8"/>
      <path d={rim} stroke={paint('brass')} strokeWidth="1.5"/>
      <path d="M11 118V562M489 118V562" stroke={metal.glint} strokeWidth=".6" opacity=".48"/>
    </g>
    <use href={'#' + id + '-corner'} />
    <use href={'#' + id + '-corner'} transform="translate(500) scale(-1 1)" />
    <use href={'#' + id + '-corner'} transform="translate(0 700) scale(1 -1)" />
    <use href={'#' + id + '-corner'} transform="translate(500 700) scale(-1)" />
    <path d="M153 70H347L334 77Q328 81 325 92H175Q172 81 166 77Z" fill={paint('enamel')} stroke="#17121e" strokeWidth="4"/>
    <path d="M157 73H343Q328 79 324 89H176Q172 79 157 73Z" fill="none" stroke={paint('brass')} strokeWidth="1.3"/>
    <path d="M188 84H228L239 81H261L272 84H312" fill="none" stroke="#ac88ae" strokeWidth="1"/>
    <path d={plaque} fill={paint('brass')} stroke="#1c1420" strokeWidth="4"/>
    <path d="M74 35H459L472.5 53L459 71H74Z" fill={paint('enamel')} stroke="#463646" strokeWidth="1.7"/>
    <path d="M95 38H456L467 53L456 68H95" fill="none" stroke={metal.light} strokeWidth=".85" opacity=".85"/>
    <path d="M448 53L456 45L463 53L456 61Z" fill="#292133" stroke={metal.light} strokeWidth="1.2"/>
    <path d="M453 53L456 48L459 53L456 58Z" fill="#ceaaca"/>
    <path d="M165 29Q195 34 216 30Q237 27 250 35Q263 27 284 30Q305 34 335 29L330 33Q308 38 281 33Q264 31 250 38Q236 31 219 33Q192 38 170 33Z" fill={paint('brass')} stroke="#382632" strokeWidth="1.4"/>
    <use href={'#' + id + '-bookHalf'} />
    <use href={'#' + id + '-bookHalf'} transform="translate(500) scale(-1 1)" />
    <path d="M246 32Q250 38 254 32" fill="none" stroke={metal.glint} strokeWidth="1.4"/>
    <g transform={`translate(${mana.x} ${mana.y})`}>
      <circle r="44.3" fill={paint('brass')} stroke="#241d2c" strokeWidth="2.3"/>
      <circle r="41.3" fill={paint('enamel')} />
      {[0, 90, 180, 270].map(angle => <path key={angle} transform={`rotate(${angle})`} d="M-4 -42L0 -51L4 -42L0 -39Z" fill={paint('brass')} stroke="#37273d" strokeWidth="1.1"/>)}
    </g>
    <RuneRing flairSpeed={flairSpeed} animate={reactive} />
    <circle cx={mana.x} cy={mana.y} r="30" fill="#101724" stroke={paint('brass')} strokeWidth="2" />
    <g fill="none" stroke={paint('foil')} opacity={foilIntensity / 100}>
      <path d={rim} strokeWidth="2" /><path d={plaque} strokeWidth="3.5" />
      <path d={bookLeaf} strokeWidth="2" /><path d={bookLeaf} transform="translate(500) scale(-1 1)" strokeWidth="2"/>
      <circle cx={mana.x} cy={mana.y} r={mana.seatRadius} strokeWidth="3" />
    </g>
  </svg>;
}

export const arcanistBookClass = mage.book;

export function ArcanistGrimoire() {
  return <>
    <span className={mage.grimoire} aria-hidden="true" />
    <span className={mage.bookFold} aria-hidden="true" />
  </>;
}

export function ArcaneArtOrbit({ half, speed, animate }: {
  half: 'rear' | 'front';
  speed: number;
  animate: boolean;
}) {
  const id = useId();
  const duration = `${28 - speed * .21}s`;
  const front = half === 'front';
  const arc = front ? 'M-216 0A216 64 0 0 0 216 0' : 'M-216 0A216 64 0 0 1 216 0';

  return <svg className={styles.arcaneOrbit} data-half={half} data-animate={animate}
    style={{ '--arcane-duration': duration } as CSSProperties}
    viewBox="0 0 500 700" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id} x2="100%" y2="0">
        <stop stopColor="#d290ff" /><stop offset=".42" stopColor="#ffe6b7" /><stop offset="1" stopColor="#deb1ff" />
      </linearGradient>
    </defs>
    {!front && <g transform="translate(250 278)" fill="none" stroke="#e6bfd3" opacity=".48">
      <circle r="157" strokeWidth="2.1" />
      <circle r="139" strokeWidth="1.15" />
      <path d={sigil} transform="scale(2.94)" strokeWidth=".5" />
      <g className={styles.arcaneArtRunes} strokeWidth="1.4" strokeLinecap="round">
        {Array.from({ length: 28 }, (_, index) => <path key={index}
          d={glyphs[(index + Math.floor(index / 4)) % glyphs.length]}
          transform={`rotate(${index * 360 / 28}) translate(0 -148) scale(1.5)`} />)}
      </g>
    </g>}
    <g transform="translate(250 300)">
      <g className={styles.arcaneOrbitRock}>
        <path d={arc} fill="none" stroke="#c08aff" strokeWidth="10" opacity=".22" />
        <path d={arc} fill="none" stroke={`url(#${id})`} strokeWidth="2.6" />
        <path d={arc} transform="scale(.92 .79)" fill="none" stroke="#f9d8f2" strokeWidth="1" opacity=".8" />
        <path d={arc} transform="scale(.97 .9)" className={styles.arcaneOrbitTrail}
          fill="none" stroke="#fff2ce" strokeWidth="1.9" strokeDasharray="2 8 5 9" />
      </g>
    </g>
  </svg>;
}
