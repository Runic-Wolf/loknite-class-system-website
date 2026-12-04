import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { isEmptyVaultError } from '../../app/api';
import { classQueryDefaults, classQueryToSearchParams, readClassQuery, type ClassQuery } from '../../../shared/class-query.js';
import { apiErrorMessage } from '../../ui/feedback';
import { getOverview } from '../classes/api';
import type { CatalogOverview } from '../classes/types';
import { TagFilter } from '../tags/TagFilter';
import { ClassQueryBuilder } from '../database/ClassQueryBuilder';
import { SavedQueries } from '../database/SavedQueries';
import { CardVisualUsage } from './CardVisualUsage';
import { ClassFamilyLaunchpad } from './ClassFamilyLaunchpad';
import { ClassTierScope } from './ClassTierScope';
import { StudioMasthead } from './StudioMasthead';
import styles from './overview.module.css';

const tierOrder = ['C1', 'C2', 'C3', 'SPEC'] as const;
const tierColors = { C1: '#408baa', C2: '#8c72b8', C3: '#b69357', SPEC: '#4dba9a' } as const;

function readQuerySafely(params: URLSearchParams): { query: ClassQuery; valid: boolean } {
  try { return { query: readClassQuery(params), valid: true }; }
  catch { return { query: classQueryDefaults, valid: false }; }
}

function databaseFilterUrl(field: 'tag' | 'tier', value: string, query: ClassQuery, source: ClassQuery['source'], search: string): string {
  const params = new URLSearchParams({ view: 'database', type: 'classes' });
  const hasCurrentRules = query.rules.some(rule => rule.enabled) || query.scope;
  const drilldown: ClassQuery = {
    logic: 'AND', source,
    rules: [{ field, value, enabled: true, exclude: false }],
    ...(hasCurrentRules ? { scope: query } : {}),
  };
  params.set('where', JSON.stringify(drilldown));
  if (search) params.set('q', search);
  return `/?${params}`;
}

function databaseQueryUrl(query: ClassQuery, search: string): string {
  const params = new URLSearchParams({ view: 'database', type: 'classes' });
  if (query.rules.length || query.scope) params.set('where', JSON.stringify(query));
  if (search) params.set('q', search);
  return `/?${params}`;
}

function OverviewSkeleton() {
  return <section className={styles.overview} aria-busy="true">
    <p className="sr-only" role="status">Loading workspace overview</p>
    <div className={styles.mastheadSkeleton} aria-hidden="true"><i /><b /><span /><div><i /><i /></div><em /></div>
    <div className={styles.launchpadSkeleton} aria-hidden="true">
      <header><i /><b /><span /></header>
      <div>{Array.from({ length: 15 }, (_, index) => <i key={index} />)}</div>
    </div>
    <div className={styles.featureSkeleton} aria-hidden="true"><i /><b /><span /></div>
    <div className={styles.archiveSkeleton} aria-hidden="true"><i /><div><b /><span /></div><em /></div>
  </section>;
}

