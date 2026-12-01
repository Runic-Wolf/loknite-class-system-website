import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { hrefWithParams, withoutRecordParams } from '../../app/urls';
import { isEmptyVaultError } from '../../app/api';
import { apiErrorMessage } from '../../ui/feedback';
import { getClassLineage, getClassOptions, getOverview } from '../classes/api';
import { buildClassProgression, classNodeLabel } from '../classes/progression';
import type { ClassLineageRoot, ClassRow } from '../classes/types';
import { CardEditor } from './CardEditor';
import { createCard, deleteCard, getCard, getCardList, moveCard as moveCardApi, setCardConfirmation, updateCard } from './api';
import type { CardRecord, CardWrite } from './types';
import styles from './cards.module.css';
import { useIdempotencyKey } from '../../ui/useIdempotencyKey';
import { CardCollection } from './CardCollection';
import { CardFilterBar } from './CardFilterBar';
import { cardListParams, categoryOptions, filtersFromParams } from './filters';
import type { CardFilters } from './filters';
import { CollectionClassRail } from './CollectionClassRail';
import { CollectionGroupRail } from './CollectionGroupRail';
import { CardMoveControl } from './CardMoveControl';
import { VisualPublicationHistory } from './VisualPublicationHistory';
import { cardFrameId } from '../../../shared/card-frame-id.js';
import { PARTY_CLASS_LIMIT } from '../../../shared/party-class-limit.js';
import type { CardCategory } from './types';

