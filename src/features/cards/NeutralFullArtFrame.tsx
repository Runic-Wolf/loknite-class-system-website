import { useId } from 'react';
import { useFrameFoil } from './useFrameFoil';
import { cardFrameMetalStops, cardFrameMetals, cardFrameTrimStops, type CardFrameMetalTier } from './card-rarity-metal';
import { CARD_FRAME_GEOMETRY } from './frame-kit/geometry';
import styles from './cards.module.css';

/** Shared neutral frame used until a card selects a class-specific identity. */
export function NeutralFullArtFrame({ reactive, tier, foilIntensity = 0 }: { reactive: boolean; tier: CardFrameMetalTier; foilIntensity?: number }) {
  const id = useId();
  const foil = useFrameFoil(reactive && foilIntensity > 0);
  const paint = (name: string) => `url(#${id}-${name})`;
  const metal = cardFrameMetals[tier];
  const mana = CARD_FRAME_GEOMETRY.mana;

  return <svg ref={foil.svg} className={styles.fullArtFrame} viewBox={CARD_FRAME_GEOMETRY.canvas.viewBox} preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="1">
        {cardFrameMetalStops(metal).map(stop => <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />)}
      </linearGradient>
      <linearGradient id={`${id}-enamel`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#1c3040"/><stop offset=".43" stopColor="#101c28"/><stop offset="1" stopColor="#0a111b"/>
      </linearGradient>
      <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2=".3">
        {cardFrameTrimStops(metal).map(stop => <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />)}
      </linearGradient>
      <radialGradient ref={foil.gradient} id={`${id}-foil`} gradientUnits="userSpaceOnUse" cx="250" cy="300" r="300">
        <stop stopColor="#fff7da" stopOpacity=".96"/><stop offset=".22" stopColor="#9ce9ee" stopOpacity=".72"/>
        <stop offset=".48" stopColor="#e7b8ff" stopOpacity=".46"/><stop offset="1" stopColor="#fff" stopOpacity="0"/>
      </radialGradient>
      <path id={`${id}-corner`} d="M0 50V21L21 0H50L38 4H23L5 23V39Z"/>
    </defs>

    {/* A thin outer shell keeps the full-bleed illustration in charge. */}
    <path d="M20 40L42 16H458L480 40V654L458 680H42L20 654Z" fill="none" stroke="#080d13" strokeWidth="10"/>
    <path d="M19 40L42 16H458L481 40V654L458 680H42L19 654Z" fill="none" stroke={paint('steel')} strokeWidth="2.2"/>
    <path d="M26 44L45 23H455L474 44V650L455 672H45L26 650Z" fill="none" stroke={metal.glint} strokeOpacity=".45" strokeWidth=".8"/>
    <path d="M30 116V575M470 116V575" fill="none" stroke={paint('steel')} strokeWidth="1.2" opacity=".76"/>
    <path d="M34 128V566M466 128V566" fill="none" stroke={metal.glint} strokeWidth=".7" opacity=".32"/>

    {/* The inset title rail leaves the established mana socket unobstructed. */}
    <path d="M77 22H451L480 50L462 83H88L70 64V42Z" fill={paint('steel')} stroke="#090d12" strokeWidth="4" strokeLinejoin="round"/>
    <path d="M84 29H448L469 50L456 76H92L78 61V44Z" fill={paint('enamel')} stroke="#6f7471" strokeWidth="1.15" strokeLinejoin="round"/>
    <path d="M98 34H443L462 50L451 70H97L85 59V46Z" fill="none" stroke={paint('brass')} strokeWidth="1.2" strokeLinejoin="round"/>
    <path d="M108 38H437L454 50L445 65H108" fill="none" stroke={metal.glint} strokeOpacity=".25" strokeWidth=".8"/>
    <path d="M454 42L469 50L456 70L447 66Z" fill={paint('steel')} stroke="#292a2c" strokeWidth="1"/>
    <circle cx="458" cy="50" r="2.2" fill={paint('brass')} stroke="#1a1c20" strokeWidth=".8"/>

    {/* Layered medallion: the mana orb sits inside this shared metal seat. */}
    <g transform={`translate(${mana.x - 53.5} ${mana.y - 53.9})`}>
      <path d="M53.5 5L100 25V57Q100 82 53.5 108Q7 82 7 57V25Z" fill="#080c12" stroke="#090d12" strokeWidth="4"/>
      <path d="M53.5 9L96 28V57Q96 79 53.5 101Q11 79 11 57V28Z" fill={paint('steel')} stroke="#181d22" strokeWidth="1.6"/>
      <path d="M53.5 14L90 30V56Q90 76 53.5 95Q17 76 17 56V30Z" fill={paint('enamel')} stroke={paint('brass')} strokeWidth="1.5"/>
    </g>
    <circle cx={mana.x} cy={mana.y} r="32.8" fill="#0b131b" stroke={metal.glint} strokeOpacity=".78" strokeWidth="1.2"/>
    <circle cx={mana.x} cy={mana.y} r="36.2" fill="none" stroke="#0a1118" strokeWidth="1.2"/>
    {[0, 45, 90, 135, 180, 225, 270, 315].map(angle => <path key={angle}
      d="M-1.8 -43L0 -46L1.8 -43L0 -41Z" transform={`translate(${mana.x} ${mana.y}) rotate(${angle})`}
      fill={paint('brass')} stroke="#17191d" strokeWidth=".6"/>)}

    {/* Four paired corner guards and the lower rail echo the socket's bevel. */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <use href={`#${id}-corner`} transform="translate(25 24)" stroke={paint('brass')} strokeWidth="1.6"/>
      <use href={`#${id}-corner`} transform="translate(475 24) scale(-1 1)" stroke={paint('brass')} strokeWidth="1.6"/>
      <use href={`#${id}-corner`} transform="translate(25 676) scale(1 -1)" stroke={paint('brass')} strokeWidth="1.6"/>
      <use href={`#${id}-corner`} transform="translate(475 676) scale(-1)" stroke={paint('brass')} strokeWidth="1.6"/>
      <path d="M44 683H211M289 683H456" stroke={paint('steel')} strokeWidth="2"/>
      <path d="M48 679H208M292 679H452" stroke={metal.glint} strokeOpacity=".56" strokeWidth=".7"/>
    </g>
    <g fill={paint('brass')} stroke="#11171c" strokeWidth=".8">
      <circle cx="34" cy="633" r="2.4"/><circle cx="466" cy="633" r="2.4"/>
      <circle cx="34" cy="666" r="2.4"/><circle cx="466" cy="666" r="2.4"/>
    </g>
    {foilIntensity > 0 && <g fill="none" stroke={paint('foil')} strokeWidth="4" opacity={foilIntensity / 100}>
      <path d="M20 40L42 16H458L480 40V654L458 680H42L20 654Z"/>
      <path d="M77 22H451L480 50L462 83H88L70 64V42Z"/>
      <path d="M53.5 9L96 28V57Q96 79 53.5 101Q11 79 11 57V28Z"/>
    </g>}
  </svg>;
}
