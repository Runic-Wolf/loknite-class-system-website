import { Link } from 'react-router';
import { useEffect, useId, useRef, useState } from 'react';
import type { ClassLineageRoot } from './types';
import { ClassEmblem } from './ClassEmblem';
import styles from './ClassFamilyIconRail.module.css';

export function ClassFamilyIconRail({ items, activeSlot, selectedSlots, sectionLabel, navLabel, heading, instruction, linkLabel, hrefForRoot, onSelectRoot, appearance = 'panel' }: {
  items: ClassLineageRoot[];
  activeSlot: string | null;
  selectedSlots?: string[];
  sectionLabel: string;
  navLabel: string;
  heading: string;
  instruction: string;
  linkLabel: (root: ClassLineageRoot) => string;
  hrefForRoot?: (root: ClassLineageRoot) => string;
  onSelectRoot?: (root: ClassLineageRoot) => void;
  appearance?: 'panel' | 'embedded' | 'toolbar' | 'toolbar-static' | 'gallery-static';
}) {
  const roots = [...items].sort((a, b) => a.position !== undefined && b.position !== undefined
    ? a.position - b.position
    : a.slot.localeCompare(b.slot, undefined, { numeric: true }));
  const trackRef = useRef<HTMLElement>(null);
  const hintId = useId();
  const [scrollEdges, setScrollEdges] = useState({ start: false, end: false });

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const updateEdges = () => {
      const maxScroll = track.scrollWidth - track.clientWidth;
      const start = track.scrollLeft > 1;
      const end = track.scrollLeft < maxScroll - 1;
      setScrollEdges(current => current.start === start && current.end === end ? current : { start, end });
    };
    updateEdges();
    track.addEventListener('scroll', updateEdges, { passive: true });
    const observer = new ResizeObserver(updateEdges);
    observer.observe(track);
    return () => {
      track.removeEventListener('scroll', updateEdges);
      observer.disconnect();
    };
  }, [appearance, roots.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || appearance !== 'panel') return;
    const revealExpandedChoice = (event: TransitionEvent) => {
      if (event.propertyName !== 'flex-basis') return;
      const choice = event.target;
      const choiceClass = styles.choice;
      if (!choiceClass || !(choice instanceof HTMLElement) || !choice.classList.contains(choiceClass)) return;
      if (!choice.matches(':hover, :focus-visible')) return;
      choice.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };

    track.addEventListener('transitionend', revealExpandedChoice);
    return () => track.removeEventListener('transitionend', revealExpandedChoice);
  }, [appearance]);

  const hasMoreFamilies = scrollEdges.start || scrollEdges.end;

  return <section className={styles.rail} data-appearance={appearance} aria-label={sectionLabel}>
    <header className={styles.heading}>
      <div><span className="eyebrow">CLASS FAMILIES</span><strong>{heading}</strong></div>
      <span>{instruction}</span>
    </header>
    <nav
      ref={trackRef}
      className={styles.track}
      aria-label={navLabel}
      aria-describedby={(appearance === 'toolbar' || appearance === 'toolbar-static') && hasMoreFamilies ? hintId : undefined}
      data-scroll-start={scrollEdges.start ? 'true' : undefined}
      data-scroll-end={scrollEdges.end ? 'true' : undefined}
    >
      {roots.map((root, index) => {
        const active = root.slot === activeSlot;
        const selected = selectedSlots?.includes(root.slot) ?? active;
        const name = root.name || 'Name in progress';
        const railEdge = index === 0 ? 'start' : index >= roots.length - 2 ? 'end' : undefined;
        const content = <span className={styles.choiceContent} aria-hidden="true">
          <ClassEmblem src={root.icon} name={name} size={38}
            loading={appearance === 'toolbar-static' || appearance === 'gallery-static' ? 'eager' : 'lazy'} className={styles.icon} />
          <span className={styles.copy}><strong>{name}</strong></span>
        </span>;
        return onSelectRoot ? <button
          className={styles.choice}
          data-action="true"
          data-active={active ? 'true' : undefined}
          data-selected={selected ? 'true' : undefined}
          data-rail-edge={railEdge}
          aria-pressed={selected}
          aria-label={linkLabel(root)}
          title={appearance === 'gallery-static' ? undefined : name}
          type="button"
          onClick={() => onSelectRoot(root)}
          key={root.id}
        >{content}</button> : <Link
          className={styles.choice}
          data-active={active ? 'true' : undefined}
          data-rail-edge={railEdge}
          aria-current={active ? 'page' : undefined}
          aria-label={linkLabel(root)}
          title={appearance === 'gallery-static' ? undefined : name}
          to={hrefForRoot?.(root) ?? '#'}
          key={root.id}
        >{content}</Link>;
      })}
    </nav>
    {(appearance === 'toolbar' || appearance === 'toolbar-static') && hasMoreFamilies && <small id={hintId} className={styles.scrollHint}>Scroll to browse all {roots.length} families</small>}
  </section>;
}
