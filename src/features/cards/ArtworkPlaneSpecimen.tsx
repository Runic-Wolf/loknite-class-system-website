import { useId } from 'react';
import type { SceneLayer } from './card-scene';
import styles from './ArtworkPlaneSpecimen.module.css';

/** A small, layer-specific preview that makes an empty depth slot legible. */
export function ArtworkPlaneSpecimen({ layer, showAddMark = true }: { layer: SceneLayer; showAddMark?: boolean }) {
  const id = useId().replace(/:/g, '');

  return <span className={styles.specimen} data-plane-specimen data-plane={layer}
    data-add-mark={showAddMark || undefined} aria-hidden="true">
    <svg viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0.8" y2="1">
          <stop stopColor="#243f52" />
          <stop offset=".54" stopColor="#415568" />
          <stop offset="1" stopColor="#111d29" />
        </linearGradient>
        <linearGradient id={`${id}-veil`} x1="0" y1="0" x2="1" y2=".7">
          <stop stopColor="#d5baf6" stopOpacity=".05" />
          <stop offset=".48" stopColor="#c0b3e2" stopOpacity=".62" />
          <stop offset="1" stopColor="#78b5bd" stopOpacity=".08" />
        </linearGradient>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#f3e0aa" />
          <stop offset=".32" stopColor="#96836b" />
          <stop offset=".62" stopColor="#e1d8c6" />
          <stop offset="1" stopColor="#685c56" />
        </linearGradient>
        <radialGradient id={`${id}-halo`} cx=".5" cy=".38" r=".64">
          <stop stopColor="#f3d79a" stopOpacity=".8" />
          <stop offset="1" stopColor="#edb66c" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="100" height="140" fill={`url(#${id}-sky)`} />
      {layer === 'back' && <>
        <circle cx="69" cy="35" r="20" fill={`url(#${id}-halo)`} />
        <circle cx="69" cy="35" r="8" fill="#e4d8be" opacity=".78" />
        <path d="M0 82 22 52l16 20 21-36 20 34 21-16v86H0Z" fill="#536976" />
        <path d="m0 96 19-17 16 13 23-21 19 18 23-14v65H0Z" fill="#314b58" />
        <path d="m0 112 24-11 17 10 19-16 18 12 22-8v41H0Z" fill="#1a2e39" />
        <path d="M7 91 22 79l9 8m29-24 11-13 11 17" fill="none" stroke="#c4b994" strokeOpacity=".48" strokeWidth="1.2" />
        <g fill="#f3d99d"><circle cx="19" cy="29" r="1.2"/><circle cx="34" cy="19" r=".8"/><circle cx="84" cy="65" r="1"/></g>
      </>}

      {layer === 'smoke' && <>
        <rect width="100" height="140" fill="#333147" opacity=".28" />
        <path d="M-8 72c20-27 31 12 50-7s33-8 67-31" fill="none" stroke={`url(#${id}-veil)`} strokeWidth="17" strokeLinecap="round" />
        <path d="M-6 94c20-25 35 8 53-8s30-2 61-24" fill="none" stroke="#baa9dd" strokeOpacity=".42" strokeWidth="6" strokeLinecap="round" />
        <path d="M8 41c12 8-7 17 4 25m28-49c13 8-7 17 4 25m29 34c12 8-7 17 4 25" fill="none" stroke="#eeddb0" strokeOpacity=".68" strokeWidth="1.2" />
        <g fill="#f2d99f"><circle cx="22" cy="63" r="1.8"/><circle cx="72" cy="31" r="1.1"/><circle cx="81" cy="103" r="1.6"/><circle cx="34" cy="117" r=".9"/></g>
      </>}

      {layer === 'mid' && <>
        <ellipse cx="50" cy="63" rx="36" ry="48" fill={`url(#${id}-halo)`} opacity=".62" />
        <path d="M24 132c2-28 8-43 21-52l1-12h9l2 12c13 9 19 24 21 52Z" fill="#1a202b" stroke="#bca66e" strokeWidth="1.3" />
        <path d="m36 88 14 10 14-10 8 35H28Z" fill="#39434a" stroke="#e3d0a2" strokeOpacity=".72" strokeWidth="1" />
        <path d="M39 57c0-15 5-25 13-25s13 10 13 25l-4 14-9 7-9-7Z" fill="#17212c" stroke={`url(#${id}-steel)`} strokeWidth="1.6" />
        <path d="m36 58 5-22 10-10 14 10 4 21-9-9-10-2-7 4Z" fill="#39444c" stroke="#d5c28f" strokeWidth="1.4" />
        <path d="m42 51 9-4 10 3" fill="none" stroke="#d4b876" strokeOpacity=".76" strokeWidth="1.5" />
        <path d="M23 104 10 83m67 21 12-23" fill="none" stroke="#d7c494" strokeOpacity=".64" strokeWidth="2" />
      </>}

      {layer === 'front' && <>
        <path d="M-15 117c26-11 42-17 66-43 16-17 32-26 59-34" fill="none" stroke="#101920" strokeWidth="19" strokeLinecap="round" />
        <path d="M-15 111c26-11 42-17 66-43 16-17 32-26 59-34" fill="none" stroke={`url(#${id}-steel)`} strokeWidth="7" strokeLinecap="round" />
        <path d="M-12 109c24-11 42-18 64-42 17-17 33-26 56-33" fill="none" stroke="#fff1cf" strokeOpacity=".78" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M0 140 16 99l9 17 14-8 18 32Zm100 0-13-43-11 20-12-7-15 30Z" fill="#151d27" stroke="#bf9d64" strokeOpacity=".82" strokeWidth="1.3" />
        <path d="m18 95 4 8 8 3-8 3-4 8-3-8-8-3 8-3Z" fill="#eed79f" />
      </>}

      {layer !== 'back' && layer !== 'smoke' && layer !== 'mid' && layer !== 'front' && <>
        <path d="M0 105 24 73l18 19 18-34 18 34 22-19v67H0Z" fill="#314956" stroke="#c4a667" strokeOpacity=".72" />
        <circle cx="50" cy="52" r="21" fill="none" stroke="#e6cc8e" strokeOpacity=".8" />
        <path d="M50 27v50M25 52h50m-42-18 34 36m0-36L33 70" stroke="#ead69e" strokeOpacity=".68" strokeWidth="1.2" />
        <circle cx="50" cy="52" r="4" fill="#e9ce8b" />
      </>}
    </svg>
    {showAddMark && <span className={styles.addMark} data-plane-add-mark>＋</span>}
  </span>;
}