function useWideInspector() {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1720px)').matches);

  useEffect(() => {
    const query = window.matchMedia('(min-width: 1720px)');
    const update = () => setWide(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return wide;
}

function mediaUrl(path: string | null): string | null {
  return path ? `/media/${path.split('/').map(encodeURIComponent).join('/')}` : null;
}

function ViewMenu({ density, layout, onDensityChange, onLayoutChange }: { density: 'compact' | 'normal' | 'large'; layout: 'grid' | 'list'; onDensityChange: (value: 'compact' | 'normal' | 'large') => void; onLayoutChange: (value: 'grid' | 'list') => void }) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const triggerRef = useRef<HTMLElement>(null);
  const options = [['compact', 'Compact'], ['normal', 'Normal'], ['large', 'Large']] as const;

  return <details className={styles.viewMenu} ref={menuRef} onKeyDown={event => {
    if (event.key === 'Escape') {
      menuRef.current?.removeAttribute('open');
      triggerRef.current?.focus();
    }
  }}>
    <summary ref={triggerRef} title={`View options · ${layout === 'list' ? 'List' : density}`} aria-label={`View options, current view ${layout === 'list' ? 'List' : density + ' grid'}`}><ViewGlyph layout={layout} density={density} /></summary>
    <div className={styles.viewMenuPanel} role="group" aria-label="Card view">
      <button className={styles.viewMenuChoice} data-selected={String(layout === 'list')} type="button" aria-pressed={layout === 'list'}
        onClick={() => { onLayoutChange('list'); menuRef.current?.removeAttribute('open'); }}><ViewGlyph layout="list" density={density} />List</button>
      <span className={styles.viewMenuDivider} aria-hidden="true" />
      {options.map(([value, label]) => <button className={styles.viewMenuChoice} data-selected={String(layout === 'grid' && density === value)} type="button" key={value} aria-pressed={layout === 'grid' && density === value}
        onClick={() => { onDensityChange(value); onLayoutChange('grid'); menuRef.current?.removeAttribute('open'); }}><ViewGlyph layout="grid" density={value} />{label} grid</button>)}
    </div>
  </details>;
}

function ViewGlyph({ layout, density }: { layout: 'grid' | 'list'; density: 'compact' | 'normal' | 'large' }) {
  if (layout === 'list') return <svg className={styles.viewGlyph} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <rect x="2.5" y="3" width="5" height="5" rx="1" /><path d="M10 4h11M10 7h8" />
    <rect x="2.5" y="10" width="5" height="5" rx="1" /><path d="M10 11h11M10 14h8" />
    <rect x="2.5" y="17" width="5" height="5" rx="1" /><path d="M10 18h11M10 21h8" />
  </svg>;
  const cells = density === 'compact'
    ? [[2, 2, 4, 6], [8, 2, 4, 6], [14, 2, 4, 6], [20, 2, 2, 6], [2, 10, 4, 6], [8, 10, 4, 6], [14, 10, 4, 6], [20, 10, 2, 6], [2, 18, 4, 4], [8, 18, 4, 4], [14, 18, 4, 4], [20, 18, 2, 4]]
    : density === 'normal'
      ? [[2, 2, 6, 9], [10, 2, 6, 9], [18, 2, 4, 9], [2, 13, 6, 9], [10, 13, 6, 9], [18, 13, 4, 9]]
      : [[2, 2, 9, 9], [13, 2, 9, 9], [2, 13, 9, 9], [13, 13, 9, 9]];
  return <svg className={styles.viewGlyph} viewBox="0 0 24 24" aria-hidden="true" focusable="false">{cells.map(([x, y, width, height], index) => <rect key={index} x={x} y={y} width={width} height={height} rx="1.2" />)}</svg>;
}

export function CardsPage() {
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const comparisonIds = [...new Set(params.getAll('compareClass'))];
  const selectedClassIds = [...new Set([...params.getAll('classId'), ...comparisonIds])];
  const listParams = cardListParams(params);
  if (selectedClassIds.length) listParams.delete('family');
  if (comparisonIds.length) for (const key of ['family', 'origin']) listParams.delete(key);
  const queryString = listParams.toString();
  const filterStateParams = cardListParams(params);
  for (const key of ['origin', 'family', 'classId', 'compareClass', 'group', 'after', 'owner']) filterStateParams.delete(key);
  const filterStateKey = filterStateParams.toString();
  const appliedQuery = params.get('q') ?? '';
  const [filters, setFilters] = useState<CardFilters>(() => filtersFromParams(params));
  const id = params.get('id');
  const creating = params.get('create') === '1' && !id;
  const familySlot = params.get('family');
  const categoryValue = params.get('category') ?? '';
  const appliedCategory = categoryOptions.find(([value]) => value === categoryValue)?.[0] || 'class';
  const groupCategory = categoryOptions.find(([value]) => value && value !== 'class' && value === categoryValue)?.[0] as Exclude<CardCategory, 'class'> | undefined;
  const groupSlot = params.get('group');
  const [density, setDensity] = useState<'compact' | 'normal' | 'large'>(() => {
    try {
      const saved = localStorage.getItem('lcs-card-density');
      return saved === 'compact' || saved === 'large' ? saved : 'normal';
    } catch { return 'normal'; }
  });
  const [layout, setLayout] = useState<'grid' | 'list'>(() => {
    try { return localStorage.getItem('lcs-card-layout') === 'list' ? 'list' : 'grid'; }
    catch { return 'grid'; }
  });
  const classListMode = layout === 'list' && appliedCategory === 'class' && Boolean(familySlot || selectedClassIds.length);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorRequest, setInspectorRequest] = useState(0);
  const inspectorRef = useRef<HTMLElement | null>(null);
  const inspectorToggleRef = useRef<HTMLButtonElement | null>(null);
  const wideInspector = useWideInspector();
  const showInspector = wideInspector || inspectorOpen || creating;
  const list = useQuery({
    queryKey: ['catalog', 'cards', 'list', queryString],
    queryFn: ({ signal }) => getCardList(new URLSearchParams(queryString), signal),
    placeholderData: previous => previous,
    enabled: !classListMode,
  });
  const detail = useQuery({
    queryKey: ['catalog', 'cards', 'record', id],
    queryFn: ({ signal }) => getCard(id ?? '', signal),
    enabled: Boolean(id),
  });
  const overview = useQuery({ queryKey: ['catalog', 'overview'], queryFn: ({ signal }) => getOverview(signal) });
  const lineage = useQuery({
    queryKey: ['catalog', 'classes', 'lineage', familySlot],
    queryFn: ({ signal }) => getClassLineage(familySlot ?? '', signal),
    enabled: Boolean(familySlot),
  });
  const classDetailIds = selectedClassIds;
  const classDetails = useQuery({
    queryKey: ['catalog', 'classes', 'options', classDetailIds],
    queryFn: ({ signal }) => getClassOptions(classDetailIds, signal),
    enabled: classDetailIds.length > 0,
  });
  const progression = lineage.data ? buildClassProgression(lineage.data) : null;
  const classOptions = progression ? [
    progression.root,
    ...progression.branches.flatMap(branch => [branch.item, ...branch.classes.flatMap(path => [path.item, ...path.specializations])]),
  ] : [];
  const lineages = overview.data?.lineages ?? [];
  const classDetailsById = new Map((classDetails.data?.items ?? []).map(item => [item.id, item]));
  const selectedClassPresentationCache = useRef(new Map<string, { id: string; name: string; tier: ClassRow['tier']; slot: string; icon: string | null }>());
  useEffect(() => {
    for (const item of [...(classDetails.data?.items ?? []), ...classOptions, ...lineages]) {
      const existing = selectedClassPresentationCache.current.get(item.id);
      selectedClassPresentationCache.current.set(item.id, {
        id: item.id,
        name: item.name,
        tier: item.tier,
        slot: item.slot,
        icon: 'icon' in item ? item.icon : existing?.icon ?? null,
      });
    }
  }, [classDetails.data?.items, classOptions, lineages]);
  function classSummaryForId(classId: string) {
    return classDetailsById.get(classId)
      ?? classOptions.find(option => option.id === classId)
      ?? selectedClassPresentationCache.current.get(classId)
      ?? lineages.find(root => root.id === classId);
  }
  const vaultNotImported = isEmptyVaultError(overview.error);
  const classCatalogState = overview.isPending || (overview.isFetching && overview.isError) ? 'loading'
    : vaultNotImported || (!overview.isError && lineages.length === 0) ? 'empty'
      : overview.isError ? 'error' : 'ready';
  const activeRoot = lineages.find(item => item.slot === familySlot);
  const initialOwnerId = selectedClassIds.length === 1 ? selectedClassIds[0] ?? null : activeRoot && selectedClassIds.length === 0 ? activeRoot.id : null;
  function rootSlotForClassId(classId: string): string | null {
    const item = classSummaryForId(classId);
    return item?.slot.split('/')[0] ?? familySlot;
  }
  const galleryClassIds = selectedClassIds;
  const selectedFamilySlots = galleryClassIds.length
    ? [...new Set(galleryClassIds.map(rootSlotForClassId).filter((slot): slot is string => Boolean(slot)))]
    : activeRoot ? [activeRoot.slot] : [];
  const galleryClassColumns = selectedFamilySlots
    .map(slot => lineages.find(root => root.slot === slot))
    .filter((root): root is ClassLineageRoot => Boolean(root));
  const selectedClassLabels = selectedClassIds.map(classId => {
    const item = classSummaryForId(classId);
    return item ? `${item.tier} · ${item.name || 'Unnamed class'}` : classId;
  });
  const selectedParty = selectedClassIds.map((classId, index) => {
    const item = classSummaryForId(classId);
    const family = lineages.find(root => root.slot === rootSlotForClassId(classId));
    return {
      id: classId,
      name: item?.name || selectedClassLabels[index] || classId,
      tier: item?.tier ?? 'Class',
      familyName: family?.name || 'Class family',
      familyIcon: family?.icon ?? null,
    };
  });
  const selectedClassByRoot = new Map<string, string>();
  const selectedClassLabelByRoot = new Map<string, string>();
  selectedClassIds.forEach((classId, index) => {
    const slot = rootSlotForClassId(classId);
    if (slot) {
      selectedClassByRoot.set(slot, classId);
      selectedClassLabelByRoot.set(slot, selectedClassLabels[index] ?? classId);
    }
  });
  const unresolvedClassSelection = selectedClassIds.some(classId =>
    !classDetailsById.has(classId) && !classOptions.some(option => option.id === classId) && !lineages.some(root => root.id === classId));
  const invalidPartySelection = !unresolvedClassSelection && (
    selectedClassIds.length > PARTY_CLASS_LIMIT || new Set(selectedClassIds.map(rootSlotForClassId)).size !== selectedClassIds.length
  );
  const classListError = classListMode
    ? overview.isError ? apiErrorMessage(overview.error)
      : classDetails.isError ? apiErrorMessage(classDetails.error)
        : classDetails.data && unresolvedClassSelection ? 'A selected class is missing from the catalog. Remove its filter and choose a class again.'
          : invalidPartySelection ? 'Choose up to four classes, with only one class from each C1 family.'
            : !overview.isPending && galleryClassColumns.length === 0 ? 'This C1 family is no longer available in the catalog.'
              : undefined
    : undefined;
  const classListLoading = classListMode && !classListError && (
    overview.isPending || unresolvedClassSelection
  );
  const classListRetry = () => {
    if (overview.isError) void overview.refetch();
    else if (classDetails.isError) void classDetails.refetch();
  };

  useEffect(() => setFilters(filtersFromParams(new URLSearchParams(filterStateKey))), [filterStateKey]);
  useEffect(() => {
    const query = filters.q.trim();
    if (query === appliedQuery) return;
    const timer = window.setTimeout(() => setParams(current => {
      const next = new URLSearchParams(current);
      if (query) next.set('q', query); else next.delete('q');
      for (const key of ['after', 'id', 'focus', 'create', 'edit', 'saved', 'error']) next.delete(key);
      return next;
    }, { replace: true }), 260);
    return () => window.clearTimeout(timer);
  }, [filters.q, appliedQuery, setParams]);
  useEffect(() => {
    try { localStorage.setItem('lcs-card-density', density); } catch { /* Density remains active for this page session. */ }
  }, [density]);
  useEffect(() => {
    try { localStorage.setItem('lcs-card-layout', layout); } catch { /* View remains active for this page session. */ }
  }, [layout]);
  useEffect(() => {
    if (creating) {
      setInspectorOpen(true);
      setInspectorRequest(value => value + 1);
    }
    else if (!id) setInspectorOpen(false);
  }, [creating, id]);
  useEffect(() => {
    if (!inspectorRequest) return;
    const frame = requestAnimationFrame(() => {
      const panel = inspectorRef.current;
      if (!panel) return;
      if (!wideInspector) {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        panel.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
      panel.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [inspectorRequest, wideInspector]);

  function revealInspector() {
    setInspectorOpen(true);
    setInspectorRequest(value => value + 1);
  }

  function closeInspector() {
    setInspectorOpen(false);
    requestAnimationFrame(() => inspectorToggleRef.current?.focus());
  }

  function applyFilters(nextFilters: CardFilters, immediate = true) {
    setFilters(nextFilters);
    if (!immediate) return;
    setParams(current => {
      const next = new URLSearchParams(current);
      const previousCategory = next.get('category') ?? '';
      if (previousCategory !== nextFilters.category) {
        for (const key of ['family', 'classId', 'origin', 'compareClass', 'group']) next.delete(key);
        if (nextFilters.category && nextFilters.category !== 'class') next.set('group', '0');
      }
      for (const key of ['q', 'category', 'status'] as const) {
        const value = nextFilters[key].trim();
        if (value) next.set(key, value); else next.delete(key);
      }
      for (const [key, values, options] of [
        ['type', nextFilters.types, ['Class Mechanic', 'Power', 'Attack', 'Skill', 'Other']],
        ['cost', nextFilters.costs, ['0', '1', '2', '3']],
        ['element', nextFilters.elements, ['Neutral', 'Fire', 'Earth', 'Water', 'Wind', 'Nature', 'Spiritual', 'Arcane', 'Profane', 'Holy']],
      ] as const) {
        next.delete(key);
        for (const value of options) if (values.includes(value as never)) next.append(key, value);
      }
      next.delete('tag');
      for (const tag of nextFilters.tags) next.append('tag', tag);
      next.delete('tier');
      if (nextFilters.category === 'class') for (const tier of nextFilters.tiers) next.append('tier', tier);
      next.set('view', 'cards');
      if (!nextFilters.category || nextFilters.category === 'class') next.delete('group');
      if (nextFilters.category !== 'class') for (const key of ['family', 'classId', 'origin', 'compareClass']) next.delete(key);
      for (const key of ['after', 'id', 'focus', 'create', 'edit', 'saved', 'error']) next.delete(key);
      return next;
    }, { replace: true });
  }

  function clearFilters() {
    setParams(current => {
      const next = new URLSearchParams(current);
      for (const key of ['q', 'status', 'tag', 'type', 'cost', 'element', 'tier', 'origin', 'family', 'classId', 'compareClass', 'group', 'after', 'id', 'focus', 'create', 'edit', 'saved', 'error']) next.delete(key);
      next.set('view', 'cards');
      return next;
    }, { replace: true });
  }

  function removeFilter(key: string, value?: string) {
    setParams(current => {
      const next = new URLSearchParams(current);
      if (key === 'classScope') for (const scopeKey of ['family', 'classId', 'compareClass', 'tier']) next.delete(scopeKey);
      else if (key === 'partyClass' && value !== undefined) {
        const values = [...new Set([...current.getAll('classId'), ...current.getAll('compareClass')])].filter(item => item !== value);
        next.delete('classId');
        next.delete('compareClass');
        for (const item of values) next.append('classId', item);
        if (values.length === 0) next.delete('family');
      }
      else if (value === undefined) next.delete(key);
      else {
        const values = next.getAll(key).filter(item => item !== value);
        next.delete(key);
        for (const item of values) next.append(key, item);
        if (key === 'classId' && values.length === 0) next.delete('family');
      }
      for (const stateKey of ['after', 'id', 'focus', 'create', 'edit', 'saved', 'error']) next.delete(stateKey);
      return next;
    }, { replace: true });
  }

  function toggleGalleryClass(classId: string) {
    setParams(current => {
      const next = new URLSearchParams(current);
      next.set('view', 'cards');
      next.set('category', 'class');
      const allSelected = [...new Set([...current.getAll('classId'), ...current.getAll('compareClass')])];
      const classRootSlot = rootSlotForClassId(classId);
      if (!classRootSlot) return current;
      const familySlots = new Set(allSelected.map(rootSlotForClassId).filter((slot): slot is string => Boolean(slot)));
      const alreadySelected = allSelected.includes(classId);
      if (!alreadySelected && !familySlots.has(classRootSlot) && familySlots.size >= PARTY_CLASS_LIMIT) return current;
      const values = alreadySelected
        ? allSelected.filter(idValue => idValue !== classId)
        : [...allSelected.filter(idValue => rootSlotForClassId(idValue) !== classRootSlot), classId];
      next.delete('classId');
      next.delete('compareClass');
      for (const value of values) next.append('classId', value);
      if (values.length === 0) next.delete('family');
      else next.set('family', familySlot ?? classRootSlot);
      for (const key of ['origin', 'tier', 'group', 'after', 'id', 'focus', 'create', 'edit', 'saved', 'error']) next.delete(key);
      return next;
    }, { replace: true });
  }

  function selectGalleryFamily(root: ClassLineageRoot) {
    setParams(current => {
      const next = new URLSearchParams(current);
      next.set('view', 'cards');
      next.set('category', 'class');
      next.set('family', root.slot);
      const selected = [...new Set([...current.getAll('classId'), ...current.getAll('compareClass')])];
      next.delete('classId');
      next.delete('compareClass');
      for (const classId of selected.length ? selected : [root.id]) next.append('classId', classId);
      for (const key of ['origin', 'tier', 'group', 'after', 'id', 'focus', 'create', 'edit', 'saved', 'error']) next.delete(key);
      return next;
    }, { replace: true });
  }

  function clearClassScope() {
    setParams(current => {
      const next = new URLSearchParams(current);
      for (const key of ['family', 'classId', 'compareClass', 'tier', 'origin']) next.delete(key);
      for (const key of ['after', 'id', 'focus', 'create', 'edit', 'saved', 'error']) next.delete(key);
      return next;
    }, { replace: true });
  }

  function openNewCard() {
    setParams(current => {
      const next = new URLSearchParams(current);
      next.set('view', 'cards'); next.set('create', '1');
      for (const key of ['id', 'focus', 'edit', 'saved', 'error']) next.delete(key);
      return next;
    });
    setInspectorRequest(current => current + 1);
  }

  const filtered = ['q', 'status', 'tag', 'type', 'cost', 'element', 'tier', 'origin', 'family', 'classId', 'compareClass'].some(key => params.has(key));
  const originLabel = params.get('origin') ? lineages.find(root => root.slot === params.get('origin'))?.name ?? params.get('origin') : null;
  const scopeLabel = activeRoot ? `All classes · ${activeRoot.name}` : familySlot ?? null;
  const appliedFilters = [
    ...(params.get('q') ? [{ key: 'q', value: undefined, label: `Search “${params.get('q')}”` }] : []),
    ...params.getAll('type').map(value => ({ key: 'type', value, label: value })),
    ...params.getAll('cost').map(value => ({ key: 'cost', value, label: `Cost ${value}` })),
    ...params.getAll('element').map(value => ({ key: 'element', value, label: value })),
    ...selectedClassIds.map((classId, index) => ({ key: 'partyClass', value: classId, label: selectedClassLabels[index] ?? 'Class' })),
    ...(params.get('status') ? [{ key: 'status', value: undefined, label: params.get('status') === 'CONFIRMADO' ? 'Confirmed' : 'Draft' }] : []),
    ...params.getAll('tag').map(value => ({ key: 'tag', value, label: `Tag ${value}` })),
    ...params.getAll('tier').map(value => ({ key: 'tier', value, label: `C-Tier ${value}` })),
    ...(originLabel ? [{ key: 'origin', value: undefined, label: `Legacy cards · ${originLabel}` }] : []),
    ...(familySlot && !selectedClassIds.length ? [{ key: 'classScope', value: undefined, label: scopeLabel ?? 'Class family' }] : []),
  ];
  const inspectorPanel = (showInspector || creating) && <aside ref={inspectorRef} className={`${styles.inspectorColumn}${creating ? ` ${styles.createInspector}` : ''}`} id="card-inspector" aria-label={creating ? 'Card editor' : 'Card inspector'} tabIndex={-1}>
    {!creating && <header className={styles.inspectorHeading}><div><span className="eyebrow">INSPECT</span><h2>{detail.data?.item.name || 'Card details'}</h2></div>{!wideInspector && <button className="button button-quiet" type="button" onClick={closeInspector}>Close</button>}</header>}
    <CardDetail
      id={id}
      creating={creating}
      record={detail.data}
      pending={detail.isPending}
      error={detail.isError ? apiErrorMessage(detail.error) : undefined}
      onRetry={() => void detail.refetch()}
      lineages={lineages}
      classCatalogState={classCatalogState}
      onRetryClassCatalog={() => void overview.refetch()}
      initialCategory={appliedCategory}
      initialOwnerId={initialOwnerId}
      initialSlot={groupCategory && groupSlot !== null && /^\d{1,2}$/.test(groupSlot) ? Number(groupSlot) : undefined}
      classOptions={classOptions}
      onSave={async (input, idempotencyKey, createAnother, expectedVersion) => {
        let result: CardRecord & { revision: number };
        if (id && detail.data) result = await updateCard(id, expectedVersion ?? detail.data.version, input);
        else if (idempotencyKey) result = await createCard(input, idempotencyKey);
        else throw new Error('The create attempt could not be identified. Try again.');
        queryClient.setQueryData(['catalog', 'cards', 'record', result.item.id], result);
        await queryClient.invalidateQueries({ queryKey: ['catalog', 'cards', 'list'] });
        setInspectorOpen(true);
        setParams(current => {
          const next = new URLSearchParams(current);
          next.set('view', 'cards'); next.set('saved', '1');
          if (createAnother) {
            next.set('create', '1');
            for (const key of ['id', 'focus', 'edit', 'error']) next.delete(key);
          } else {
            next.set('id', result.item.id);
            for (const key of ['create', 'focus', 'edit', 'error']) next.delete(key);
          }
          return next;
        });
        return result;
      }}
      onCancel={() => setParams(current => withoutRecordParams(current))}
      onMove={async (cardId, version, destinationClassId, destinationRootSlot, idempotencyKey) => {
        const moved = await moveCardApi(cardId, version, destinationClassId, idempotencyKey);
        queryClient.setQueryData(['catalog', 'cards', 'record', cardId], moved);
        await queryClient.invalidateQueries({ queryKey: ['catalog', 'cards', 'list'], refetchType: 'none' });
        setInspectorOpen(true);
        setParams(current => {
          const next = new URLSearchParams(current);
          next.set('view', 'cards'); next.set('category', 'class'); next.set('family', destinationRootSlot); next.set('classId', destinationClassId); next.set('id', cardId);
          for (const key of ['group', 'origin', 'owner', 'tier', 'after', 'focus', 'create', 'edit', 'saved', 'error']) next.delete(key);
          return next;
        });
        return moved;
      }}
      onRefresh={async () => {
        await detail.refetch();
        await queryClient.invalidateQueries({ queryKey: ['catalog', 'cards', 'list'] });
      }}
    />
  </aside>;

  if (creating) return <section className={`${styles.page} ${styles.createPage}`}>
    <header className={styles.createPageHeading}>
      <Link className={styles.createBack} to={hrefWithParams(withoutRecordParams(params), { view: 'cards' })}><span aria-hidden="true">←</span> All cards</Link>
      <span className="eyebrow">LOK’NITE · CARD STUDIO</span>
      <h1>Create a card</h1>
      <p>Set its rules, build the art planes, then give it a finish.</p>
    </header>
    {inspectorPanel}
  </section>;

  return <section className={`${styles.page} ${styles.galleryPage}`}>
    <CardFilterBar values={filters} active={filtered} busy={list.isFetching} onChange={applyFilters} onClear={clearFilters} />
    <div className={styles.galleryToolbar}>
      <CollectionClassRail
        roots={lineages}
        catalogLoading={overview.isPending}
        catalogError={overview.isError ? overview.error : undefined}
        activeSlot={familySlot}
        selectedClassIds={selectedClassIds}
        selectedClassLabels={selectedClassLabels}
        selectedParty={selectedParty}
        selectedFamilySlots={selectedFamilySlots}
        progression={progression}
        loading={lineage.isPending}
        error={lineage.isError ? lineage.error : undefined}
        onRetry={() => void lineage.refetch()}
        onRetryCatalog={() => void overview.refetch()}
        onToggleClass={toggleGalleryClass}
        onSelectFamily={selectGalleryFamily}
        onClearClassScope={clearClassScope}
      />
      <div className={styles.galleryActions}>
        <span className={styles.resultsCount} role="status">{classListMode ? `${selectedClassIds.length || 1}/${PARTY_CLASS_LIMIT} party slots` : `${list.data?.items.length ?? '—'} cards`}</span>
        {!wideInspector && id && <button ref={inspectorToggleRef} className="button button-quiet" type="button" aria-expanded={showInspector} aria-controls="card-inspector" onClick={() => showInspector ? setInspectorOpen(false) : revealInspector()}>{showInspector ? 'Hide Inspector' : 'Inspect card'}</button>}
        <button className="button button-primary" type="button" onClick={openNewCard}>New card</button>
        <ViewMenu density={density} layout={layout} onDensityChange={setDensity} onLayoutChange={setLayout} />
      </div>
    </div>
    {(appliedFilters.length > 0 || (classDetailIds.length > 0 && classDetails.isPending)) && <div className={styles.appliedFilters} aria-live="polite">
      {appliedFilters.map(filter => <button className={styles.appliedFilterRemove} type="button" key={`${filter.key}-${filter.value ?? 'single'}`} aria-label={`Remove ${filter.label} filter`} onClick={() => removeFilter(filter.key, filter.value)}><span>{filter.label}</span><span aria-hidden="true">×</span></button>)}
      {classDetailIds.length > 0 && classDetails.isPending && <span className={styles.mutedCopy}>Loading class names…</span>}
    </div>}
    {groupCategory && <CollectionGroupRail category={groupCategory} categoryLabel={categoryOptions.find(([value]) => value === groupCategory)?.[1] ?? groupCategory} activeSlot={groupSlot} params={params} />}
    <div className={styles.workspace} data-inspector={showInspector ? 'open' : 'closed'}>
      <div className={styles.collectionColumn}>
        <CardCollection
          rows={list.data?.items}
          next={list.data?.next}
          params={params}
          density={density}
          layout={layout}
          loading={list.isPending}
          busy={list.isFetching}
          error={list.isError ? apiErrorMessage(list.error) : undefined}
          onRetry={() => void list.refetch()}
          classListMode={classListMode}
          classListLoading={classListLoading}
          classListError={classListError}
          onRetryClassList={classListRetry}
          record={detail.data}
          classOptions={classOptions}
          classColumns={galleryClassColumns}
          selectedClassByRoot={selectedClassByRoot}
          selectedClassLabelByRoot={selectedClassLabelByRoot}
          onInspect={revealInspector}
        />
      </div>
      {inspectorPanel}
    </div>
  </section>;
}

function CardDetail({ id, creating, record, pending, error, onRetry, lineages, classOptions, classCatalogState, onRetryClassCatalog, initialCategory, initialOwnerId, initialSlot, onSave, onMove, onCancel, onRefresh }: {
  id: string | null;
  creating: boolean;
  record?: CardRecord | undefined;
  pending: boolean;
  error?: string | undefined;
  onRetry: () => void;
  lineages: ClassLineageRoot[];
  classOptions: ClassRow[];
  classCatalogState: 'loading' | 'error' | 'empty' | 'ready';
  onRetryClassCatalog: () => void;
  initialCategory: CardFilters['category'];
  initialOwnerId: string | null;
  initialSlot: number | undefined;
  onSave: (input: CardWrite, idempotencyKey?: string | undefined, createAnother?: boolean, expectedVersion?: string) => Promise<unknown>;
  onMove: (id: string, version: string, destinationClassId: string, destinationRootSlot: string, idempotencyKey: string) => Promise<unknown>;
  onCancel: () => void;
  onRefresh: () => Promise<void>;
}) {
  const [params, setParams] = useSearchParams();
  const createAttempt = useIdempotencyKey();
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');
  const [confirmationPrompt, setConfirmationPrompt] = useState<'confirm' | 'unconfirm' | null>(null);
  const [confirming, setConfirming] = useState(false);
  const confirmationDialog = useRef<HTMLDialogElement>(null);
  const [deleting, setDeleting] = useState(false);
  const [deletePrompt, setDeletePrompt] = useState(false);
  const visualEditing = params.get('edit') === 'visual';
  const editing = params.get('edit') === '1' || visualEditing;
  const item = record?.item;
  const editable = item?.status !== 'CONFIRMADO';
  const canEditVisual = !editable && item?.visualProfile === 'full-art-v1' && item.type !== 'Class Mechanic';
  const deletable = item?.status === 'RASCUNHO' && item.source.kind !== 'skill' && item.type !== 'Class Mechanic';
  function openEditor(mode: '1' | 'visual') {
    setSaveError('');
    setParams(current => { const next = new URLSearchParams(current); next.set('edit', mode); next.delete('saved'); return next; });
  }

  useEffect(() => {
    const dialog = confirmationDialog.current;
    if (!dialog) return;
    if (confirmationPrompt && !dialog.open) dialog.showModal();
    if (!confirmationPrompt && dialog.open) dialog.close();
    return () => { if (dialog.open) dialog.close(); };
  }, [confirmationPrompt]);

  if (!id && !creating) return <section className={`${styles.detailPanel} ${styles.detailPlaceholder}`}><span className={styles.placeholderGlyph} aria-hidden="true">↖</span><h2>Choose a card</h2><p>Open a record to inspect its rules, artwork and confirmation status.</p></section>;
  if (id && pending) return <section className={styles.detailPanel} aria-busy="true"><p className="sr-only" role="status">Loading card</p><div className={styles.detailSkeleton} aria-hidden="true"><i /><b /><span /><span /><span /></div></section>;
  if (id && (error || !record)) return <section className={styles.detailPanel} role="alert"><h2>Card unavailable</h2><p>{error}</p><button className="button button-quiet" type="button" onClick={onRetry}>Retry card</button></section>;

  async function save(input: CardWrite, createAnother = false, expectedVersion?: string): Promise<boolean> {
    setSaving(true); setSaveError('');
    try {
      await onSave(input, id ? undefined : createAttempt.forPayload(input), createAnother, expectedVersion);
      createAttempt.clear();
      return true;
    }
    catch (failure) { setSaveError(apiErrorMessage(failure)); return false; }
    finally { setSaving(false); }
  }

  async function mutateConfirmation(action: 'confirm' | 'unconfirm') {
    if (!id || !record) return;
    setActionError(''); setConfirming(true);
    try {
      await setCardConfirmation(id, record.version, action);
      await onRefresh();
      setConfirmationPrompt(null);
    } catch (failure) { setActionError(apiErrorMessage(failure)); }
    finally { setConfirming(false); }
  }

  async function remove() {
    if (!id || !record) return;
    setDeleting(true); setActionError('');
    try {
      await deleteCard(id, record.version);
      setParams(current => withoutRecordParams(current));
      await onRefresh();
    } catch (failure) { setActionError(apiErrorMessage(failure)); }
    finally { setDeleting(false); setDeletePrompt(false); }
  }

  const saved = params.get('saved') === '1';
  return <article className={styles.detailPanel} aria-labelledby="card-detail-title">
    {!creating && <div className={styles.detailTopline}><Link className={styles.backLink} to={hrefWithParams(withoutRecordParams(params), { view: 'cards' })}><span aria-hidden="true">←</span><span>All cards</span></Link><span className={`${styles.statusBadge}${item?.status === 'CONFIRMADO' ? ` ${styles.confirmed}` : ''}`}>{item?.status === 'CONFIRMADO' ? 'Confirmed' : 'Draft'}</span></div>}
    {creating || editing ? <>
      {saveError && <p className={styles.formError} role="alert">{saveError}</p>}
      {creating && saved && <p className={styles.successNotice} role="status">Draft created. Your category and collection slot are ready for the next card.</p>}
      {editing && (visualEditing ? !canEditVisual : !editable) ? <div className={styles.collectionError} role="alert"><p>{visualEditing ? 'Visual editing requires a confirmed Full Art card.' : 'Reopen this confirmed card before editing gameplay fields.'}</p><button className="button button-quiet" type="button" onClick={() => setParams(current => { const next = new URLSearchParams(current); next.delete('edit'); return next; })}>Return to card details</button></div>
        : <CardEditor key={`${item?.id ?? 'new'}:${visualEditing ? 'visual' : 'card'}`} visualOnly={visualEditing} recordVersion={record?.version}
          item={editing ? item : undefined} lineages={lineages} classOptions={classOptions} classCatalogState={classCatalogState} onRetryClassCatalog={onRetryClassCatalog} initialCategory={initialCategory || 'class'} initialOwnerId={initialOwnerId}
          initialSlot={initialSlot} saving={saving} onSave={(input, next, version) => save(input, next === 'another', version)}
          onCancel={() => { if (creating) createAttempt.clear(); onCancel(); }} />}
    </> : item && record ? <>
      <div className={styles.cardHero}>
        <div className={styles.cardArtwork} data-art-mirrored={item.artFlipX || undefined}>
          {mediaUrl(item.scenePosterPath ?? item.artPath) ? <img src={mediaUrl(item.scenePosterPath ?? item.artPath)!} alt="" /> : <span aria-hidden="true">◇</span>}
        </div>
        <div className={styles.cardTitle}><span className="eyebrow">{item.category} <i aria-hidden="true">·</i> {item.type || (item.noteOwnerId ? 'Free Note' : 'Unassigned')}</span><h2 id="card-detail-title">{item.name || '?'}</h2><p>{item.element || 'Unassigned element'} <i aria-hidden="true">·</i> Cost {item.cost || 'Unassigned'}</p></div>
        <div className={styles.detailActions}>
          {item.visualProfile === 'full-art-v1' && (item.artPath || item.scenePosterPath) && <VisualPackageButton key={record.version}
            record={record} ownerSlot={[...lineages, ...classOptions].find(option => option.id === (item.ownerId ?? item.layoutClassId))?.slot} />}
          {editable && <button className="button button-primary" type="button" onClick={() => openEditor('1')}>Edit card</button>}
          {canEditVisual && <button className="button button-primary" type="button" onClick={() => openEditor('visual')}>Edit appearance</button>}
          {editable ? <button className="button button-quiet" type="button" aria-haspopup="dialog" onClick={() => { setActionError(''); setConfirmationPrompt('confirm'); }}>Confirm</button> : <button className="button button-quiet" type="button" aria-haspopup="dialog" onClick={() => { setActionError(''); setConfirmationPrompt('unconfirm'); }}>Reopen</button>}
        </div>
      </div>
      {saved && <p className={styles.successNotice} role="status">Card saved. The current version is up to date.</p>}
      {actionError && !confirmationPrompt && <p className={styles.formError} role="alert">{actionError}</p>}
      {!editable && <p className={styles.inlineWarning}>Reopen this card before editing gameplay fields.</p>}
      {item.source.kind === 'skill' && <p className={styles.inlineWarning}>This card is linked to a skill. Its name and tags follow the skill record.</p>}
      {confirmationPrompt && <dialog ref={confirmationDialog} className={styles.confirmDialog} aria-labelledby="card-confirmation-title"
        aria-describedby="card-confirmation-description"
        onClose={() => setConfirmationPrompt(null)}
        onClick={event => { if (event.target === event.currentTarget && !confirming) setConfirmationPrompt(null); }}>
        <div className={styles.confirmDialogBody}>
          <span className="eyebrow">CARD · {confirmationPrompt === 'confirm' ? 'APPROVAL SNAPSHOT' : 'RETURN TO DRAFT'}</span>
          <h2 id="card-confirmation-title">{confirmationPrompt === 'confirm' ? 'Confirm this version?' : 'Reopen this card?'}</h2>
          <p id="card-confirmation-description">{confirmationPrompt === 'confirm'
            ? 'The server will approve the current gameplay fields and record this version. Confirmed cards stay protected until reopened.'
            : 'This clears the approval snapshot and returns the card to Draft so it can be edited again.'}</p>
          <section className={styles.confirmSnapshot} aria-label="Card version under review">
            <strong>{item.name || 'Untitled card'}</strong><span>{item.type || 'Free Note'} · {item.element || 'Unassigned element'} · Cost {item.cost || 'Unassigned'}</span>
            <p>{item.ruleText || 'No rule text yet.'}</p><small>Version {record.version.slice(0, 12)}</small>
          </section>
          {confirmationPrompt === 'confirm' && !item.ruleText.trim() && <p className={styles.inlineWarning}>Add rule text before confirming. The server will enforce this requirement.</p>}
          {actionError && <p className={styles.formError} role="alert">{actionError}</p>}
          <div className={styles.confirmActions}>
            <button className="button button-quiet" type="button" autoFocus disabled={confirming} onClick={() => setConfirmationPrompt(null)}>Cancel</button>
            <button className="button button-primary" type="button" disabled={confirming || confirmationPrompt === 'confirm' && !item.ruleText.trim()} onClick={() => void mutateConfirmation(confirmationPrompt)}>{confirming ? 'Saving…' : confirmationPrompt === 'confirm' ? 'Confirm version' : 'Reopen as draft'}</button>
          </div>
        </div>
      </dialog>}
      <DetailCopy label="RULE TEXT" text={item.ruleText} fallback="No rule text yet." />
      <DetailCopy label="FLAVOUR TEXT" text={item.flavourText} fallback="No flavour text yet." />
      {(item.visualProfile === 'full-art-v1' || item.status === 'CONFIRMADO') && item.type !== 'Class Mechanic' &&
        <VisualPublicationHistory key={item.id} record={record} onRefresh={onRefresh} onEditVisual={() => openEditor(canEditVisual ? 'visual' : '1')} />}
      <div className={styles.tags} aria-label="Card tags">{item.tags.length ? item.tags.map(tag => <span className={styles.tag} key={tag}>{tag}</span>) : <span className={styles.mutedCopy}>No tags assigned</span>}</div>
      <CardMoveControl item={item} version={record.version} roots={lineages} onMove={(destination, rootSlot, idempotencyKey) => onMove(id!, record.version, destination, rootSlot, idempotencyKey)} />
      <section className={styles.cardMeta}><span>Category</span><strong>{item.category}</strong><span>Slot</span><strong>{item.slot}</strong><span>Workflow</span><strong>{item.workflowStatus || 'Draft'}</strong><span>Version</span><strong>{record.version.slice(0, 12)}</strong></section>
      {deletable && <div className={styles.deleteArea}>{deletePrompt ? <div className={styles.discardNotice} role="alert"><p>Delete “{item.name || '?'}”? This cannot be undone.</p><button className="button button-quiet" type="button" onClick={() => setDeletePrompt(false)}>Keep card</button><button className="button button-danger" type="button" disabled={deleting} onClick={() => void remove()}>{deleting ? 'Deleting…' : 'Delete card'}</button></div> : <button className="button button-quiet" type="button" onClick={() => setDeletePrompt(true)}>Delete draft card</button>}</div>}
    </> : null}
  </article>;
}

function VisualPackageButton({ record, ownerSlot }: { record: CardRecord; ownerSlot: string | undefined }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  async function download() {
    setPending(true);
    setError('');
    setReady(false);
    try {
      const { downloadVisualPackage } = await import('./export-card-visual');
      const slot = ownerSlot?.split('/')[0] ?? (record.item.category === 'class' ? 'C1_' + record.item.slot : '');
      await downloadVisualPackage(record, cardFrameId(slot));
      setReady(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The Unity package could not be exported.');
    } finally {
      setPending(false);
    }
  }

  return <div>
    <button className="button button-quiet" type="button" onClick={() => void download()} disabled={pending}>
      {pending ? 'Preparing Unity package…' : 'Export Unity package'}
    </button>
    {error && <p className={styles.formError} role="alert">{error}</p>}
    {ready && <p className={styles.inlineHint} role="status">Package ready. Extract the ZIP before importing in Unity.</p>}
  </div>;
}

function DetailCopy({ label, text, fallback }: { label: string; text: string; fallback: string }) {
  return <section className={styles.detailCopy}><span className={styles.fieldCaption}>{label}</span><p>{text || fallback}</p></section>;
}