function QueryControls({
  query, onQueryChange, counts, search, onSearchDraftChange, onSearch,
}: {
  query: ClassQuery;
  onQueryChange: (update: ClassQuery | ((current: ClassQuery) => ClassQuery)) => void;
  counts: CatalogOverview['dashboard']['tierCounts'];
  search: string;
  onSearchDraftChange: (value: string) => void;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const [presetsOpen, setPresetsOpen] = useState(false);
  const selectedTags = query.rules.filter(rule => rule.field === 'tag').map(rule => rule.value);
  const activeRuleCount = query.rules.filter(rule => rule.enabled).length;
  return <section className={styles.queryPanel} aria-label="Advanced class search">
    <header><div><span className="eyebrow">CLASS CODEX / ADVANCED SEARCH</span><h2>Search every class path</h2><p>Narrow the catalog by tier, role, tags, or saved rules.</p></div>
      {query.rules.length > 0 && <button className="button button-quiet" type="button" onClick={() => onQueryChange(current => ({ ...current, rules: [] }))}>Clear filters</button>}
    </header>
    <form className={styles.querySearch} role="search" aria-label="Search classes and tags" onSubmit={onSearch}>
      <label><span aria-hidden="true">⌕</span><span className="sr-only">Search classes, concepts, notes, and effective tags</span><input value={search} onChange={event => onSearchDraftChange(event.currentTarget.value)} placeholder="Search classes, skills, roles or tags" maxLength={120} /></label>
      <button className="button button-primary" type="submit">Search <span aria-hidden="true">↗</span></button>
    </form>
    <ClassTierScope query={query} counts={counts} onChange={onQueryChange} />
    <div className={styles.queryControls}>
      <div className={styles.queryField}>
        <span>Class tags</span>
        <TagFilter scope="classes" logic={query.logic} values={selectedTags} onChange={tags => onQueryChange(current => {
          const otherRules = current.rules.filter(rule => rule.field !== 'tag');
          const previous = new Map(current.rules.filter(rule => rule.field === 'tag').map(rule => [rule.value, rule]));
          const tagRules = tags.map(tag => previous.get(tag) ?? { field: 'tag' as const, value: tag, enabled: true, exclude: false });
          return { ...current, rules: [...otherRules, ...tagRules] };
        })} />
      </div>
      <label className={styles.queryField}><span>Tag scope</span><select aria-label="Dashboard class tag source" value={query.source} onChange={event => onQueryChange(current => ({ ...current, source: event.currentTarget.value as ClassQuery['source'] }))}>
        <option value="effective">Class + available skills</option><option value="direct">Only this class</option>
      </select></label>
      <details className={styles.ruleDisclosure}>
        <summary><span><strong>Advanced rules</strong><small>{activeRuleCount ? `${activeRuleCount} active · match ${query.logic === 'AND' ? 'all' : 'any'}` : query.scope ? 'Scoped to a previous query' : 'Optional'}</small></span><b aria-hidden="true">⌄</b></summary>
        <ClassQueryBuilder query={query} onChange={onQueryChange} />
      </details>
      <details className={styles.presetDisclosure} onToggle={event => setPresetsOpen(event.currentTarget.open)}>
        <summary><span><strong>Team queries</strong><small>Load or save shared filters</small></span><b aria-hidden="true">⌄</b></summary>
        {presetsOpen && <SavedQueries query={query} onApply={onQueryChange} />}
      </details>
    </div>
  </section>;
}

function TierDistribution({ data }: { data: CatalogOverview['dashboard'] }) {
  let position = 0;
  const stops = tierOrder.map(tier => {
    const start = position;
    position += data.total ? data.tierCounts[tier] / data.total * 100 : 0;
    return `${tierColors[tier]} ${start}% ${position}%`;
  });
  const gradient = data.total ? `conic-gradient(${stops.join(', ')})` : 'conic-gradient(var(--line) 0 100%)';
  const label = tierOrder.map(tier => `${tier}: ${data.tierCounts[tier]}`).join(', ');
  return <section className={styles.tierPanel} aria-labelledby="tier-title">
    <header><div><span className="eyebrow">CLASS PROGRESSION</span><h2 id="tier-title">Paths by tier</h2></div><span>{data.total.toLocaleString()} {data.total === 1 ? 'class' : 'classes'}</span></header>
    <div className={styles.tierContent}>
      <div className={styles.donut} style={{ background: gradient }} role="img" aria-label={`Distribution of ${data.total} classes. ${label}`}><strong>{data.total.toLocaleString()}</strong></div>
      <nav className={styles.tierLegend} aria-label="Filter classes by tier">
        {tierOrder.map(tier => <Link key={tier} to={databaseFilterUrl('tier', tier, data.query, data.query.source, data.search)} aria-label={`Filter classes by ${tier} (${data.tierCounts[tier]})`}>
          <i style={{ background: tierColors[tier] }} /><span>{tier}</span><strong>{data.tierCounts[tier].toLocaleString()}</strong><b aria-hidden="true">↗</b>
        </Link>)}
      </nav>
    </div>
  </section>;
}

function TagCoverage({ data }: { data: CatalogOverview['dashboard'] }) {
  const maxCoverage = Math.max(1, ...data.tagCoverage.map(tag => tag.classes));
  return <section className={styles.tagPanel} aria-labelledby="coverage-title">
    <header><div><span className="eyebrow">ROLE TAGS</span><h2 id="coverage-title">Tags across the class tree</h2><p>Compare the most common tags in this view.</p></div><span>Top {data.tagCoverage.length}</span></header>
    {data.tagCoverage.length === 0
      ? <p className={styles.chartEmpty}>No tags appear in this class set.</p>
      : <div className={styles.tagRows}>{data.tagCoverage.map(tag => <Link key={tag.tag} className={styles.tagRow} to={databaseFilterUrl('tag', tag.tag, data.query, 'effective', data.search)} aria-label={`Filter classes with effective tag ${tag.tag} (${tag.classes})`}>
        <span className={styles.tagName}>{tag.tag}</span><span className={styles.barTrack} aria-hidden="true"><i style={{ width: `${tag.classes / maxCoverage * 100}%` }} /></span><strong>{tag.classes.toLocaleString()}</strong><b aria-hidden="true">↗</b>
      </Link>)}</div>}
  </section>;
}

function ClassResults({ data }: { data: CatalogOverview['dashboard'] }) {
  const classStages = { C1: 'Starting class', C2: 'Class branch', C3: 'Advanced class', SPEC: 'Specialization' } as const;
  return <section className={styles.classResults} aria-labelledby="results-title">
    <header><div><span className="eyebrow">CLASS EXPLORER</span><h2 id="results-title">Matching class paths <span>{data.total.toLocaleString()}</span></h2></div><Link className="button button-quiet" to={databaseQueryUrl(data.query, data.search)}>Open class catalog <span aria-hidden="true">↗</span></Link></header>
    {data.classes.length === 0
      ? <div className={styles.emptyResults}><strong>No classes match this query.</strong><p>Clear a rule or adjust the search to see the class set again.</p></div>
      : <div className={styles.classGrid}>{data.classes.map(item => <Link key={item.id} className={styles.classResult} to={`/?view=classes&id=${encodeURIComponent(item.id)}`}>
        <span className={styles.tierMark}>{item.tier}</span><span className={styles.classCopy}><strong>{item.name || '(unnamed class)'}</strong><small>{item.concept || classStages[item.tier]}</small></span><span className={styles.classTags}>{item.effectiveTagCount} tags</span><b aria-hidden="true">↗</b>
      </Link>)}</div>}
    {data.resultsTruncated && <p className={styles.truncated}>Showing the first {data.classes.length} of {data.total.toLocaleString()} matching classes. Use Database for the full result set.</p>}
  </section>;
}

function ClassArchive({ data, query, onQueryChange, search, onSearchDraftChange, onSearch }: {
  data: CatalogOverview;
  query: ClassQuery;
  onQueryChange: (update: ClassQuery | ((current: ClassQuery) => ClassQuery)) => void;
  search: string;
  onSearchDraftChange: (value: string) => void;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const dashboard = data.dashboard;
  const activeConditionCount = query.rules.filter(rule => rule.enabled).length + Number(Boolean(query.scope)) + Number(Boolean(dashboard.search));
  const hasActiveQuery = activeConditionCount > 0;
  const [open, setOpen] = useState(hasActiveQuery);

  useEffect(() => {
    if (hasActiveQuery) setOpen(true);
  }, [hasActiveQuery]);

  const totals = [
    { label: 'Classes', value: dashboard.counts.classes, note: 'class paths in this view' },
    { label: 'C3 paths', value: dashboard.counts.c3, note: 'advanced class paths' },
    { label: 'Skills available', value: dashboard.counts.skills, note: 'across the selected classes' },
    { label: 'Specializations', value: dashboard.counts.specializations, note: 'specialized class paths' },
  ];

  return <details className={styles.archive} open={open} data-active-query={hasActiveQuery || undefined}
    onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className={styles.archiveSummary} aria-controls="class-archive-content">
      <span className={styles.archiveMark} aria-hidden="true"><svg viewBox="0 0 32 32" fill="none">
        <path d="M16 5v7m0 0H8v6m8-6h8v6M8 18v8m8-8v8m8-8v8" />
        <circle cx="16" cy="5" r="2" /><circle cx="8" cy="18" r="2" /><circle cx="16" cy="18" r="2" /><circle cx="24" cy="18" r="2" />
      </svg></span>
      <span className={styles.archiveCopy}>
        <span className={styles.archiveEyebrow}>CLASS ARCHIVE <i aria-hidden="true" /> {dashboard.total.toLocaleString()} PATHS</span>
        <strong>{hasActiveQuery ? 'Refine the class search' : 'Explore class paths'}</strong>
        <small>Search by tier, role, tags or saved rules.</small>
      </span>
      <span className={styles.archiveStatus}>{hasActiveQuery ? `${activeConditionCount} active` : 'Optional'}</span>
      <svg className={styles.archiveChevron} aria-hidden="true" viewBox="0 0 16 16" fill="none"><path d="m3.5 6 4.5 4 4.5-4" /></svg>
    </summary>
    <div className={styles.archiveContent} id="class-archive-content">
      <QueryControls query={query} onQueryChange={onQueryChange} counts={dashboard.tierCounts} search={search} onSearchDraftChange={onSearchDraftChange} onSearch={onSearch} />
      <div className={styles.stats} aria-label="Class collection summary">{totals.map((total, index) => <article className={styles.statCard} data-stat={index} key={total.label}>
        <span>{total.label}</span><strong>{total.value.toLocaleString()}</strong><small>{total.note}</small><i aria-hidden="true">{['◇', '⌂', '✦', '↗'][index]}</i>
      </article>)}</div>
      <div className={styles.analyticsGrid}><TagCoverage data={dashboard} /><TierDistribution data={dashboard} /></div>
      <ClassResults data={dashboard} />
    </div>
  </details>;
}

function OverviewContent({ data, query, onQueryChange, search, onSearchDraftChange, onSearch }: {
  data: CatalogOverview;
  query: ClassQuery;
  onQueryChange: (update: ClassQuery | ((current: ClassQuery) => ClassQuery)) => void;
  search: string;
  onSearchDraftChange: (value: string) => void;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return <section className={styles.overview}>
    <StudioMasthead />
    <ClassFamilyLaunchpad lineages={data.lineages} />
    <CardVisualUsage />
    <ClassArchive data={data} query={query} onQueryChange={onQueryChange} search={search} onSearchDraftChange={onSearchDraftChange} onSearch={onSearch} />
    <footer className={styles.dashboardFoot}><span className={styles.online} /><span>Workspace online</span><span aria-hidden="true">·</span><span>{data.counts.cards.toLocaleString()} cards</span><span aria-hidden="true">·</span><span>{data.counts.keywords.toLocaleString()} keywords</span><span className={styles.revisionTime}>Updated {new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(data.head.updatedAt))}</span></footer>
  </section>;
}

export function OverviewPage() {
  const [params, setParams] = useSearchParams();
  const [draftSearch, setDraftSearch] = useState(params.get('q') ?? '');
  const search = params.get('q') ?? '';
  const parsed = readQuerySafely(params);
  const query = parsed.query;
  useEffect(() => setDraftSearch(search), [search]);

  const result = useQuery({
    queryKey: ['catalog', 'overview', search, query],
    queryFn: ({ signal }) => getOverview(signal, params),
    placeholderData: previous => previous,
  });

  function updateQuery(update: ClassQuery | ((current: ClassQuery) => ClassQuery)) {
    setParams(current => {
      const currentQuery = readQuerySafely(current).query;
      const nextQuery = typeof update === 'function' ? update(currentQuery) : update;
      const next = classQueryToSearchParams(nextQuery, current);
      next.set('view', 'overview');
      next.delete('entity');
      return next;
    });
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setParams(current => {
      const next = new URLSearchParams(current);
      const value = draftSearch.trim();
      if (value) next.set('q', value); else next.delete('q');
      next.set('view', 'overview');
      next.delete('after');
      return next;
    });
  }

  if (result.isPending) return <OverviewSkeleton />;
  if (result.isError && isEmptyVaultError(result.error)) return <section className={styles.overviewSetup} aria-labelledby="workspace-setup-title">
    <span className={styles.setupMark} aria-hidden="true">✦</span>
    <span className="eyebrow">WORKSPACE SETUP</span>
    <h1 id="workspace-setup-title">Start your card studio</h1>
    <p>This workspace has no class Vault yet. You can create an independent card now. To link cards to class lineages and use class analytics, an administrator needs to import the team Vault.</p>
    <div className={styles.setupActions}>
      <Link className="button button-primary" to="/?view=cards&create=1">Create an independent card</Link>
      <button className="button button-quiet" type="button" onClick={() => void result.refetch()}>Check again</button>
    </div>
  </section>;
  if (result.isError) return <section className={styles.overviewError} role="alert"><h1>Workspace overview unavailable</h1><p>{apiErrorMessage(result.error)}</p><button className="button button-primary" type="button" onClick={() => void result.refetch()}>Retry overview</button></section>;

  return <>
    {!parsed.valid && <p className={styles.invalidQuery} role="alert">This saved query is invalid. <button className="button button-quiet" type="button" onClick={() => updateQuery(classQueryDefaults)}>Reset query</button></p>}
    <div aria-busy={result.isFetching || undefined}>
      <OverviewContent data={result.data} query={query} onQueryChange={updateQuery} search={draftSearch} onSearchDraftChange={setDraftSearch} onSearch={submitSearch} />
      {result.isFetching && <span className={styles.refreshStatus} role="status">Updating dashboard metrics…</span>}
    </div>
  </>;
}
