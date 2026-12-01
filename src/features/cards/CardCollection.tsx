import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent as ReactFocusEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router';
import { hrefWithParams } from '../../app/urls';
import type { CardItem, CardRecord, CardRow } from './types';
import type { ClassLineageRoot, ClassRow } from '../classes/types';
import { getCardList } from './api';
import { cardListParams } from './filters';
import { apiErrorMessage } from '../../ui/feedback';
import styles from './cards.module.css';
import { CardFace } from './CardFace';
import { CardSnapshot } from './CardSnapshot';

function rowFromRecord(record: CardRecord | undefined, classOptions: ClassRow[]): CardRow | null {
  if (!record) return null;
  const item = record.item;
  const owner = classOptions.find(option => option.id === item.layoutClassId || option.id === item.ownerId);
  const root = owner ? classOptions.find(option => option.tier === 'C1' && owner.slot.startsWith(option.slot)) ?? owner : undefined;
  return {
    id: item.id, name: item.name, category: item.category, type: item.type, element: item.element, cost: item.cost,
    status: item.status, workflowStatus: item.workflowStatus, ruleTextPreview: item.ruleText.slice(0, 280), artPath: item.artPath,
    ownerId: item.ownerId ?? null, layoutClassId: item.layoutClassId ?? null, slot: item.slot,
    ownerName: owner?.name ?? null, ownerTier: owner?.tier ?? null, ownerSlot: owner?.slot ?? root?.slot ?? null,
    ownerIcon: root?.icon ?? null, ownerArtwork: root?.artwork ?? null,
    nameFontSize: item.nameFontSize ?? 17, typeFontSize: item.typeFontSize ?? 6, elementFontSize: item.elementFontSize ?? 6,
    ruleFontSize: item.ruleFontSize ?? 10, flavourFontSize: item.flavourFontSize ?? 7,
    ruleTextOffsetY: item.ruleTextOffsetY ?? 0, flavourTextOffsetY: item.flavourTextOffsetY ?? 0,
    artZoomPercent: item.artZoomPercent ?? 100, artOffsetXPercent: item.artOffsetXPercent ?? 0, artOffsetYPercent: item.artOffsetYPercent ?? 0,
    artFlipX: item.artFlipX ?? false,
    visualProfile: item.visualProfile ?? null, scenePosterPath: item.scenePosterPath ?? null,
    flavourTextPreview: item.flavourText.slice(0, 240),
  };
}

