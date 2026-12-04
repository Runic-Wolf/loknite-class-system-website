import { useState } from 'react';
import styles from './ClassEmblem.module.css';

type ClassEmblemProps = {
  src: string | null | undefined;
  name: string;
  size: number;
  className?: string | undefined;
  fallbackClassName?: string | undefined;
  loading?: 'eager' | 'lazy';
};

function initials(name: string): string {
  return name.trim().split(/[\s-]+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || '✦';
}

export function ClassEmblem({ src, name, size, className, fallbackClassName, loading = 'lazy' }: ClassEmblemProps) {
  const [imageState, setImageState] = useState<{ src: string | null | undefined; state: 'loading' | 'ready' | 'fallback' } | null>(null);
  const state = imageState && imageState.src === src ? imageState.state : src ? 'loading' : 'fallback';
  const setState = (nextState: 'ready' | 'fallback') => setImageState({ src, state: nextState });

  return <span className={[styles.emblem, className].filter(Boolean).join(' ')} data-state={state} aria-hidden="true">
    {src && <img src={src} alt="" width={size} height={size} loading={loading} decoding="async"
      onLoad={() => setState('ready')} onError={() => setState('fallback')} />}
    <i className={fallbackClassName}>{initials(name)}</i>
  </span>;
}
