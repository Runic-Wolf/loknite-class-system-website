import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { apiRequest } from '../../app/api';
import { apiErrorMessage } from '../../ui/feedback';
import styles from './overview.module.css';

type EffectUsage = {
  id: string;
  label: string;
  group: 'Material' | 'Frame' | 'Flair';
  availability: 'active' | 'standby';
  count: number;
  targets: Record<string, number>;
  cardIds: string[];
};
type Usage = {
  total: number;
  decorated: number;
  cards: Record<string, { name: string; category: string }>;
  layouts: { id: string; label: string; cardIds: string[] }[];
  effects: EffectUsage[];
};
const targetLabels: Record<string, string> = { back: 'Background', smoke: 'Atmosphere', mid: 'Subject', front: 'Foreground', frame: 'Frame' };

function CardLinks({ ids, cards }: { ids: string[]; cards: Usage['cards'] }) {
  return <ul>{ids.map(id => {
    const card = cards[id]!;
    return <li key={id}><Link to={`/?${new URLSearchParams({ view: 'cards', category: card.category, q: card.name, id, focus: '1' })}`}>{card.name} <span aria-hidden="true">↗</span></Link></li>;
  })}</ul>;
}

export function CardVisualUsage() {
  const [scope, setScope] = useState<'saved' | 'published'>('saved');
  const [leastFirst, setLeastFirst] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [group, setGroup] = useState<'All' | EffectUsage['group']>('All');
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['catalog', 'visual-usage', scope],
    queryFn: ({ signal }) => apiRequest<Usage>(`/catalog/visual-usage?scope=${scope}`, { signal }),
    staleTime: 0,
  });
  const effects = data?.effects.filter(effect => group === 'All' || group === effect.group)
    .sort((left, right) => (leastFirst ? left.count - right.count : right.count - left.count)
      || Number(left.availability === 'standby') - Number(right.availability === 'standby')
      || left.label.localeCompare(right.label));

  return <section className={styles.visualUsage} aria-labelledby="visual-usage-title">
    <header>
      <div><h2 id="visual-usage-title">Full Art Studio</h2><p>Effect usage across {scope === 'saved' ? 'saved Full Art cards' : 'active visual publications'}.</p></div>
      <div className={styles.visualUsageActions}>
        <div className={styles.visualUsageFilters} role="group" aria-label="Card population">
          <button type="button" aria-pressed={scope === 'saved'} onClick={() => setScope('saved')}>Saved cards</button>
          <button type="button" aria-pressed={scope === 'published'} onClick={() => setScope('published')}>Published</button>
        </div>
        <Link className="button button-quiet" to="/?view=cards&create=1">Create a Full Art card</Link>
      </div>
    </header>
    {isPending && <p role="status">Loading Full Art usage…</p>}
    {error && <div role="alert"><p>{apiErrorMessage(error)}</p><button className="button button-quiet" type="button" onClick={() => void refetch()}>Retry usage</button></div>}
    {data && effects && <>
      <div className={styles.visualUsageTotals}>
        <span><strong>{data.total}</strong> Full Art cards</span>
        <span><strong>{data.decorated}</strong> with effects</span>
        <span><strong>{data.effects.filter(effect => effect.availability === 'active' && effect.count === 0).length}</strong> available · unused</span>
        <span><strong>{data.effects.filter(effect => effect.availability === 'standby').length}</strong> standby · redesign</span>
      </div>
      <div className={styles.visualUsageBar}>
        <div className={styles.visualUsageFilters} role="group" aria-label="Effect category">
          {(['All', 'Material', 'Frame', 'Flair'] as const).map(value => <button key={value} type="button" aria-pressed={group === value} onClick={() => setGroup(value)}>{value}</button>)}
        </div>
        <button className="button button-quiet" type="button" onClick={() => setLeastFirst(!leastFirst)}>{leastFirst ? 'Least used first ↑' : 'Most used first ↓'}</button>
      </div>
      {data.total === 0 && <p>No Full Art cards in this view yet.</p>}
      <div className={styles.visualUsageRows}>
        {(showAll ? effects : effects.slice(0, 8)).map(effect => {
          const share = data.total ? effect.count / data.total * 100 : 0;
          return <details key={effect.id}>
            <summary><span><strong>{effect.label}</strong><small>{effect.group}<span className={styles.visualUsageStatus} data-status={effect.availability}>{effect.availability === 'standby' ? 'Standby · redesign' : 'Available'}</span></small></span><meter min={0} max={100} value={share} aria-label={effect.label + ' share'} /><span className={styles.visualUsageCount}>{effect.count} · {share.toFixed(share > 0 && share < 1 ? 1 : 0)}%</span></summary>
            {effect.availability === 'standby' ? <p>On standby for visual redesign; unavailable for new cards.</p>
              : effect.count === 0 ? <p>No cards use this effect.</p> : <div className={styles.visualUsageDetail}>
              <p>{Object.entries(effect.targets).map(([target, count]) => `${targetLabels[target] ?? target} ${count}`).join(' · ')}</p>
              <CardLinks ids={effect.cardIds} cards={data.cards} />
            </div>}
          </details>;
        })}
      </div>
      {effects.length > 8 && <button className="button button-quiet" type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>{showAll ? 'Show first 8 effects' : `Show all ${effects.length} effects`}</button>}
      {data.total > 0 && <details className={styles.visualUsageDetail}>
        <summary>Browse Full Art cards by layout</summary>
        {data.layouts.filter(layout => layout.cardIds.length).map(layout => <div key={layout.id}>
          <p><strong>{layout.label}</strong> · {layout.cardIds.length}</p>
          <CardLinks ids={layout.cardIds} cards={data.cards} />
        </div>)}
      </details>}
    </>}
  </section>;
}