export function CardCollection({ rows, next, params, density, layout, busy, loading, error, onRetry, classListMode = false, classListLoading = false, classListError, onRetryClassList, record, classOptions = [], classColumns = [], selectedClassByRoot = new Map(), selectedClassLabelByRoot = new Map(), onInspect }: {
  rows?: CardRow[] | undefined;
  next: string | null | undefined;
  params: URLSearchParams;
  density: 'compact' | 'normal' | 'large';
  layout: 'grid' | 'list';
  busy: boolean;
  loading: boolean;
  error?: string | undefined;
  onRetry: () => void;
  classListMode?: boolean;
  classListLoading?: boolean;
  classListError?: string | undefined;
  onRetryClassList?: () => void;
  record?: CardRecord | undefined;
  classOptions?: ClassRow[] | undefined;
  classColumns?: ClassLineageRoot[] | undefined;
  selectedClassByRoot?: ReadonlyMap<string, string> | undefined;
  selectedClassLabelByRoot?: ReadonlyMap<string, string> | undefined;
  onInspect: () => void;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const focusedId = searchParams.get('focus') === '1' ? searchParams.get('id') : null;
  const selected = params.get('id');
  const links = useRef(new Map<string, HTMLAnchorElement>());
  const hadFocus = useRef(false);
  const [tooltip, setTooltip] = useState<{ row: CardRow; left: number; top: number; above: boolean } | null>(null);

  useEffect(() => {
    if (hadFocus.current && !focusedId && selected) {
      requestAnimationFrame(() => links.current.get(selected)?.focus());
    }
    hadFocus.current = Boolean(focusedId);
  }, [focusedId, selected]);

  useEffect(() => {
    const hide = () => setTooltip(null);
    window.addEventListener('resize', hide);
    document.addEventListener('scroll', hide, true);
    return () => {
      window.removeEventListener('resize', hide);
      document.removeEventListener('scroll', hide, true);
    };
  }, []);

  function showTooltip(event: ReactMouseEvent<HTMLAnchorElement> | ReactFocusEvent<HTMLAnchorElement>, row: CardRow) {
    const rect = event.currentTarget.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 16);
    const center = Math.max(width / 2 + 8, Math.min(rect.left + rect.width / 2, window.innerWidth - width / 2 - 8));
    const belowSpace = window.innerHeight - rect.bottom;
    const above = belowSpace < 270 && rect.top > 220;
    setTooltip({ row, left: center, top: above ? Math.max(12, rect.top - 9) : Math.min(rect.bottom + 9, window.innerHeight - 12), above });
  }

  function closeFocus() {
    setSearchParams(current => {
      const nextParams = new URLSearchParams(current);
      nextParams.delete('focus');
      return nextParams;
    });
  }

  const focusedRow = focusedId ? rows?.find(row => row.id === focusedId) ?? rowFromRecord(record, classOptions) : null;
  const selectedRow = !classListMode && selected ? rows?.find(row => row.id === selected) : undefined;
  const focusDialog = focusedId && <CardFocus
    row={focusedRow}
    item={record?.item}
    loading={!focusedRow && !record}
    onClose={closeFocus}
    onInspect={() => { closeFocus(); onInspect(); }}
  />;

  function renderCardLink(row: CardRow, cardLayout: 'grid' | 'list') {
    const href = hrefWithParams(params, { view: 'cards', id: row.id, focus: '1', create: null, edit: null, saved: null, error: null });
    const chosen = selected === row.id;
    return <Link
      className={styles.gameCardLink}
      data-selected={chosen ? 'true' : undefined}
      aria-current={chosen ? 'true' : undefined}
      aria-describedby={tooltip?.row.id === row.id ? 'gallery-card-tooltip' : undefined}
      aria-label={`Open card focus: ${row.name || 'Untitled card'}, ${row.type || 'Free Note'}, ${row.status === 'CONFIRMADO' ? 'confirmed' : 'draft'}`}
      to={href}
      ref={node => { if (node) links.current.set(row.id, node); else links.current.delete(row.id); }}
      onMouseEnter={event => showTooltip(event, row)}
      onMouseLeave={event => { if (document.activeElement !== event.currentTarget) setTooltip(null); }}
      onFocus={event => showTooltip(event, row)}
      onBlur={() => setTooltip(null)}
      key={row.id}
    >
      {cardLayout === 'list' ? <DeckListCard row={row} /> : <article className={styles.gameCard}>
        <CardSnapshot row={row} />
        <header className={styles.gameCardHeading}><h3>{row.name || '?'}</h3><span className={row.status === 'CONFIRMADO' ? styles.confirmedStatus : undefined}>{row.status === 'CONFIRMADO' ? 'Confirmed' : 'Draft'}</span></header>
        <p className={styles.gameCardMeta}>{row.category} · {row.type || 'Free Note'}{row.ownerName ? ' · ' + row.ownerName : ''}</p>
      </article>}
    </Link>;
  }

  return <section className={styles.collectionPanel} aria-label="Card collection">
    {classListMode ? <div className={styles.collectionViewport}>
      {classListError
        ? <div className={styles.collectionError} role="alert"><p>Class columns could not be loaded. {classListError}</p><button className="button button-quiet" type="button" onClick={onRetryClassList}>Retry class comparison</button></div>
        : classListLoading || classColumns.length === 0
          ? <CardCollectionSkeleton layout="list" />
          : <div className={styles.cardGrid} data-density={density} data-layout="list" data-focused={focusedId ? 'true' : undefined} aria-label="Cards by selected party class">
            <ComparedClassListViewport columnCount={classColumns.length}>
              <div className={styles.deckListColumns} data-column-count={classColumns.length} style={{ '--list-column-count': classColumns.length } as CSSProperties}>
              {classColumns.map(root => <ClassListColumn
                key={root.slot}
                root={root}
                selectedClassId={selectedClassByRoot.get(root.slot) ?? null}
                selectedClassLabel={selectedClassLabelByRoot.get(root.slot) ?? root.name}
                params={params}
                renderCard={row => renderCardLink(row, 'list')}
              />)}
              </div>
            </ComparedClassListViewport>
          </div>}
      {focusDialog}
    </div> : <>
      {error && <div className={styles.collectionError} role="alert"><p>Cards could not be loaded. {error}</p><button className="button button-quiet" type="button" onClick={onRetry}>Retry collection</button></div>}
      {loading ? <CardCollectionSkeleton layout={layout} /> : rows?.length ? <div className={styles.collectionViewport}>
        <div className={styles.cardGrid} data-density={density} data-layout={layout} data-focused={focusedId ? 'true' : undefined} aria-busy={busy} aria-label="Cards in this collection">
          {rows.map(row => renderCardLink(row, layout))}
        </div>
        {next && <Link className={styles.nextPage} to={hrefWithParams(params, { after: next, id: null, focus: null, create: null, edit: null, saved: null })}>Next collection page <span aria-hidden="true">→</span></Link>}
        {focusDialog}
        {selectedRow && <span className="sr-only" role="status">Selected {selectedRow.name || 'card'} in the collection.</span>}
      </div> : !error && <div className={styles.emptyState}><strong>No cards in this collection</strong><p>Change a filter or choose another class scope. Your current category and family stay selected.</p></div>}
    </>}
    {tooltip && createPortal(<div id="gallery-card-tooltip" role="tooltip" className={styles.cardTooltip} data-above={tooltip.above ? 'true' : undefined} style={{ left: tooltip.left, top: tooltip.top }}>
      <strong>{tooltip.row.name || 'Untitled card'}</strong>
      <span>{tooltip.row.type || 'Free Note'} · {tooltip.row.element || 'Neutral'} · Cost {tooltip.row.cost || '0'}</span>
      <p>{tooltip.row.ruleTextPreview || 'No rules written yet.'}</p>
    </div>, document.body)}
  </section>;
}

