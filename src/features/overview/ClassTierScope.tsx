import type { ClassQuery } from '../../../shared/class-query.js';
import styles from './class-tier-scope.module.css';

type ClassTier = 'C1' | 'C2' | 'C3' | 'SPEC';
type TierCounts = Record<ClassTier, number>;

const tierMeta: Array<{ id: ClassTier; label: string }> = [
  { id: 'C1', label: 'Bronze' },
  { id: 'C2', label: 'Silver' },
  { id: 'C3', label: 'Gold' },
  { id: 'SPEC', label: 'Special' },
];

export function ClassTierScope({
  query, counts, onChange,
}: {
  query: ClassQuery;
  counts: TierCounts;
  onChange: (update: ClassQuery | ((current: ClassQuery) => ClassQuery)) => void;
}) {
  const activeTierRules = query.rules.filter(rule => rule.field === 'tier' && rule.enabled);
  const selectedRule = activeTierRules.length === 1 ? activeTierRules[0] : undefined;
  const selectedTier = selectedRule && !selectedRule.exclude
    ? selectedRule.value
    : undefined;
  const allPaths = Object.values(counts).reduce((sum, count) => sum + count, 0);

  function choose(tier?: ClassTier) {
    onChange(current => ({
      ...current,
      rules: [
        ...current.rules.filter(rule => rule.field !== 'tier'),
        ...(tier ? [{ field: 'tier' as const, value: tier, enabled: true, exclude: false }] : []),
      ],
    }));
  }

  return <div className={styles.scope} role="group" aria-label="Filter class paths by tier">
    <div className={styles.scopeHeading}>
      <span>PATH TIER</span>
      <small>C1 <i aria-hidden="true">›</i> C2 <i aria-hidden="true">›</i> C3 <i aria-hidden="true">›</i> specializations</small>
    </div>
    <div className={styles.options}>
      <button className={styles.option} data-tier="all" data-selected={String(activeTierRules.length === 0)} type="button" aria-pressed={activeTierRules.length === 0} aria-label={`All tiers, ${allPaths} class paths`} onClick={() => choose()}>
        <strong>All</strong><small>Paths</small><span>{allPaths}</span>
      </button>
      {tierMeta.map(tier => <button className={styles.option} data-tier={tier.id} data-selected={String(selectedTier === tier.id)} type="button" key={tier.id} aria-pressed={selectedTier === tier.id} aria-label={`${tier.id}, ${tier.label}, ${counts[tier.id]} class paths`} onClick={() => choose(tier.id)}>
        <strong>{tier.id}</strong><small>{tier.label}</small><span>{counts[tier.id]}</span>
      </button>)}
    </div>
  </div>;
}
