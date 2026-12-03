import styles from './artwork-depth-glyph.module.css';

type PlaneKind = 'backdrop' | 'atmosphere' | 'depth' | 'subject' | 'foreground' | 'scene';

function planesFor(layers: number): PlaneKind[] {
  if (layers <= 1) return ['scene'];
  if (layers === 2) return ['backdrop', 'subject'];
  if (layers === 3) return ['backdrop', 'subject', 'foreground'];
  if (layers === 4) return ['backdrop', 'atmosphere', 'subject', 'foreground'];
  return ['backdrop', 'atmosphere', 'depth', 'subject', 'foreground'];
}

function PlaneArtwork({ kind }: { kind: PlaneKind }) {
  const completeScene = kind === 'scene';
  return <>
    {(kind === 'backdrop' || completeScene) && <g className={styles.backdrop}>
      <path d="M2 45 12 34l8 7 10-18 9 13 9-8v42H2Z" />
      <path className={styles.ridge} d="m2 48 12-8 8 5 9-7 10 8 7-5 4 3v26H2Z" />
      <path className={styles.horizon} d="M5 53h42" />
      <circle className={styles.star} cx="12" cy="16" r="1.2" />
      <circle className={styles.star} cx="40" cy="13" r="1" />
    </g>}
    {(kind === 'atmosphere' || completeScene) && <g className={styles.atmosphere}>
      <path d="M3 36c9-8 16 7 26-1s15-2 21-8M2 48c10-7 16 4 26-2s14 0 22-8" />
      <circle cx="10" cy="25" r="1.5" />
      <circle cx="43" cy="20" r="1.2" />
    </g>}
    {kind === 'depth' && <g className={styles.depth}>
      <path d="M2 52c9-7 17-7 25-2s14 4 23-3v28H2Z" />
      <path d="M5 59c10-6 18-5 26 0s12 4 16 1" />
    </g>}
    {(kind === 'subject' || completeScene) && <g className={styles.subject}>
      <path d="M19 69c1-9 2-16 7-21l1-7h7l1 7c5 4 7 11 8 21Z" />
      <path className={styles.subjectLight} d="m27 48 4 4 4-4 4 16H23Z" />
      <path d="M26 38c0-6 3-10 7-10s7 4 7 10l-2 5-5 3-5-3Z" />
      <path className={styles.blade} d="m38 51 11-17 1 2-9 20" />
    </g>}
    {(kind === 'foreground' || completeScene) && <g className={styles.foreground}>
      <path d="M-3 58c12-10 19 7 30 0s15-5 28-18" />
      <path className={styles.foregroundGlint} d="M-2 60c12-9 18 6 29 0s15-5 27-18" />
      <path className={styles.spark} d="m45 24 1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5Z" />
    </g>}
  </>;
}

export function ArtworkDepthGlyph({ layers, size = 'tile' }: { layers: number; size?: 'tile' | 'feature' }) {
  const planes = planesFor(layers);
  const x = 19 - (planes.length - 1) * 1.7;
  const y = 12 + (planes.length - 1) * 0.55;

  return <svg className={styles.glyph} data-size={size} viewBox="0 0 96 100" aria-hidden="true" focusable="false">
    {planes.map((kind, index) => <g key={`${kind}-${index}`} className={styles.plane} data-kind={kind}
      transform={`translate(${x + index * 4.1} ${y - index * 2.4})`}>
      <rect className={styles.planeEdge} width="52" height="73" rx="4" />
      <rect className={styles.planeArt} x="2" y="2" width="48" height="69" rx="2.5" />
      <g transform="translate(2 2)"><PlaneArtwork kind={kind} /></g>
      <path className={styles.registration} d="M5 5h5M5 5v5M47 5h-5M47 5v5M5 68h5M5 68v-5M47 68h-5M47 68v-5" />
    </g>)}
    {planes.length > 1 && <>
      <path className={styles.depthAxis} d="M83 36v26m0 0-3-4m3 4 3-4" />
      <circle className={styles.axisPin} cx="83" cy="31" r="2.2" />
    </>}
  </svg>;
}
