import { useEffect, useState, type RefObject } from 'react';

export function useCardMotion(ref: RefObject<HTMLElement | null>, requested: boolean) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!requested || !ref.current) {
      setActive(false);
      return;
    }
    const element = ref.current;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let onScreen = typeof IntersectionObserver === 'undefined';
    const sync = () => setActive(onScreen && !document.hidden && !preference.matches);
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
      onScreen = Boolean(entry?.isIntersecting && entry.intersectionRect.width > 0 && entry.intersectionRect.height > 0);
      sync();
    });
    observer?.observe(element);
    document.addEventListener('visibilitychange', sync);
    preference.addEventListener('change', sync);
    sync();

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', sync);
      preference.removeEventListener('change', sync);
    };
  }, [ref, requested]);

  return requested && active;
}
