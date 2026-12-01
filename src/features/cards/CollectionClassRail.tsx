import { useRef } from 'react';
import { hrefWithParams } from '../../app/urls';
import { apiErrorMessage } from '../../ui/feedback';
import { ClassFamilyIconRail } from '../classes/ClassFamilyIconRail';
import { classNodeLabel } from '../classes/progression';
import type { ClassProgression } from '../classes/progression';
import type { ClassLineageRoot } from '../classes/types';
import styles from './cards.module.css';

export function CollectionClassRail({ roots, activeSlot, exactClassId, progression, loading, error, params, comparisonIds, onRetry, onSelectClass, onClearClassScope, onToggleComparison }: {
  roots: ClassLineageRoot[];
  activeSlot: string | null;
  exactClassId: string | null;
  progression: ClassProgression | null;
  loading: boolean;
  error?: unknown;
  params: URLSearchParams;
  comparisonIds: string[];
  onRetry: () => void;
  onSelectClass: (classId: string) => void;
  onClearClassScope: () => void;
  onToggleComparison: (classId: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const activeRoot = roots.find(root => root.slot === activeSlot);
  const scopeClasses = progression
    ? [progression.root, ...progression.branches.flatMap(branch => [branch.item, ...branch.classes.map(path => path.item)])]
    : [];
  const selectedClass = scopeClasses.find(item => item.id === exactClassId);

  if (roots.length === 0 && !activeRoot) return null;

  function selectClass(classId: string) {
    dialogRef.current?.close();
    onSelectClass(classId);
  }

  return <section className={styles.collectionClassRail} aria-label="Class filters">
    {roots.length > 0 && <ClassFamilyIconRail
      items={roots}
      activeSlot={activeSlot}
      sectionLabel="Class family filters"
      navLabel="Choose a class family"
      heading={`${roots.length} families`}
      instruction="Choose a family to filter cards"
      linkLabel={root => `Show ${root.name || 'unnamed class'} cards`}
      appearance="embedded"
      hrefForRoot={root => hrefWithParams(params, {
        view: 'cards', category: 'class', family: root.slot, classId: root.id,
        origin: null, compareClass: null, tier: null, group: null,
        after: null, id: null, focus: null, create: null, edit: null, saved: null, error: null,
      })}
    />}

    {activeRoot && <>
      <div className={styles.classFilterDock}>
        <button className={styles.classFilterTrigger} type="button" aria-haspopup="dialog"
          aria-label={`Change class filter, currently ${selectedClass ? classNodeLabel(selectedClass) : activeRoot.name}`}
          onClick={() => dialogRef.current?.showModal()}>
          <span className={styles.classFilterIcon} aria-hidden="true">
            {activeRoot.icon ? <img src={activeRoot.icon} alt="" width="32" height="32" /> : <span>◇</span>}
          </span>
          <span className={styles.classFilterCopy}>
            <small>CLASS FILTER</small>
            <strong>{selectedClass ? classNodeLabel(selectedClass) : activeRoot.name}</strong>
          </span>
          <span className={styles.classFilterTier}>{selectedClass?.tier ?? 'C1'} <i aria-hidden="true">⌃</i></span>
        </button>
        <button className={styles.classFilterClear} type="button" aria-label="Clear class filter" title="Clear class filter" onClick={onClearClassScope}>×</button>
      </div>

      <dialog ref={dialogRef} className={styles.classScopeDialog} aria-labelledby="class-scope-title" aria-describedby="class-scope-description">
        <div className={styles.classScopeDialogBody}>
          <header className={styles.classScopeDialogHeader}>
            <div><span className="eyebrow">{activeRoot.name} · CLASS FAMILY</span><h1 id="class-scope-title">Choose a class</h1></div>
            <button className={styles.classScopeClose} type="button" aria-label="Close class picker" onClick={() => dialogRef.current?.close()}>×</button>
          </header>
          <p id="class-scope-description" className={styles.classScopeDescription}>Pick one class from its progression. The gallery updates as soon as you choose.</p>
          {loading && <ClassScopeSkeleton />}
          {!!error && <div className={styles.collectionError} role="alert"><p>Class paths could not be loaded. {apiErrorMessage(error)}</p><button className="button button-quiet" type="button" onClick={onRetry}>Retry class paths</button></div>}
          {progression && <div className={styles.scopeTree}>
            <div className={styles.scopeRootChoice}>
              <ScopeOption item={progression.root} tierLabel="C1 · BRONZE" current={exactClassId === progression.root.id} onSelect={selectClass} comparisonIds={comparisonIds} onToggleComparison={onToggleComparison} />
            </div>
            <div className={styles.scopeBranches}>
              {progression.branches.map((branch, branchIndex) => <section className={styles.scopeBranch} key={branch.item.id} aria-label={`C2 branch ${branchIndex + 1}: ${classNodeLabel(branch.item)}`}>
                <div className={styles.scopeC2Choice}>
                  <ScopeOption item={branch.item} tierLabel="C2 · SILVER" current={exactClassId === branch.item.id} onSelect={selectClass} comparisonIds={comparisonIds} onToggleComparison={onToggleComparison} />
                </div>
                <div className={styles.scopeC3Grid}>
                  {branch.classes.map(path => <ScopeOption key={path.item.id} item={path.item} tierLabel="C3 · GOLD" current={exactClassId === path.item.id} onSelect={selectClass} comparisonIds={comparisonIds} onToggleComparison={onToggleComparison} />)}
                </div>
              </section>)}
            </div>
          </div>}
          {!loading && !error && !progression && <p className={styles.scopeHint}>No progression is available for {activeRoot.name} yet.</p>}
          <footer className={styles.classScopeDialogFooter}><span>1 C1 <i>·</i> 2 C2 <i>·</i> 6 C3</span><small>Use + to add a class to party comparison.</small></footer>
        </div>
      </dialog>
    </>}
  </section>;
}

function ScopeOption({ item, tierLabel, current, onSelect, comparisonIds, onToggleComparison }: {
  item: ClassProgression['root'];
  tierLabel: string;
  current: boolean;
  onSelect: (id: string) => void;
  comparisonIds: string[];
  onToggleComparison: (id: string) => void;
}) {
  const label = classNodeLabel(item);
  return <div className={styles.scopeOptionRow} data-current={String(current)}>
    <button className={styles.scopeOption} type="button" aria-pressed={current} onClick={() => onSelect(item.id)}>
      <span className={styles.scopeTier}>{tierLabel}</span><strong>{label}</strong>
    </button>
    <CompareClassToggle item={item} selected={comparisonIds.includes(item.id)} onToggle={onToggleComparison} />
  </div>;
}

function CompareClassToggle({ item, selected, onToggle }: { item: ClassProgression['root']; selected: boolean; onToggle: (id: string) => void }) {
  const label = `${item.tier} ${classNodeLabel(item)}`;
  return <button className={styles.scopeCompareToggle} data-selected={String(selected)} type="button" aria-pressed={selected}
    aria-label={`${selected ? 'Remove' : 'Add'} ${label} ${selected ? 'from' : 'to'} class comparison`} title={`${selected ? 'Remove' : 'Add'} ${label} ${selected ? 'from' : 'to'} comparison`}
    onClick={() => onToggle(item.id)}><span aria-hidden="true">{selected ? '✓' : '+'}</span></button>;
}

function ClassScopeSkeleton() {
  return <div className={styles.scopeSkeleton} aria-busy="true"><p className="sr-only" role="status">Loading class progression</p><i /><div><i /><i /><i /></div></div>;
}
