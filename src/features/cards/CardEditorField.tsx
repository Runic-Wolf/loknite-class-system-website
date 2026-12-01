import type { ReactNode } from 'react';
import styles from './cards.module.css';

export function CardEditorField({ label, hint, error, wide = false, children }: {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  wide?: boolean;
  children: ReactNode;
}) {
  return <label className={`${styles.field}${wide ? ` ${styles.fieldWide}` : ''}`}>
    <span>{label}</span>
    {children}
    {hint && <small>{hint}</small>}
    {error && <small className={styles.fieldError} role="alert">{error}</small>}
  </label>;
}
