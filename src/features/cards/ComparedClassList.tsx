import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { ClassLineageRoot, ClassRow } from '../classes/types';
import { apiErrorMessage } from '../../ui/feedback';
import { getCardList } from './api';
import { cardListParams } from './filters';
import type { CardRow } from './types';
import styles from './ComparedClassList.module.css';
import galleryStyles from './cards.module.css';

export function ComparedClassList({ columns, selectedClassByRoot, selectedClassLabelByRoot, params, renderCard }: {
  columns: ClassLineageRoot[];
  selectedClassByRoot: ReadonlyMap<string, string>;
  selectedClassLabelByRoot: ReadonlyMap<string, string>;
  params: URLSearchParams;
  renderCard: (row: CardRow) => ReactNode;
}) {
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
  }, [columns.length]);

  const hasMoreColumns = scrollEdges.start || scrollEdges.end;

  return <div className={styles.scrollFrame}>
    {hasMoreColumns && <small id={hintId} className={styles.scrollHint}>Scroll to compare all {columns.length} classes</small>}
    <div
      ref={viewportRef}
      aria-describedby={hasMoreColumns ? hintId : undefined}
      className={styles.viewport}
      data-scroll-start={scrollEdges.start ? 'true' : undefined}
      data-scroll-end={scrollEdges.end ? 'true' : undefined}
      role="region"
      aria-label="Compared class lists"
      tabIndex={hasMoreColumns ? 0 : undefined}
    >
      <div
        className={styles.columns}
        data-column-count={columns.length}
        style={{ '--list-column-count': columns.length } as CSSProperties}
      >
        {columns.map(root => <ClassListColumn
          key={root.slot}
          root={root}
          selectedClassId={selectedClassByRoot.get(root.slot) ?? null}
          selectedClassLabel={selectedClassLabelByRoot.get(root.slot) ?? root.name}
          params={params}
          renderCard={renderCard}
        />)}
      </div>
    </div>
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

  return <section className={styles.column} aria-label={`${selectedClassLabel} cards`}>
    <header className={styles.columnHeading}>
      <span className={styles.columnIcon}>{root.icon ? <img src={root.icon} alt="" /> : <span aria-hidden="true">◇</span>}</span>
      <span><small>C1 FAMILY · {root.name}</small><strong title={selectedClassLabel}>{selectedClassLabel}</strong></span>
      <span className={styles.columnCount} aria-label={`${rows.length} cards shown`}>{rows.length}</span>
    </header>
    {query.isError && <div className={galleryStyles.collectionError} role="alert"><p>{rows.length ? 'The next cards could not be loaded.' : 'Cards could not be loaded.'} {apiErrorMessage(query.error)}</p><button className="button button-quiet" type="button" onClick={() => void query.refetch()}>Retry this class</button></div>}
    {query.isPending && rows.length === 0
      ? <div className={styles.columnSkeleton} aria-busy="true" aria-label={`Loading ${root.name} cards`}>{Array.from({ length: 5 }, (_, index) => <i key={index} />)}</div>
      : rows.length > 0
        ? <div className={styles.items}>{rows.map(renderCard)}</div>
        : !query.isError && <p className={styles.columnEmpty}>No cards in this class match the current filters.</p>}
    {query.hasNextPage && <button className={styles.loadMore} type="button" disabled={query.isFetching} aria-label={`Load more ${root.name} cards`} onClick={() => void query.fetchNextPage()}>
      {query.isFetchingNextPage ? 'Loading…' : 'Show next 24'}
    </button>}
  </section>;
}
