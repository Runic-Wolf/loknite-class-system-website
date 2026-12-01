import { Link } from 'react-router';
import type { ClassLineageRoot } from './types';
import styles from './ClassFamilyIconRail.module.css';

export function ClassFamilyIconRail({ items, activeSlot, sectionLabel, navLabel, heading, instruction, linkLabel, hrefForRoot, onSelectRoot, appearance = 'panel' }: {
  items: ClassLineageRoot[];
  activeSlot: string | null;
  sectionLabel: string;
  navLabel: string;
  heading: string;
  instruction: string;
  linkLabel: (root: ClassLineageRoot) => string;
  hrefForRoot?: (root: ClassLineageRoot) => string;
  onSelectRoot?: (root: ClassLineageRoot) => void;
  appearance?: 'panel' | 'embedded' | 'toolbar';
}) {
  const roots = [...items].sort((a, b) => a.position !== undefined && b.position !== undefined
    ? a.position - b.position
    : a.slot.localeCompare(b.slot, undefined, { numeric: true }));
  return <section className={styles.rail} data-appearance={appearance} aria-label={sectionLabel}>
    <header className={styles.heading}>
      <div><span className="eyebrow">CLASS FAMILIES</span><strong>{heading}</strong></div>
      <span>{instruction}</span>
    </header>
    <nav className={styles.track} aria-label={navLabel}>
      {roots.map(root => {
        const active = root.slot === activeSlot;
        const name = root.name || 'Name in progress';
        const content = <span className={styles.choiceContent} aria-hidden="true">
          <span className={styles.icon}>{root.icon ? <img src={root.icon} alt="" width="38" height="38" loading="lazy" /> : <span>◇</span>}</span>
          <span className={styles.copy}><strong>{name}</strong></span>
        </span>;
        return onSelectRoot ? <button
          className={styles.choice}
          data-action="true"
          data-active={active ? 'true' : undefined}
          aria-pressed={active}
          aria-label={linkLabel(root)}
          title={name}
          type="button"
          onClick={() => onSelectRoot(root)}
          key={root.id}
        >{content}</button> : <Link
          className={styles.choice}
          data-active={active ? 'true' : undefined}
          aria-current={active ? 'page' : undefined}
          aria-label={linkLabel(root)}
          title={name}
          to={hrefForRoot?.(root) ?? '#'}
          key={root.id}
        >{content}</Link>;
      })}
    </nav>
  </section>;
}
