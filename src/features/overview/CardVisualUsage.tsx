import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { apiRequest } from '../../app/api';
import { apiErrorMessage } from '../../ui/feedback';
import { StudioLaunchHero } from './StudioLaunchHero';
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
const effectFamilyOrder: EffectUsage['group'][] = ['Material', 'Frame', 'Flair'];

function CreatorMilestones({ data }: { data: Usage }) {
  const availableFamilies = effectFamilyOrder.filter(family =>
    data.effects.some(effect => effect.group === family && effect.availability === 'active'));
  const usedFamilies = availableFamilies.filter(family =>
    data.effects.some(effect => effect.group === family && effect.availability === 'active' && effect.count > 0));
  const familyProgress = availableFamilies.length ? usedFamilies.length / availableFamilies.length : 0;
  const milestones = [
    {
      id: 'first-card',
      title: 'Start your collection',
      detail: data.total ? `${data.total} Full Art card${data.total === 1 ? '' : 's'} in your saved collection.` : 'Save your first Full Art draft. You can finish it later.',
      complete: data.total > 0,
      progress: data.total > 0 ? '1 / 1' : '0 / 1',
      action: 'Create your first Full Art draft',
    },
    {
      id: 'first-finish',
      title: 'Give a scene its signature',
      detail: data.decorated ? `${data.decorated} saved card${data.decorated === 1 ? '' : 's'} with an active finish.` : 'Try a material, frame foil or Spirit mote on a visible plane.',
      complete: data.decorated > 0,
      progress: data.decorated > 0 ? '1 / 1' : '0 / 1',
      action: 'Start a draft with a finish',
    },
    ...(availableFamilies.length ? [{
      id: 'effect-families',
      title: 'Explore the finish families',
      detail: `${usedFamilies.length} of ${availableFamilies.length} active families appear in your saved collection${usedFamilies.length < availableFamilies.length ? ` · next: ${availableFamilies.filter(family => !usedFamilies.includes(family)).join(', ')}` : ''}.`,
      complete: usedFamilies.length === availableFamilies.length,
      progress: `${usedFamilies.length} / ${availableFamilies.length}`,
      value: familyProgress,
      action: 'Explore effects in a draft',
    }] : []),
  ];
  const completed = milestones.filter(milestone => milestone.complete).length;
  const suggestedIndex = milestones.findIndex(milestone => !milestone.complete);

  return <section className={styles.creatorMilestones} aria-labelledby="creator-milestones-title">
    <header className={styles.creatorMilestoneHeader}>
      <div><span className="eyebrow">WORKSHOP QUESTS</span><h3 id="creator-milestones-title">Your studio path</h3>
        <p>Pick any goal at your own pace. Your saved cards track the progress automatically.</p></div>
      <div className={styles.creatorMilestoneScore}>
        <span><strong>{completed.toString().padStart(2, '0')}</strong><small> / {milestones.length} reached</small></span>
        <progress value={completed} max={milestones.length} aria-label={`${completed} of ${milestones.length} studio goals reached`} />
      </div>
    </header>
    <ol className={styles.creatorMilestoneGrid}>
      {milestones.map((milestone, index) => <li key={milestone.id} data-complete={milestone.complete || undefined} data-current={index === suggestedIndex || undefined}>
        <div className={styles.creatorMilestoneTop}><span aria-hidden="true">{milestone.complete ? '✓' : String(index + 1).padStart(2, '0')}</span>
          <small>{milestone.complete ? 'Reached' : index === suggestedIndex ? 'Suggested' : 'Open path'}</small></div>
        <strong>{milestone.title}</strong>
        <p>{milestone.detail}</p>
        <div className={styles.creatorMilestoneProgressRow}>
          <progress value={milestone.value ?? Number(milestone.complete)} max={1} aria-label={`${milestone.title}: ${milestone.progress}`} />
          <span className={styles.creatorMilestoneProgress}>{milestone.progress}</span>
        </div>
        {!milestone.complete && <Link to="/?view=cards&create=1">{milestone.action} <span aria-hidden="true">→</span></Link>}
      </li>)}
    </ol>
  </section>;
}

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
  const creatorQuery = useQuery({
    queryKey: ['catalog', 'visual-usage', 'saved'],
    queryFn: ({ signal }) => apiRequest<Usage>('/catalog/visual-usage?scope=saved', { signal }),
    staleTime: 0,
    enabled: scope === 'published',
  });
  const creatorData = scope === 'saved' ? data : creatorQuery.data;
  const effects = data?.effects.filter(effect => group === 'All' || group === effect.group)
    .sort((left, right) => (leastFirst ? left.count - right.count : right.count - left.count)
      || Number(left.availability === 'standby') - Number(right.availability === 'standby')
      || left.label.localeCompare(right.label));

  const effectRows = (catalogMode: boolean) => (showAll ? effects ?? [] : effects?.slice(0, 8) ?? []).map(effect => {
    const share = data?.total ? effect.count / data.total * 100 : 0;
    return <details key={effect.id} data-group={effect.group.toLowerCase()}>
      <summary>
        <span><strong>{effect.label}</strong><small><span className={styles.visualUsageGroup}>{effect.group}</span><span className={styles.visualUsageStatus} data-status={effect.availability}>{effect.availability === 'standby' ? 'Standby · redesign' : 'Available'}</span></small></span>
        {catalogMode
          ? <span className={styles.visualUsageCatalogStatus} data-status={effect.availability}>{effect.availability === 'standby' ? 'Standby' : 'Ready'}</span>
          : <><meter min={0} max={100} value={share} aria-label={effect.label + ' share'} /><span className={styles.visualUsageCount}>{effect.count} · {share.toFixed(share > 0 && share < 1 ? 1 : 0)}%</span></>}
      </summary>
      {catalogMode
        ? <p>{effect.availability === 'standby' ? 'On standby for visual redesign; unavailable for new cards.' : 'Available to add to a new Full Art card.'}</p>
        : effect.availability === 'standby' ? <p>On standby for visual redesign; unavailable for new cards.</p>
          : effect.count === 0 ? <p>No cards use this effect.</p> : <div className={styles.visualUsageDetail}>
            <p>{Object.entries(effect.targets).map(([target, count]) => `${targetLabels[target] ?? target} ${count}`).join(' · ')}</p>
            <CardLinks ids={effect.cardIds} cards={data!.cards} />
          </div>}
    </details>;
  });

  const effectFilters = <div className={styles.visualUsageFilters} role="group" aria-label="Effect category">
    {(['All', 'Material', 'Frame', 'Flair'] as const).map(value => <button key={value} type="button" aria-pressed={group === value} onClick={() => setGroup(value)}>{value}</button>)}
  </div>;

  return <section className={styles.visualUsage} aria-labelledby="visual-usage-title">
    <header>
      <div><h2 id="visual-usage-title">Full Art Studio</h2><p>Effect usage across {scope === 'saved' ? 'saved Full Art cards' : 'active visual publications'}.</p></div>
      <div className={styles.visualUsageActions}>
        <div className={styles.visualUsageFilters} role="group" aria-label="Card population">
          <button type="button" aria-pressed={scope === 'saved'} onClick={() => setScope('saved')}>Saved cards</button>
          <button type="button" aria-pressed={scope === 'published'} onClick={() => setScope('published')}>Published</button>
        </div>
        {data?.total !== 0 && <Link className="button button-quiet" to="/?view=cards&create=1">Create a Full Art card</Link>}
      </div>
    </header>
    {isPending && <p role="status">Loading Full Art usage…</p>}
    {error && <div role="alert"><p>{apiErrorMessage(error)}</p><button className="button button-quiet" type="button" onClick={() => void refetch()}>Retry usage</button></div>}
    {data && effects && <>
      {data.total === 0 && <StudioLaunchHero scope={scope} />}
      <div className={styles.visualUsageTotals}>
        <span><strong>{data.total}</strong> Full Art cards</span>
        <span><strong>{data.decorated}</strong> with effects</span>
        <span><strong>{data.effects.filter(effect => effect.availability === 'active' && effect.count === 0).length}</strong> available · unused</span>
        <span><strong>{data.effects.filter(effect => effect.availability === 'standby').length}</strong> standby · redesign</span>
      </div>
      {creatorData ? <CreatorMilestones data={creatorData} /> : creatorQuery.isError
        ? <div role="alert"><p>{apiErrorMessage(creatorQuery.error)}</p><button className="button button-quiet" type="button" onClick={() => void creatorQuery.refetch()}>Retry studio goals</button></div>
        : <p role="status">Loading your saved-card goals…</p>}
      {data.total === 0 ? <>
        <details id="full-art-finish-catalog" className={styles.visualUsageCatalog}>
          <summary><span>Explore the finish catalog</span><small>{data.effects.length} finish options</small></summary>
          {effectFilters}
          <div className={styles.visualUsageRows} data-catalog="true">{effectRows(true)}</div>
          {effects.length > 8 && <button className="button button-quiet" type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>{showAll ? 'Show first 8 effects' : `Show all ${effects.length} effects`}</button>}
        </details>
      </> : <>
        <div className={styles.visualUsageBar}>
          {effectFilters}
          <button className="button button-quiet" type="button" onClick={() => setLeastFirst(!leastFirst)}>{leastFirst ? 'Least used first ↑' : 'Most used first ↓'}</button>
        </div>
        <div className={styles.visualUsageRows}>{effectRows(false)}</div>
        {effects.length > 8 && <button className="button button-quiet" type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>{showAll ? 'Show first 8 effects' : `Show all ${effects.length} effects`}</button>}
      </>}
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
