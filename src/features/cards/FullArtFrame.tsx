import { useEffect, useId, useRef } from 'react';
import styles from './cards.module.css';

// Shared coordinates match the 5:7 card face. Geometry is decorative; the fields stay HTML.
const rim = 'M96 13H460L486 38V649L458 678H42L14 649V96';
const plaque = 'M104 24H453L471 43V76L449 93H104L87 76V43Z';
const banner = 'M104 32H452L465 44V72L445 86H104L92 71V46Z';
const shield = 'M53.5 8L95 27V60Q95 81 53.5 102Q12 81 12 60V27Z';
const fighterBanner = 'M78 24L446 24L480 51L447 82L81 82L65 66V39Z';
const fighterCloth = 'M84 32H443L467 52L442 74H83Z';
const fighterCrest = 'M8 21Q30 22 53.5 9Q77 22 99 21L95 61Q88 88 53.5 106Q19 88 12 61Z';


export function FullArtFrame({ fighter, reactive, bronze, foilIntensity = 0 }: { fighter: boolean; reactive: boolean; bronze: boolean; foilIntensity?: number }) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const shine = useRef<SVGRadialGradientElement>(null);
  const foil = useRef<SVGRadialGradientElement>(null);
  const tint = fighter ? '#844044' : '#575773';
  const tone = fighter ? '#cc8f80' : '#abacd0';

  useEffect(() => {
    const parent = svg.current?.parentElement;
    const gradient = shine.current;
    const foilGradient = foil.current;
    if (!reactive || !parent || !gradient || !foilGradient) return;
    const face = parent;
    const light = gradient;
    const foilLight = foilGradient;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scheduled = 0;
    let point = [142, 105];
    function paint() {
      scheduled = 0;
      light.setAttribute('cx', String(point[0]));
      light.setAttribute('cy', String(point[1]));
      foilLight.setAttribute('cx', String(point[0]));
      foilLight.setAttribute('cy', String(point[1]));
    }
    function schedule() {
      if (!scheduled) scheduled = requestAnimationFrame(paint);
    }
    function track(event: PointerEvent) {
      if (motion.matches || event.pointerType === 'touch') return;
      const bounds = face.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      point = [(event.clientX - bounds.left) / bounds.width * 500, (event.clientY - bounds.top) / bounds.height * 700];
      schedule();
    }
    function reset() {
      point = [142, 105];
      schedule();
    }
    face.addEventListener('pointermove', track, { passive: true });
    face.addEventListener('pointerleave', reset);
    motion.addEventListener('change', reset);
    return () => {
      cancelAnimationFrame(scheduled);
      point = [142, 105];
      paint();
      face.removeEventListener('pointermove', track);
      face.removeEventListener('pointerleave', reset);
      motion.removeEventListener('change', reset);
    };
  }, [reactive]);

  return <svg ref={svg} className={styles.fullArtFrame} data-reactive={reactive || undefined} viewBox="0 0 500 700" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id + '-steel'} x2="100%" y2="100%">
        <stop stopColor="#d8d5ca" /><stop offset=".30" stopColor="#555763" />
        <stop offset=".51" stopColor="#a1a1a5" /><stop offset=".73" stopColor="#3f4049" />
        <stop offset="1" stopColor="#d0b9a7" />
      </linearGradient>
      <linearGradient id={id + '-cloth'} x2="0" y2="100%">
        <stop stopColor={tint} /><stop offset=".46" stopColor={fighter ? '#541b22' : '#303043'} />
        <stop offset="1" stopColor={fighter ? '#271317' : '#191923'} />
      </linearGradient>
      <radialGradient ref={shine} id={id + '-light'} gradientUnits="userSpaceOnUse" cx="142" cy="105" r="220">
        <stop stopColor={bronze ? '#c89474' : '#fff0bb'} stopOpacity={bronze ? '.68' : '.95'} />
        <stop offset=".55" stopColor={bronze ? '#95634c' : '#f9bf7d'} stopOpacity=".30" />
        <stop offset="1" stopColor={bronze ? '#95634c' : '#f9bf7d'} stopOpacity="0" />
      </radialGradient>
      <radialGradient ref={foil} id={id + '-foil'} gradientUnits="userSpaceOnUse" cx="142" cy="105" r="240">
        <stop stopColor="#fff8da" stopOpacity=".95" /><stop offset=".18" stopColor="#8ee8ff" stopOpacity=".78" />
        <stop offset=".38" stopColor="#d092ff" stopOpacity=".66" /><stop offset=".61" stopColor="#fbd078" stopOpacity=".4" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
    </defs>
    {fighter ? <>
      <defs>
        <linearGradient id={id + '-iron'} x1=".12" y1="0" x2=".63" y2="1">
          <stop stopColor="#faf0d7" /><stop offset=".16" stopColor="#7f7971" /><stop offset=".32" stopColor="#eee3c9" />
          <stop offset=".45" stopColor="#69696e" /><stop offset=".52" stopColor="#36363b" />
          <stop offset=".8" stopColor="#9c9391" /><stop offset="1" stopColor="#494047" />
        </linearGradient>
        <linearGradient id={id + '-silk'} x1="0" x2="1" y2=".16">
          <stop stopColor="#350f1d" /><stop offset=".16" stopColor="#76303a" /><stop offset=".39" stopColor="#581822" />
          <stop offset=".67" stopColor="#3b151e" /><stop offset=".87" stopColor="#6e2a31" /><stop offset="1" stopColor="#2a121a" />
        </linearGradient>
        <pattern id={id + '-weave'} width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M-1 1L1 -1M0 5L5 0M4 6L6 4" stroke="#ffe0b6" opacity=".09" strokeWidth=".8" />
        </pattern>
        <path id={id + '-rivet'} d="M-2.6 0L0 -2.6L2.6 0L0 2.6Z" fill="#e4d3ae" stroke="#382b2c" strokeWidth=".8" />
      </defs>
      <path d="M11 140V32L36 10H456L488 38V138M11 560V665L33 686H465L488 664V560" fill="none" stroke="#251d21" strokeWidth="4" />
      <path d="M11 140V32L36 10H456L488 38V138M11 560V665L33 686H465L488 664V560" fill="none" stroke={`url(#${id}-iron)`} strokeWidth="1.8" />
      <path d="M443 67L465 47L472 79L462 75L459 85Z" fill="#51222a" stroke="#2d141b" strokeWidth="2" />
      <path d={fighterBanner} fill={`url(#${id}-iron)`} stroke="#241d23" strokeWidth="4" strokeLinejoin="round" />
      <path d={fighterCloth} fill={`url(#${id}-silk)`} stroke="#24171c" strokeWidth="2.6" />
      <path d={fighterCloth} fill={`url(#${id}-weave)`} />
      <path d="M88 35H441L461 52L440 71H89" fill="none" stroke="#d0aa83" strokeWidth="1" strokeDasharray="3 2" />
      <path d="M97 24H446L479 51M99 80H447" fill="none" stroke="#f8e9cc" opacity=".8" />
      <path d="M429 27L453 51L429 79H439L466 51L440 27Z" fill={`url(#${id}-iron)`} stroke="#342a30" strokeWidth="1.2" />
      <use href={`#${id}-rivet`} x="471" y="51" />
      <path d={fighterCrest} fill={`url(#${id}-iron)`} stroke="#2b2227" strokeWidth="3.5" />
      <path d="M16 28Q38 28 53.5 18Q70 28 91 28L87 60Q81 80 53.5 97Q26 80 20 60Z" fill={`url(#${id}-silk)`} stroke="#e1c5a5" strokeWidth="1.25" />
      <path d="M19 31L27 61L30 36ZM88 31L80 61L77 36ZM37 78L53.5 93L70 78L53.5 86Z" fill={`url(#${id}-iron)`} />
      <circle cx="53.5" cy="53.9" r="33" fill="#252028" stroke={`url(#${id}-iron)`} strokeWidth="4" />
      <use href={`#${id}-rivet`} x="17" y="26" /><use href={`#${id}-rivet`} x="90" y="26" />
      <g fill="none" stroke={`url(#${id}-light)`} strokeWidth="2">
        <path d={fighterBanner} /><path d={fighterCrest} />
      </g>
      <g fill="none" stroke={`url(#${id}-foil)`} strokeWidth="4" opacity={foilIntensity / 100}>
        <path d={fighterBanner} /><path d={fighterCrest} /><circle cx="53.5" cy="53.9" r="33" />
      </g>
    </> : <>
    <path d={rim} fill="none" stroke="#0c0b11" strokeWidth="16" />
    <path d={rim} fill="none" stroke={`url(#${id}-steel)`} strokeWidth="5" />
    <path d={plaque} fill="#161119" stroke={`url(#${id}-steel)`} strokeWidth="4" />
    <path d={banner} fill={`url(#${id}-cloth)`} stroke={tone} strokeOpacity=".7" strokeWidth="1.5" />
    <path d={shield} fill="#151720" stroke={`url(#${id}-steel)`} strokeWidth="4" />
    <circle cx="53.5" cy="53.9" r="37.5" fill="#0a1020" stroke={tint} strokeWidth="3" />
    <g fill={tone}>
      <circle cx="110" cy="59" r="2.4" /><circle cx="449" cy="58" r="2.4" />
      <circle cx="32" cy="661" r="2.4" /><circle cx="468" cy="661" r="2.4" />
    </g>
    <g fill="none" stroke={`url(#${id}-light)`} strokeWidth="3">
      <path d={rim} /><path d={plaque} /><path d={shield} />
    </g>
    <g fill="none" stroke={`url(#${id}-foil)`} strokeWidth="7" opacity={foilIntensity / 100}>
      <path d={rim} /><path d={plaque} /><path d={shield} />
    </g>
    </>}
  </svg>;
}
