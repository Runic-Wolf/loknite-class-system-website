import type { ReactNode, Ref } from 'react';
import styles from './CardEditorDisclosure.module.css';

type Props = {
  title: string;
  description?: string;
  wide?: boolean;
  initiallyOpen?: boolean;
  disabled: boolean;
  detailsRef?: Ref<HTMLDetailsElement>;
  children: ReactNode;
};

export function CardEditorDisclosure({ title, description, wide = false, initiallyOpen = false,
  disabled, detailsRef, children }: Props) {
  return <details ref={detailsRef} className={`${styles.disclosure}${wide ? ` ${styles.wide}` : ''}`}
    open={initiallyOpen || undefined}>
    <summary><strong>{title}</strong>{description && <span>{description}</span>}</summary>
    <fieldset className={styles.fields} disabled={disabled}>{children}</fieldset>
  </details>;
}
