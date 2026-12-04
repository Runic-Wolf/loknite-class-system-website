import { useEffect, useId, useRef } from 'react';
import { cardFrameMetalStops, cardFrameMetals, type CardFrameMetalTier } from './card-rarity-metal';
import { CARD_FRAME_GEOMETRY } from './frame-kit/geometry';
import styles from './cards.module.css';

const fighterBanner = 'M78 24L446 24L480 51L447 82L81 82L65 66V39Z';
const fighterCloth = 'M84 32H443L467 52L442 74H83Z';
const fighterCrest = 'M8 21Q30 22 53.5 9Q77 22 99 21L95 61Q88 88 53.5 106Q19 88 12 61Z';

export function FighterFullArtFrame({ reactive, tier, foilIntensity = 0 }: { reactive: boolean; tier: CardFrameMetalTier; foilIntensity?: number }) {
  const mana = CARD_FRAME_GEOMETRY.mana;
  const crestOffset = `translate(${mana.x - 53.5} ${mana.y - 53.9})`;
  const id = useId();
  const metal = cardFrameMetals[tier];
  const svg = useRef<SVGSVGElement>(null);
  const shine = useRef<SVGRadialGradientElement>(null);
  const foil = useRef<SVGRadialGradientElement>(null);

  useEffect(() => {
    const face = svg.current?.parentElement;
    const light = shine.current;
    const foilLight = foil.current;
    if (!reactive || !face || !light || !foilLight) return;
    const cardFace = face;
    const lightGradient = light;
    const foilGradient = foilLight;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scheduled = 0;
    let point = [142, 105];
    function paint() {
      scheduled = 0;
      lightGradient.setAttribute('cx', String(point[0]));
      lightGradient.setAttribute('cy', String(point[1]));
      foilGradient.setAttribute('cx', String(point[0]));
      foilGradient.setAttribute('cy', String(point[1]));
    }
    function schedule() { if (!scheduled) scheduled = requestAnimationFrame(paint); }
    function track(event: PointerEvent) {
      if (motion.matches || event.pointerType === 'touch') return;
      const bounds = cardFace.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      point = [(event.clientX - bounds.left) / bounds.width * 500, (event.clientY - bounds.top) / bounds.height * 700];
      schedule();
    }
    function reset() { point = [142, 105]; schedule(); }
    cardFace.addEventListener('pointermove', track, { passive: true });
    cardFace.addEventListener('pointerleave', reset);
    motion.addEventListener('change', reset);
    return () => {
      cancelAnimationFrame(scheduled);
      point = [142, 105];
      paint();
      cardFace.removeEventListener('pointermove', track);
      cardFace.removeEventListener('pointerleave', reset);
      motion.removeEventListener('change', reset);
    };
  }, [reactive]);

  return <svg ref={svg} className={styles.fullArtFrame} data-reactive={reactive || undefined} viewBox={CARD_FRAME_GEOMETRY.canvas.viewBox} preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id + '-iron'} x1=".12" y1="0" x2=".63" y2="1">
        {cardFrameMetalStops(metal).map(stop => <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />)}
      </linearGradient>
      <linearGradient id={id + '-silk'} x1="0" x2="1" y2=".16">
        <stop stopColor="#350f1d"/><stop offset=".16" stopColor="#76303a"/><stop offset=".39" stopColor="#581822"/>
        <stop offset=".67" stopColor="#3b151e"/><stop offset=".87" stopColor="#6e2a31"/><stop offset="1" stopColor="#2a121a"/>
      </linearGradient>
      <radialGradient ref={shine} id={id + '-light'} gradientUnits="userSpaceOnUse" cx="142" cy="105" r="220">
        <stop stopColor={metal.glint} stopOpacity=".88"/>
        <stop offset=".32" stopColor={metal.light} stopOpacity=".48"/>
        <stop offset=".65" stopColor={metal.mid} stopOpacity=".22"/>
        <stop offset="1" stopColor={metal.deep} stopOpacity="0"/>
      </radialGradient>
      <radialGradient ref={foil} id={id + '-foil'} gradientUnits="userSpaceOnUse" cx="142" cy="105" r="240">
        <stop stopColor="#fff8da" stopOpacity=".95"/><stop offset=".18" stopColor="#8ee8ff" stopOpacity=".78"/>
        <stop offset=".38" stopColor="#d092ff" stopOpacity=".66"/><stop offset=".61" stopColor="#fbd078" stopOpacity=".4"/><stop offset="1" stopColor="#fff" stopOpacity="0"/>
      </radialGradient>
      <pattern id={id + '-weave'} width="5" height="5" patternUnits="userSpaceOnUse">
        <path d="M-1 1L1 -1M0 5L5 0M4 6L6 4" stroke={metal.glint} opacity=".09" strokeWidth=".8"/>
      </pattern>
      <path id={id + '-rivet'} d="M-2.6 0L0 -2.6L2.6 0L0 2.6Z" fill={metal.light} stroke={metal.shadow} strokeWidth=".8"/>
    </defs>
    <path d="M11 140V32L36 10H456L488 38V138M11 560V665L33 686H465L488 664V560" fill="none" stroke="#251d21" strokeWidth="4"/>
    <path d="M11 140V32L36 10H456L488 38V138M11 560V665L33 686H465L488 664V560" fill="none" stroke={`url(#${id}-iron)`} strokeWidth="1.8"/>
    <path d="M443 67L465 47L472 79L462 75L459 85Z" fill="#51222a" stroke="#2d141b" strokeWidth="2"/>
    <path d={fighterBanner} fill={`url(#${id}-iron)`} stroke="#241d23" strokeWidth="4" strokeLinejoin="round"/>
    <path d={fighterCloth} fill={`url(#${id}-silk)`} stroke="#24171c" strokeWidth="2.6"/>
    <path d={fighterCloth} fill={`url(#${id}-weave)`}/>
    <path d="M88 35H441L461 52L440 71H89" fill="none" stroke={metal.light} strokeWidth="1" strokeDasharray="3 2"/>
    <path d="M97 24H446L479 51M99 80H447" fill="none" stroke={metal.glint} opacity=".8"/>
    <path d="M429 27L453 51L429 79H439L466 51L440 27Z" fill={`url(#${id}-iron)`} stroke="#342a30" strokeWidth="1.2"/>
    <use href={`#${id}-rivet`} x="471" y="51"/>
    <g transform={crestOffset}>
      <path d={fighterCrest} fill={`url(#${id}-iron)`} stroke="#2b2227" strokeWidth="3.5"/>
      <path d="M16 28Q38 28 53.5 18Q70 28 91 28L87 60Q81 80 53.5 97Q26 80 20 60Z" fill={`url(#${id}-silk)`} stroke={metal.glint} strokeWidth="1.25"/>
      <path d="M19 31L27 61L30 36ZM88 31L80 61L77 36ZM37 78L53.5 93L70 78L53.5 86Z" fill={`url(#${id}-iron)`}/>
    </g>
    <circle cx={mana.x} cy={mana.y} r="33" fill="#252028" stroke={`url(#${id}-iron)`} strokeWidth="4"/>
    <g transform={crestOffset}>
      <use href={`#${id}-rivet`} x="17" y="26"/><use href={`#${id}-rivet`} x="90" y="26"/>
      <path d={fighterCrest} fill="none" stroke={`url(#${id}-light)`} strokeWidth="2"/>
    </g>
    <path d={fighterBanner} fill="none" stroke={`url(#${id}-light)`} strokeWidth="2"/>
    <g fill="none" stroke={`url(#${id}-foil)`} strokeWidth="4" opacity={foilIntensity / 100}>
      <path d={fighterBanner}/><path d={fighterCrest} transform={crestOffset}/><circle cx={mana.x} cy={mana.y} r="33"/>
    </g>
  </svg>;
}