function ComparedClassListViewport({ children, columnCount }: { children: ReactNode; columnCount: number }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const hintId = useId();
  const [scrollEdges, setScrollEdges] = useState({ start: false, end: false });

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const updateEdges = () => {
      const maxScroll = viewport.scrollWidth - viewport.clientWidth;
      const start = viewport.scrollLeft > 1;
      const end = viewport.scrollLeft < maxScroll - 1;
      setScrollEdges(current => current.start === start && current.end === end ? current : { start, end });
    };
    updateEdges();
    viewport.addEventListener('scroll', updateEdges, { passive: true });
    const observer = new ResizeObserver(updateEdges);
    observer.observe(viewport);
    return () => {
      viewport.removeEventListener('scroll', updateEdges);
      observer.disconnect();
    };
  }, [columnCount]);

  const hasMoreColumns = scrollEdges.start || scrollEdges.end;
  return <div className={styles.deckListScrollFrame}>
    {hasMoreColumns && <small id={hintId} className={styles.deckListScrollHint}>Scroll to compare all {columnCount} classes</small>}
    <div
      ref={viewportRef}
      aria-describedby={hasMoreColumns ? hintId : undefined}
      className={styles.deckListViewport}
      data-scroll-start={scrollEdges.start ? 'true' : undefined}
      data-scroll-end={scrollEdges.end ? 'true' : undefined}
      role="region"
      aria-label="Compared class lists"
      tabIndex={hasMoreColumns ? 0 : undefined}
    >{children}</div>
  </div>;
}

