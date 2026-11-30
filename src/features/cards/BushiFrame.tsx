import { useId } from 'react';
import { useFrameFoil } from './useFrameFoil';
import styles from './cards.module.css';
import './bushi-frame.css';

const roof = 'M115 9Q172 24 251 23Q327 24 391 9L384 22Q336 38 252 36Q169 38 122 22Z';
const plaque = 'M62 34H455Q467 35 479 53Q474 69 458 80H325Q316 80 307 91H193Q184 80 174 80H62Z';
const nameplate = 'M80 39H452Q464 40 473 54Q468 66 455 74H80Z';
const stamp = 'M-4 -34C-10 -39 -8 -44 -2 -48L0 -45L2 -48C8 -44 10 -39 4 -34Q0 -32 -4 -34Z';

export function BushiFrame({ animateFlair, foilIntensity = 0, reactive = true }: { animateFlair: boolean; foilIntensity?: number; reactive?: boolean }) {
  const id = useId();
  const foil = useFrameFoil(reactive && foilIntensity > 0);
  const paint = (name: string) => `url(#${id}-${name})`;
  const ref = (name: string) => `#${id}-${name}`;

  return <svg ref={foil.svg} className={styles.fullArtFrame} viewBox="0 0 500 700" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id + '-brass'} x1="0%" y1="0%" x2="95%" y2="32%">
        <stop stopColor="#77513b"/><stop offset=".11" stopColor="#f9dfab"/><stop offset=".25" stopColor="#ad8464"/>
        <stop offset=".44" stopColor="#ffe8b3"/><stop offset=".6" stopColor="#ae8467"/>
        <stop offset=".78" stopColor="#79605d"/><stop offset=".91" stopColor="#e7cc99"/><stop offset="1" stopColor="#8c6754"/>
      </linearGradient>
      <linearGradient id={id + '-rail'} x2="0" y2="1">
        <stop stopColor="#d0ae88"/><stop offset=".36" stopColor="#aa8b7a" stopOpacity=".69"/><stop offset="1" stopColor="#887182" stopOpacity="0"/>
      </linearGradient>
      <linearGradient id={id + '-lacquer'} x2=".12" y2="1">
        <stop stopColor="#64485d"/><stop offset=".19" stopColor="#382338"/><stop offset=".46" stopColor="#302133"/>
        <stop offset=".5" stopColor="#291d2d"/><stop offset=".94" stopColor="#18141e"/><stop offset="1" stopColor="#453642"/>
      </linearGradient>
      <linearGradient id={id + '-roof'} x2=".05" y2="1">
        <stop stopColor="#c4a7bb"/><stop offset=".18" stopColor="#756378"/><stop offset=".42" stopColor="#463548"/>
        <stop offset=".78" stopColor="#281e2c"/><stop offset="1" stopColor="#100e18"/>
      </linearGradient>
      <linearGradient id={id + '-flower'} x2=".65" y2="1">
        <stop stopColor="#f7d3de"/><stop offset=".38" stopColor="#cf9fb9"/><stop offset=".82" stopColor="#9a6f91"/><stop offset="1" stopColor="#5b4564"/>
      </linearGradient>
      <pattern id={id + '-waves'} width="26" height="13" patternUnits="userSpaceOnUse">
        <path d="M-13 0a13 13 0 0 1 26 0a13 13 0 0 1 26 0M-9 0a9 9 0 0 1 18 0m8 0a9 9 0 0 1 18 0M0 13a13 13 0 0 1 26 0M4 13a9 9 0 0 1 18 0M8 13a5 5 0 0 1 10 0" fill="none" stroke="#ead0ab" strokeWidth=".75"/>
      </pattern>
      <linearGradient id={id + '-fade'}>
        <stop stopColor="white"/><stop offset=".19" stopColor="#383838"/><stop offset=".55" stopColor="#131313"/><stop offset=".9" stopColor="#858585"/><stop offset="1" stopColor="white"/>
      </linearGradient>
      <mask id={id + '-pattern-fade'}><path d={nameplate} fill={paint('fade')}/></mask>
      <clipPath id={id + '-roof-cut'}><path d={roof}/></clipPath>
      <path id={id + '-bloom-petal'} d="M0 .8C-4.3-.6-7.1-5.1-4.2-9.5L-.9-8.5L1.1-11.6C5.8-9.7 6.4-3.8 0 .8Z"/>
      <g id={id + '-blossom'} fill={paint('flower')} stroke="#492f4a" strokeWidth=".85" strokeLinejoin="round">
        {[0,72,144,216,288].map(angle => <use key={angle} href={ref('bloom-petal')} transform={`rotate(${angle})`}/>)}
        <g fill="none" stroke="#f1cfaa" strokeWidth=".7"><path d="M0 0l-2-3m2 3l3-2M0 0l.2 3.4M0 0l-3 1"/></g>
        <circle r="1.25" fill="#f2d9ad" stroke="none"/>
      </g>
      <path id={id + '-drifting-petal'} d="M-7 4C-7-2-2-6 6-8L5-4L8-5Q6 4-7 4Z" fill={paint('flower')} stroke="#eed0db" strokeWidth=".55"/>
      <radialGradient ref={foil.gradient} id={id + '-foil'} gradientUnits="userSpaceOnUse" cx="250" cy="300" r="300">
        <stop stopColor="#fffbea"/><stop offset=".22" stopColor="#f1bffa" stopOpacity=".76"/><stop offset=".53" stopColor="#9fd9e0" stopOpacity=".42"/><stop offset="1" stopColor="#fff" stopOpacity="0"/>
      </radialGradient>
    </defs>

    {/* The rail fades out below the shoulders, leaving the illustration full bleed. */}
    <path d="M10 217V35L31 14H93M490 217V35L469 14H408" fill="none" stroke={paint('rail')} strokeWidth="3" opacity=".30"/>
    <path d="M10 217V35L31 14H93M490 217V35L469 14H408" fill="none" stroke={paint('rail')} strokeWidth="1.3"/>
    <g fill={paint('roof')} stroke="#1a1420" strokeWidth="2">
      <path d="M165 20H181L179 43H165ZM323 20H339V43H325Z"/>
      <path d="M149 31Q252 40 354 30L348 36Q251 46 155 37Z" strokeWidth="1.25"/>
    </g>
    <path d={roof} fill={paint('roof')} stroke="#18111d" strokeWidth="3"/>
    <g clipPath={paint('roof-cut')} stroke="#170f20" strokeWidth="2" opacity=".74">
      {Array.from({length: 24}, (_, i) => {
        const x = 116 + i * 12;
        return <path key={x} d={`M${x} 10l${(x - 252) / 26} 31`}/>;
      })}
    </g>
    <g fill="none">
      <path d="M115 9Q172 24 251 23Q327 24 391 9" stroke={paint('brass')} strokeWidth="2.5"/>
      <path d="M119 18Q250 48 387 17" stroke="#211824" strokeWidth="3.6"/>
      <path d="M122 21Q251 51 384 20" stroke={paint('brass')} strokeWidth="1.55"/>
    </g>
    <path d={plaque} transform="translate(0 2)" fill="#100d17" stroke="#100b12" strokeWidth="5"/>
    <path d={plaque} fill={paint('roof')} stroke={paint('brass')} strokeWidth="2.2"/>
    <path d={nameplate} fill={paint('lacquer')} stroke="#1e1422" strokeWidth="3.8"/>
    <path d={nameplate} fill={paint('waves')} opacity=".32" mask={paint('pattern-fade')}/>
    <path d={nameplate} fill="none" stroke={paint('brass')} strokeWidth="1"/>
    <path d="M186 78Q191 79 195 85H305Q309 79 314 78M200 88H300" fill="none" stroke="#b5967f" strokeWidth="1"/>
    <path d="M238 85l12-2.6 12 2.6-12 2.6z" fill={paint('brass')}/>
    <g transform="translate(52.5 52.5)">
      <circle cy="2" r="42" fill="#160e18" stroke="#100c13" strokeWidth="3"/>
      <circle r="42" fill={paint('roof')} stroke={paint('brass')} strokeWidth="3"/>
      <circle r="38.1" fill="#382635" stroke="#211923" strokeWidth="1.5"/>
      {Array.from({length: 10}, (_, i) =>
        <path key={i} d="M-9-36Q-4-41 0-37T9-36M-2-35q2 2.5 4 0" fill="none" stroke={paint('brass')} strokeWidth="1.2" transform={`rotate(${i * 36})`}/>)}
      <circle r="32.7" fill="#14111c" stroke={paint('brass')} strokeWidth="2.4"/>
      {[0,90,180,270].map(angle => <path key={angle} d={stamp} transform={`rotate(${angle})`} fill={paint('brass')} stroke="#322535" strokeWidth="1"/>)}
      <circle r="30.9" fill="none" stroke="#987788" strokeWidth=".9"/>
    </g>
    <g strokeLinecap="round">
      <path d="M489 26Q478 32 471 46Q461 64 447 71M478 34Q465 38 458 33M467 53Q479 54 484 47M459 63Q451 60 445 61" fill="none" stroke="#211725" strokeWidth="4.1"/>
      <path d="M488 26Q478 33 471 46Q461 64 447 71M478 34Q466 38 458 33M467 53Q479 54 484 47" fill="none" stroke={paint('brass')} strokeWidth="1.6"/>
      <use href={ref('blossom')} transform="translate(473 45) rotate(22) scale(.91)"/>
      <use href={ref('blossom')} transform="translate(457 63) rotate(-21) scale(.65)"/>
      <use href={ref('drifting-petal')} transform="translate(460 34) rotate(47) scale(.52)"/>
    </g>
    <g data-bushi-flair={animateFlair ? 'true' : undefined}>
      <g transform="translate(443 78) rotate(8) scale(.72)"><g className={styles.bushiPetal}><use href={ref('drifting-petal')}/></g></g>
      <g transform="translate(467 96) rotate(45) scale(.6)"><g className={styles.bushiPetal}><use href={ref('drifting-petal')}/></g></g>
      <g transform="translate(432 89) rotate(-20) scale(.42)"><g className={styles.bushiPetal}><use href={ref('drifting-petal')}/></g></g>
    </g>
    <g fill="none" stroke={paint('foil')} strokeWidth="3" opacity={foilIntensity / 100}>
      <path d={plaque}/><path d={roof}/><circle cx="52.5" cy="52.5" r="41.8"/>
    </g>
  </svg>;
}
