import type { ReactNode } from 'react';
import styles from './cards.module.css';

export function CardEditorField({ label, hint, error, wide = false, className = '', children }: {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  wide?: boolean;
  className?: string | undefined;
  children: ReactNode;
}) {
  return <label className={`${styles.field}${wide ? ` ${styles.fieldWide}` : ''}${className ? ` ${className}` : ''}`}>
    <span>{label}</span>
    {children}
    {hint && <small>{hint}</small>}
    {error && <small className={styles.fieldError} role="alert">{error}</small>}
  </label>;
}