function ClassListColumn({ root, selectedClassId, selectedClassLabel, params, renderCard }: {
  root: ClassLineageRoot;
  selectedClassId: string | null;
  selectedClassLabel: string;
  params: URLSearchParams;
  renderCard: (row: CardRow) => ReactNode;
}) {
  const queryParams = cardListParams(params);
  for (const key of ['family', 'classId', 'compareClass', 'after', 'group']) queryParams.delete(key);
  queryParams.set('category', 'class');
  queryParams.set('family', root.slot);
  if (selectedClassId) queryParams.set('classId', selectedClassId);
  const serializedParams = queryParams.toString();
  const query = useInfiniteQuery({
    queryKey: ['catalog', 'cards', 'list', 'party-column', root.slot, selectedClassId, serializedParams],
    queryFn: ({ pageParam, signal }) => {
      const pageParams = new URLSearchParams(serializedParams);
      if (typeof pageParam === 'string' && pageParam) pageParams.set('after', pageParam);
      return getCardList(pageParams, signal);
    },
    initialPageParam: null as string | null,
    getNextPageParam: page => page.next ?? undefined,
  });
  const rows = query.data?.pages.flatMap(page => page.items) ?? [];

  return <section className={styles.deckListColumn} aria-label={`${selectedClassLabel} cards`}>
    <header className={styles.deckListColumnHeading}>
      <span className={styles.deckListColumnIcon}>{root.icon ? <img src={root.icon} alt="" /> : <span aria-hidden="true">◇</span>}</span>
      <span><small>C1 FAMILY · {root.name}</small><strong title={selectedClassLabel}>{selectedClassLabel}</strong></span>
      <span className={styles.deckListColumnCount} aria-label={`${rows.length} cards shown`}>{rows.length}</span>
    </header>
    {query.isError && <div className={styles.collectionError} role="alert"><p>{rows.length ? 'The next cards could not be loaded.' : 'Cards could not be loaded.'} {apiErrorMessage(query.error)}</p><button className="button button-quiet" type="button" onClick={() => void query.refetch()}>Retry this class</button></div>}
    {query.isPending && rows.length === 0
      ? <div className={styles.deckListColumnSkeleton} aria-busy="true" aria-label={`Loading ${root.name} cards`}>{Array.from({ length: 5 }, (_, index) => <i key={index} />)}</div>
      : rows.length > 0
        ? <div className={styles.deckListItems}>{rows.map(renderCard)}</div>
        : !query.isError && <p className={styles.deckListColumnEmpty}>No cards in this class match the current filters.</p>}
    {query.hasNextPage && <button className={styles.deckListLoadMore} type="button" disabled={query.isFetching} aria-label={`Load more ${root.name} cards`} onClick={() => void query.fetchNextPage()}>
      {query.isFetchingNextPage ? 'Loading…' : 'Show next 24'}
    </button>}
  </section>;
}

const elementAssetNames = {
  Neutral: 'neutral', Fire: 'fire', Earth: 'earth', Water: 'water', Wind: 'wind',
  Nature: 'nature', Spiritual: 'spiritual', Arcane: 'arcane', Profane: 'profane', Holy: 'holy',
} as const;

function DeckListCard({ row }: { row: CardRow }) {
  const artPath = row.scenePosterPath || row.artPath || row.ownerArtwork;
  const image = artPath ? `/media/${artPath.split('/').map(encodeURIComponent).join('/')}` : null;
  const element = row.element && row.element in elementAssetNames ? row.element as keyof typeof elementAssetNames : null;
  const tier = row.ownerTier === 'SPEC' ? 'C3' : row.ownerTier;
  return <article className={styles.deckListCard} data-tier={tier ?? 'none'}>
    {image && <img className={styles.deckListArt} src={image} alt="" loading="lazy" aria-hidden="true" />}
    <span className={styles.deckListCost} aria-label={`Cost ${row.cost || '0'}`}>{row.cost || '0'}</span>
    <div className={styles.deckListIdentity}>
      <h3>{row.name || 'Untitled card'}</h3>
      <span>{row.type || 'Free Note'}{row.ownerName ? ` · ${row.ownerName}` : ''}</span>
    </div>
    <div className={styles.deckListDetails}>
      {element && <img src={`/media/media_vault/official/final/element/${elementAssetNames[element]}/transparent.png`} alt={row.element} title={row.element} loading="lazy" />}
    </div>
  </article>;
}

