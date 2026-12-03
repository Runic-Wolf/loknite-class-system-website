import { useState } from 'react';
import { Link } from 'react-router';
import type { EffectUsageGroup, StudioUsage } from './studio-usage-types';
import styles from './studio-effect-ledger.module.css';

const effectGroups: readonly ('All' | EffectUsageGroup)[] = ['All', 'Material', 'Frame', 'Flair'];
const targetLabels: Record<string, string> = { back: 'Background', smoke: 'Atmosphere', mid: 'Subject', front: 'Foreground', frame: 'Frame' };

function CardLinks({ ids, cards }: { ids: string[]; cards: StudioUsage['cards'] }) {
  return <ul>{ids.map(id => {
    const card = cards[id]!;
    return <li key={id}><Link to={`/?${new URLSearchParams({ view: 'cards', category: card.category, q: card.name, id, focus: '1' })}`}>{card.name} <span aria-hidden="true">↗</span></Link></li>;
  })}</ul>;
}

function EffectRows({ data, effects, catalogMode }: { data: StudioUsage; effects: StudioUsage['effects']; catalogMode: boolean }) {
  return <div className={styles.rows} data-catalog={catalogMode || undefined}>{effects.map(effect => {
    const share = data.total ? effect.count / data.total * 100 : 0;
    return <details key={effect.id} data-group={effect.group.toLowerCase()}>
      <summary>
        <span><strong>{effect.label}</strong><small><span className={styles.group}>{effect.group}</span><span className={styles.status} data-status={effect.availability}>{effect.availability === 'standby' ? 'Standby · redesign' : 'Available'}</span></small></span>
        {catalogMode
          ? <span className={styles.catalogStatus} data-status={effect.availability}>{effect.availability === 'standby' ? 'Standby' : 'Ready'}</span>
          : <><meter min={0} max={100} value={share} aria-label={`${effect.label} share`} /><span className={styles.count}>{effect.count} · {share.toFixed(share > 0 && share < 1 ? 1 : 0)}%</span></>}
      </summary>
      {catalogMode
        ? <p>{effect.availability === 'standby' ? 'On standby for visual redesign; unavailable for new cards.' : 'Available to add to a new Full Art card.'}</p>
        : effect.availability === 'standby' ? <p>On standby for visual redesign; unavailable for new cards.</p>
          : effect.count === 0 ? <p>No cards use this effect.</p> : <div className={styles.detail}>
            <p>{Object.entries(effect.targets).map(([target, count]) => `${targetLabels[target] ?? target} ${count}`).join(' · ')}</p>
            <CardLinks ids={effect.cardIds} cards={data.cards} />
          </div>}
    </details>;
  })}</div>;
}

export function StudioEffectLedger({ data, scope, onScopeChange }: {
  data: StudioUsage;
  scope: 'saved' | 'published';
  onScopeChange: (scope: 'saved' | 'published') => void;
}) {
  const [leastFirst, setLeastFirst] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [group, setGroup] = useState<'All' | EffectUsageGroup>('All');
  const effects = data.effects.filter(effect => group === 'All' || effect.group === group)
    .sort((left, right) => (leastFirst ? left.count - right.count : right.count - left.count)
      || Number(left.availability === 'standby') - Number(right.availability === 'standby')
      || left.label.localeCompare(right.label));
  const visibleEffects = showAll ? effects : effects.slice(0, 8);
  const effectFilters = <div className={styles.filters} role="group" aria-label="Effect category">
    {effectGroups.map(value => <button key={value} type="button" aria-pressed={group === value} onClick={() => setGroup(value)}>{value}</button>)}
  </div>;
  const activeUnused = data.effects.filter(effect => effect.availability === 'active' && effect.count === 0).length;
  const standby = data.effects.filter(effect => effect.availability === 'standby').length;

  return <details className={styles.ledger}>
    <summary className={styles.ledgerSummary}>
      <span className={styles.ledgerMark} aria-hidden="true">✦</span>
      <span className={styles.ledgerTitle}><small>STUDIO RECORDS</small><strong>Effect ledger</strong><em>Usage by finish, layer and card</em></span>
      <span className={styles.ledgerCount}><strong>{data.effects.length}</strong><small>finishes</small></span>
      <span className={styles.ledgerChevron} aria-hidden="true">⌄</span>
    </summary>
    <div className={styles.ledgerBody}>
      <header className={styles.ledgerHeader}>
        <div><span className="eyebrow">EFFECT USAGE</span><p>Compare finishes across {scope === 'saved' ? 'saved Full Art cards' : 'published cards'}.</p></div>
        <div className={styles.scopeSwitch} role="group" aria-label="Card population">
          <button type="button" aria-pressed={scope === 'saved'} onClick={() => onScopeChange('saved')}>Saved cards</button>
          <button type="button" aria-pressed={scope === 'published'} onClick={() => onScopeChange('published')}>Published</button>
        </div>
      </header>
      <div className={styles.metrics} aria-label="Full Art collection summary">
        <div><strong>{data.total}</strong><span>Full Art cards</span></div>
        <div><strong>{data.decorated}</strong><span>with effects</span></div>
        <div><strong>{activeUnused}</strong><span>available · unused</span></div>
        <div><strong>{standby}</strong><span>standby · redesign</span></div>
      </div>
      {data.total === 0 ? <details id="full-art-finish-catalog" className={styles.catalog}>
        <summary><span>Explore the finish catalog</span><small>{data.effects.length} finish options</small></summary>
        {effectFilters}
        <EffectRows data={data} effects={visibleEffects} catalogMode />
        {effects.length > 8 && <button className="button button-quiet" type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>{showAll ? 'Show first 8 effects' : `Show all ${effects.length} effects`}</button>}
      </details> : <>
        <div className={styles.usageControls}>
          {effectFilters}
          <button className="button button-quiet" type="button" onClick={() => setLeastFirst(!leastFirst)}>{leastFirst ? 'Least used first ↑' : 'Most used first ↓'}</button>
        </div>
        <EffectRows data={data} effects={visibleEffects} catalogMode={false} />
        {effects.length > 8 && <button className="button button-quiet" type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>{showAll ? 'Show first 8 effects' : `Show all ${effects.length} effects`}</button>}
        <details className={styles.layoutBrowse}>
          <summary>Browse Full Art cards by layout</summary>
          {data.layouts.filter(layout => layout.cardIds.length).map(layout => <div key={layout.id}>
            <p><strong>{layout.label}</strong> · {layout.cardIds.length}</p>
            <CardLinks ids={layout.cardIds} cards={data.cards} />
          </div>)}
        </details>
      </>}
    </div>
  </details>;
}
