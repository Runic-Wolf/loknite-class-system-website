import { useState, type SyntheticEvent } from 'react';
import { sceneMediaUrl } from './card-scene';
import styles from './cards.module.css';

type Inspection = { width: number; height: number; alpha: boolean | null; empty: boolean | null };

export function ArtworkPlanePreview({ path, cutout, label, mask = false }: {
  path: string | undefined;
  cutout: boolean;
  label: string;
  mask?: boolean;
}) {
  const [surface, setSurface] = useState<'checker' | 'light' | 'dark'>('checker');
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [failed, setFailed] = useState(false);
  const source = sceneMediaUrl(path);
  if (!source) return <p className={styles.inlineHint}>Add an image to check its size and transparency.</p>;

  function inspect(event: SyntheticEvent<HTMLImageElement>) {
    const image = event.currentTarget;
    const { naturalWidth: width, naturalHeight: height } = image;
    let alpha: boolean | null = null;
    let empty: boolean | null = null;
    try {
      const sample = document.createElement('canvas');
      sample.width = 96;
      sample.height = 134;
      const context = sample.getContext('2d');
      if (context) {
        context.drawImage(image, 0, 0, sample.width, sample.height);
        const rgba = context.getImageData(0, 0, sample.width, sample.height).data;
        alpha = rgba.some((channel, index) => index % 4 === 3 && channel < 250);
        empty = !rgba.some((channel, index) => index % 4 === 3 && channel > 0);
      }
    } catch {
      // Image dimensions remain available if the browser cannot sample pixels.
    }
    setInspection({ width, height, alpha, empty });
    setFailed(false);
  }

  return <section className={styles.planeInspection} aria-label={label + ' file preview'}>
    <div className={styles.planeThumbnail} data-surface={surface}>
      {!failed && <img src={source} alt={label + ' on the selected backdrop'} onLoad={inspect} onError={() => setFailed(true)} />}
      {failed && <span aria-hidden="true">◇</span>}
    </div>
    <div>
      <strong>{label} file check</strong>
      <div className={styles.effectMode} role="group" aria-label="Preview backdrop">
        {(['checker', 'light', 'dark'] as const).map(mode =>
          <button key={mode} type="button" aria-pressed={surface === mode} onClick={() => setSurface(mode)}>
            {mode === 'checker' ? 'Grid' : mode === 'light' ? 'Light' : 'Dark'}
          </button>)}
      </div>
      <div role="status" className={styles.planeStatus}>
        {failed ? <p className={styles.formError}>This image could not be opened. Check its path or replace it.</p>
          : inspection ? <>
            <p>{inspection.width} × {inspection.height} · {inspection.alpha === null ? 'Transparency unavailable' : inspection.alpha ? 'Transparency detected' : 'Opaque image'}</p>
            {inspection.width * 7 !== inspection.height * 5 && <p>Expected 5:7. The preview crops the edges. Export every plane on the same 1000 × 1400 canvas to keep them aligned.</p>}
            {inspection.width * 7 === inspection.height * 5 && (inspection.width !== 1000 || inspection.height !== 1400) &&
              <p>The aspect ratio matches. The authoring canvas is 1000 × 1400. Use the same dimensions and crop for the artwork and its masks.</p>}
            {inspection.empty && <p>The image is entirely transparent. Export the visible shape and try again.</p>}
            {cutout && inspection.alpha === false && <p>{mask
              ? 'This mask is opaque and applies the effect everywhere. Export white over the target with genuine transparency elsewhere.'
              : 'This file covers the planes behind it. Remove its background and export with real transparency.'}</p>}
            {!cutout && inspection.alpha === true && <p>The background has transparent areas. Fill them so the composition stays solid when it moves.</p>}
          </> : <p>Reading image…</p>}
      </div>
    </div>
  </section>;
}
