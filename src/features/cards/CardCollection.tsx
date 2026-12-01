import { useEffect, useRef, useState, type FocusEvent as ReactFocusEvent, type MouseEvent as ReactMouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router';
import { hrefWithParams } from '../../app/urls';
import type { CardItem, CardRecord, CardRow } from './types';
import type { ClassLineageRoot, ClassRow } from '../classes/types';
import styles from './cards.module.css';
import { CardSnapshot } from './CardSnapshot';
import { CardDeckListRow } from './CardDeckListRow';
import { CardFocusDialog } from './CardFocusDialog';
import { ComparedClassList } from './ComparedClassList';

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
  const focusDialog = focusedId && <CardFocusDialog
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
      {cardLayout === 'list' ? <CardDeckListRow row={row} selected={chosen} /> : <article className={styles.gameCard}>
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
          <ComparedClassList
            columns={classColumns}
            selectedClassByRoot={selectedClassByRoot}
            selectedClassLabelByRoot={selectedClassLabelByRoot}
            params={params}
            renderCard={row => renderCardLink(row, 'list')}
          />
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

export function CardCollectionSkeleton({ layout = 'grid' }: { layout?: 'grid' | 'list' }) {
  return <div className={`${styles.collectionSkeleton}${layout === 'list' ? ` ${styles.collectionSkeletonList}` : ''}`} aria-busy="true" aria-label="Loading card collection">
    <p className="sr-only" role="status">Loading card collection</p>
    {Array.from({ length: 8 }, (_, index) => <div className={styles.skeletonCard} key={index} aria-hidden="true">
      <i />
      <span><b className={index % 3 === 0 ? styles.skeletonShort : undefined} /><small /></span>
    </div>)}
  </div>;
}
