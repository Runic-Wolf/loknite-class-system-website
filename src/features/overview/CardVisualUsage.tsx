import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../app/api';
import { apiErrorMessage } from '../../ui/feedback';
import { StudioLaunchHero } from './StudioLaunchHero';
import { StudioEffectLedger } from './StudioEffectLedger';
import type { StudioUsage } from './studio-usage-types';
import styles from './overview.module.css';

const effectFamilyOrder: StudioUsage['effects'][number]['group'][] = ['Material', 'Frame', 'Flair'];

function CreatorMilestones({ data }: { data: StudioUsage }) {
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
    <ol className={styles.creatorMilestoneGrid} data-count={milestones.length}>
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

export function CardVisualUsage() {
  const [scope, setScope] = useState<'saved' | 'published'>('saved');
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['catalog', 'visual-usage', scope],
    queryFn: ({ signal }) => apiRequest<StudioUsage>(`/catalog/visual-usage?scope=${scope}`, { signal }),
    staleTime: 0,
  });
  const creatorQuery = useQuery({
    queryKey: ['catalog', 'visual-usage', 'saved'],
    queryFn: ({ signal }) => apiRequest<StudioUsage>('/catalog/visual-usage?scope=saved', { signal }),
    staleTime: 0,
    enabled: scope === 'published',
  });
  const creatorData = scope === 'saved' ? data : creatorQuery.data;

  return <section className={styles.visualUsage} aria-label="Living Full Art workshop">
    {isPending && <p role="status">Loading Full Art workspace…</p>}
    {error && <div role="alert"><p>{apiErrorMessage(error)}</p><button className="button button-quiet" type="button" onClick={() => void refetch()}>Retry workspace</button></div>}
    {data && <>
      {data.total === 0
        ? <StudioLaunchHero scope={scope} />
        : <header className={styles.fullArtCollectionWelcome} aria-labelledby="studio-collection-title">
          <div><span className="eyebrow">{scope === 'saved' ? 'YOUR COLLECTION' : 'VISUAL PUBLICATIONS'}</span>
            <h2 id="studio-collection-title">{scope === 'saved' ? 'Your Full Art collection' : 'Published Full Art cards'}</h2>
            <p>{data.total} living card{data.total === 1 ? '' : 's'} {scope === 'saved' ? 'ready to keep evolving.' : 'shared from the studio.'}</p>
          </div>
          <Link className="button button-primary" to="/?view=cards&create=1">Create another card <span aria-hidden="true">→</span></Link>
        </header>}
      {creatorData ? <CreatorMilestones data={creatorData} /> : creatorQuery.isError
        ? <div role="alert"><p>{apiErrorMessage(creatorQuery.error)}</p><button className="button button-quiet" type="button" onClick={() => void creatorQuery.refetch()}>Retry studio goals</button></div>
        : scope === 'published' && <p role="status">Loading saved-card goals…</p>}
      <StudioEffectLedger data={data} scope={scope} onScopeChange={setScope} />
    </>}
  </section>;
}
