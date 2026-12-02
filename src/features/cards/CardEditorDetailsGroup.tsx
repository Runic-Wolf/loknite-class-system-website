import { useId, type ReactNode } from 'react';
import styles from './CardEditorDetailsGroup.module.css';

type Props = {
  number: string;
  title: string;
  description: string;
  children: ReactNode;
};

export function CardEditorDetailsGroup({ number, title, description, children }: Props) {
  const headingId = useId();

  return <section className={styles.group} aria-labelledby={headingId}>
    <header className={styles.groupHead}>
      <span className={styles.groupNumber} aria-hidden="true">{number}</span>
      <div className={styles.groupCopy}>
        <h3 id={headingId}>{title}</h3>
        <p>{description}</p>
      </div>
    </header>
    {children}
  </section>;
}
