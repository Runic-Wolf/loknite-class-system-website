import badgeStyles from './CardRuntimeSupportBadge.module.css';

export function CardRuntimeSupportBadge({ support }: { support: string | undefined }) {
  const label = support === 'prototype' ? 'Unity prototype' : support === 'partial' ? 'Unity partial' : 'Unity pending';
  return <small className={badgeStyles.runtimeBadge} data-support={support ?? 'pending'}>{label}</small>;
}
