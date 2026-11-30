import { useState, type SyntheticEvent } from 'react';
import { checkArtwork, inspectArtwork } from '../../ui/artwork-files';
import { sceneMediaUrl } from './card-scene';
import styles from './cards.module.css';

type Inspection = { width: number; height: number; alpha: boolean | null; empty: boolean | null; issue: string | null };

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
    const { width, height, pixels } = inspectArtwork(image);
    const role = mask ? 'mask' : cutout ? 'cutout' : 'background';
    const issue = checkArtwork(image, role)?.message ?? null;
    setInspection({ width, height, alpha: pixels?.alpha ?? null, empty: pixels?.empty ?? null, issue });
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
            {inspection.issue && <p>{inspection.issue}</p>}
            {!inspection.issue && inspection.width * 7 === inspection.height * 5 && (inspection.width !== 1000 || inspection.height !== 1400) &&
              <p>Valid 5:7 canvas. Keep this exact canvas and registration for its matching artwork planes and masks.</p>}
          </> : <p>Reading image…</p>}
      </div>
    </div>
  </section>;
}