function CardFocus({ row, item, loading, onClose, onInspect }: {
  row: CardRow | null;
  item?: CardItem | undefined;
  loading: boolean;
  onClose: () => void;
  onInspect: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    requestAnimationFrame(() => closeButton.current?.focus());
    return () => { if (element.open) element.close(); };
  }, []);

  const visualRow = row && item?.id === row.id
    ? {
        ...row,
        artFlipX: item.artFlipX ?? false,
        goldMaskPath: item.goldMaskPath ?? null, prismMaskPath: item.prismMaskPath ?? null,
        sceneSettings: item.sceneSettings ?? null, scenePosterPath: item.scenePosterPath ?? null,
        sceneBackPath: item.sceneBackPath ?? null, sceneMidPath: item.sceneMidPath ?? null,
        sceneFrontPath: item.sceneFrontPath ?? null, sceneSmokePath: item.sceneSmokePath ?? null,
      }
    : row;
  return <dialog
    ref={dialog}
    className={styles.focusDialog}
    aria-labelledby="focused-card-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}
  >
    <div className={styles.focusDialogBody}>
      <header className={styles.focusHeading}>
        <div><span className="eyebrow">CARD FOCUS · COLLECTION POSITION PRESERVED</span><h2 id="focused-card-title">{visualRow?.name || item?.name || (loading ? 'Loading card' : 'Card preview')}</h2></div>
        <button ref={closeButton} className="button button-quiet" type="button" onClick={onClose} aria-label="Close card focus">Close</button>
      </header>
      {visualRow ? <div className={styles.focusContent}>
        <div className={styles.focusCard}><CardFace row={visualRow} fullRule={item?.ruleText} fullFlavour={item?.flavourText} fitText animatedMana /></div>
        <div className={styles.focusCopy}>
          <span className="eyebrow">{visualRow.category} · {visualRow.type || 'Free Note'}</span>
          <p className={styles.focusRule}>{item?.ruleText || visualRow.ruleTextPreview || 'No rules written yet.'}</p>
          {item?.flavourText && <div><span className={styles.fieldCaption}>FLAVOUR TEXT</span><p>{item.flavourText}</p></div>}
          <p className={styles.focusMeta}>{visualRow.element || item?.element || 'Neutral'} · Cost {visualRow.cost || item?.cost || '0'} · {visualRow.status === 'CONFIRMADO' ? 'Confirmed' : 'Draft'}</p>
          <button className="button button-primary" type="button" onClick={onInspect}>Inspect and edit fields</button>
        </div>
      </div> : loading ? <div className={styles.focusSkeleton} aria-busy="true"><p className="sr-only" role="status">Loading focused card</p><span /><div><i /><i /><i /></div></div> : <p>Card preview unavailable. Close focus to continue in the collection.</p>}
    </div>
  </dialog>;
}

export function CardCollectionSkeleton({ layout = 'grid' }: { layout?: 'grid' | 'list' }) {
  return <div className={`${styles.collectionSkeleton}${layout === 'list' ? ` ${styles.collectionSkeletonList}` : ''}`} aria-busy="true" aria-label="Loading card collection">
    <p className="sr-only" role="status">Loading card collection</p>
    {Array.from({ length: 8 }, (_, index) => <div className={styles.skeletonCard} key={index} aria-hidden="true">
      <i />
      <span><b className={index % 3 === 0 ? styles.skeletonShort : undefined} /><small /></span>
    </div>)}
  </div>;
}
