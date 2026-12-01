import styles from './cards.module.css';

export function CardRuntimeSupportBadge({ support }: { support: string | undefined }) {
  const label = support === 'prototype' ? 'Unity prototype' : support === 'partial' ? 'Unity partial' : 'Unity pending';
  return <small className={styles.effectSupportStatus} data-support={support ?? 'pending'}>{label}</small>;
}
