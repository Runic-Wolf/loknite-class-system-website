import { useEffect, useId, useRef, useState } from 'react';
import type { CardElement } from './types';
import styles from './CardFilterBar.module.css';

const elementAssetNames: Record<CardElement, string> = {
  '': 'neutral',
  Neutral: 'neutral', Fire: 'fire', Earth: 'earth', Water: 'water', Wind: 'wind',
  Nature: 'nature', Spiritual: 'spiritual', Arcane: 'arcane', Profane: 'profane', Holy: 'holy',
};

function elementAsset(element: CardElement) {
  return `/media/media_vault/official/final/element/${elementAssetNames[element]}/transparent.png`;
}

export function CardElementFilterRail({ options, selected, onChange }: {
  options: readonly CardElement[];
  selected: readonly CardElement[];
  onChange: (elements: CardElement[]) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const hintId = useId();
  const [scrollEdges, setScrollEdges] = useState({ start: false, end: false });
  const hasMoreElements = scrollEdges.start || scrollEdges.end;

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
  }, [options.length]);

  function toggle(element: CardElement) {
    onChange(selected.includes(element) ? selected.filter(item => item !== element) : [...selected, element]);
  }

  return <div className={styles.hudFilterGroup} role="group" aria-label="Filter by element"
    aria-describedby={hasMoreElements ? hintId : undefined}
    data-scroll-start={scrollEdges.start ? 'true' : undefined}
    data-scroll-end={scrollEdges.end ? 'true' : undefined}>
    <div className={styles.hudElementChoices} ref={trackRef}>
      {options.map(element => <button
        className={styles.hudElementChoice}
        data-selected={String(selected.includes(element))}
        type="button"
        key={element || 'neutral'}
        aria-label={element || 'Any element'}
        aria-pressed={selected.includes(element)}
        title={element || 'Any element'}
        onClick={() => toggle(element)}
      ><img src={elementAsset(element)} alt="" width="26" height="26" loading="lazy" /></button>)}
    </div>
    {hasMoreElements && <span className="sr-only" id={hintId}>Swipe or scroll horizontally to browse all elements.</span>}
  </div>;
}
