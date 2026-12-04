import { Link } from 'react-router';
import type { ClassLineageRoot } from '../classes/types';
import styles from './class-family-launchpad.module.css';

const tierNames: Record<ClassLineageRoot['tier'], string> = {
  C1: 'Bronze',
  C2: 'Silver',
  C3: 'Gold',
  SPEC: 'Specialization',
};

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || '✦';
}

export function ClassFamilyLaunchpad({ lineages }: { lineages: ClassLineageRoot[] }) {
  return <section className={styles.launchpad} aria-labelledby="class-launchpad-title">
    <div className={styles.heading}>
      <div>
        <span className="eyebrow">CLASS SELECT <i aria-hidden="true">/</i> CAMPAIGN PATHS</span>
        <h2 id="class-launchpad-title">Choose a starting class</h2>
        <p>Each class opens its own path from C1 through C3.</p>
      </div>
      <Link className={styles.matrixLink} to="/?view=classes">Open Class Matrix <span aria-hidden="true">↗</span></Link>
    </div>
    {lineages.length === 0
      ? <p className={styles.empty}>No starting classes are available in this catalog yet.</p>
      : <nav className={styles.classGrid} aria-label="Starting classes">
        {lineages.map((lineage, index) => <Link
          to={`/?view=classes&lineage=${encodeURIComponent(lineage.slot)}`}
          key={lineage.id}
          className={styles.classTile}
          data-tier={lineage.tier.toLowerCase()}
          data-artwork={lineage.artwork ? 'true' : undefined}
        >
          <span className={styles.artwork} aria-hidden="true">
            {lineage.artwork && <img
              src={`/media/${lineage.artwork.split('/').map(encodeURIComponent).join('/')}`}
              alt=""
              width="600"
              height="260"
              loading={index > 7 ? 'lazy' : 'eager'}
              decoding="async"
            />}
          </span>
          <span className={styles.iconWell} aria-hidden="true">
            {lineage.icon
              ? <img src={lineage.icon} alt="" width="52" height="52" loading={index > 7 ? 'lazy' : 'eager'} />
              : <i>{initials(lineage.name)}</i>}
          </span>
          <span className={styles.classCopy}>
            <span className={styles.tier}>{lineage.tier} <i aria-hidden="true">·</i> {tierNames[lineage.tier]}</span>
            <strong>{lineage.name || 'Unnamed class'}</strong>
          </span>
          <span className={styles.arrow} aria-hidden="true">↗</span>
        </Link>)}
      </nav>}
    <div className={styles.footer}><span>{lineages.length}</span> starting classes <i aria-hidden="true">·</i> <span>1 → 2 → 6</span> progression</div>
  </section>;
}
