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

  return <section className={styles.creatorMilestones} aria-labelledby="creator-milestones-title">
    <header className={styles.creatorMilestoneHeader}>
      <div><span className="eyebrow">OPTIONAL CREATOR GOALS</span><h3 id="creator-milestones-title">Your studio path</h3>
        <p>Every goal is optional. Progress follows your saved collection, even when you filter published cards above.</p></div>
      <strong className={styles.creatorMilestoneScore} aria-label={`${completed} of ${milestones.length} milestones reached`}>{completed}<span> / {milestones.length} reached</span></strong>
    </header>
    <ol className={styles.creatorMilestoneGrid}>
      {milestones.map((milestone, index) => <li key={milestone.id} data-complete={milestone.complete || undefined}>
        <div className={styles.creatorMilestoneTop}><span aria-hidden="true">{milestone.complete ? '✓' : String(index + 1).padStart(2, '0')}</span>
          <small>{milestone.complete ? 'Reached' : 'Optional goal'}</small></div>
        <strong>{milestone.title}</strong>
        <p>{milestone.detail}</p>
        {milestone.value !== undefined && availableFamilies.length > 0 && <progress value={milestone.value} max={1} aria-label={`Active effect families explored: ${milestone.progress}`} />}
        <span className={styles.creatorMilestoneProgress}>{milestone.progress}</span>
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
      {creatorData ? <CreatorMilestones data={creatorData} /> : creatorQuery.isError
        ? <div role="alert"><p>{apiErrorMessage(creatorQuery.error)}</p><button className="button button-quiet" type="button" onClick={() => void creatorQuery.refetch()}>Retry studio goals</button></div>
        : <p role="status">Loading your saved-card goals…</p>}
      {data.total === 0 ? <>
        <section className={styles.visualUsageEmpty} aria-labelledby="visual-usage-empty-title">
          <span className={styles.visualUsageEmptyMark} aria-hidden="true"><svg viewBox="0 0 72 72" fill="none"><path d="M36 5 58 17v25L36 67 14 42V17L36 5Z" /><path d="M36 5v62M14 17h44M14 42h44M14 17l22 25 22-25M14 42l22-25 22 25" /></svg></span>
          <div className={styles.visualUsageEmptyCopy}>
            <span className="eyebrow">NO USAGE DATA YET</span>
            <h3 id="visual-usage-empty-title">{scope === 'saved' ? 'Start the board with your first Full Art' : 'Publish a Full Art to start the board'}</h3>
            <p>{scope === 'saved'
              ? 'The Veyr preview is a teaching sample, not a saved card. Save a Full Art design and this board will show which finishes you use most.'
              : 'This view counts Full Art cards with an active visual publication. Saved drafts remain available in your collection.'}</p>
          </div>
          <Link className="button button-primary" to={scope === 'saved' ? '/?view=cards&create=1' : '/?view=cards'}>{scope === 'saved' ? 'Forge your first card' : 'Browse saved cards'} <span aria-hidden="true">→</span></Link>
        </section>
        <details className={styles.visualUsageCatalog}>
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
