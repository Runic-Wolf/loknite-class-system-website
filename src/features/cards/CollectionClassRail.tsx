import { useEffect, useRef, useState } from 'react';
import { apiErrorMessage } from '../../ui/feedback';
import { ClassFamilyIconRail } from '../classes/ClassFamilyIconRail';
import { classNodeLabel } from '../classes/progression';
import type { ClassProgression } from '../classes/progression';
import type { ClassLineageRoot } from '../classes/types';
import { PARTY_CLASS_LIMIT } from '../../../shared/party-class-limit.js';
import { CardRarityCrystal, type CardRarityTier } from './CardRarityCrystal';
import cardStyles from './cards.module.css';
import galleryStyles from './CardGalleryToolbar.module.css';
import styles from './CollectionClassRail.module.css';

type SelectedPartyClass = {
  id: string;
  name: string;
  tier: string;
  familyName: string;
  familyIcon: string | null;
};

export function CollectionClassRail({ roots, catalogLoading, catalogError, activeSlot, selectedClassIds, selectedParty, selectedFamilySlots, progression, loading, error, onRetry, onRetryCatalog, onToggleClass, onSelectFamily, onClearClassScope }: {
  roots: ClassLineageRoot[];
  catalogLoading: boolean;
  catalogError?: unknown;
  activeSlot: string | null;
  selectedClassIds: string[];
  selectedParty: SelectedPartyClass[];
  selectedFamilySlots: string[];
  progression: ClassProgression | null;
  loading: boolean;
  error?: unknown;
  onRetry: () => void;
  onRetryCatalog: () => void;
  onToggleClass: (classId: string) => void;
  onSelectFamily: (root: ClassLineageRoot) => void;
  onClearClassScope: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pendingOpenSlot, setPendingOpenSlot] = useState<string | null>(null);
  const [familyPickerOpen, setFamilyPickerOpen] = useState(false);
  const [scopeDialogOpen, setScopeDialogOpen] = useState(false);
  const activeRoot = roots.find(root => root.slot === activeSlot);
  const partyFull = selectedFamilySlots.length >= PARTY_CLASS_LIMIT;
  const isPartyComparison = selectedParty.length > 1;
  const selectedClass = selectedParty.length === 1 ? selectedParty[0] : null;
  const filterFamilyIcon = selectedClass ? selectedClass.familyIcon : activeRoot?.icon ?? null;
  const filterTitle = isPartyComparison
    ? `${selectedParty.length} classes`
    : selectedClass?.name ?? activeRoot?.name ?? 'Choose classes';
  const filterTier = isPartyComparison
    ? `${selectedParty.length}/${PARTY_CLASS_LIMIT}`
    : selectedClass?.tier ?? activeRoot?.tier ?? '—';
  const filterDescription = isPartyComparison
    ? `${selectedParty.length} classes selected`
    : selectedClass ? `${selectedClass.tier} ${selectedClass.name}` : activeRoot?.name ?? 'no classes selected';

  function openClassScope() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setScopeDialogOpen(true);
  }

  useEffect(() => {
    if (!pendingOpenSlot || pendingOpenSlot !== activeSlot || loading) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    setPendingOpenSlot(null);
  }, [pendingOpenSlot, activeSlot, loading, progression, error]);

  function toggleClassInPicker(classId: string) {
    onToggleClass(classId);
    setFamilyPickerOpen(false);
  }

  if (roots.length === 0 && !activeRoot) return <section className={`${galleryStyles.collectionClassRail} ${styles.classFamilyState}`} aria-label="Class family filters">
    {catalogLoading ? <div className={styles.classFamilyLoading} aria-busy="true" aria-label="Loading class families">{Array.from({ length: 8 }, (_, index) => <i key={index} />)}</div>
      : catalogError ? <div className={styles.classFamilyMessage} role="alert"><span>Class families unavailable</span><button type="button" onClick={onRetryCatalog}>Retry</button></div>
        : <div className={styles.classFamilyMessage}><span>Import a class catalog to browse class families</span></div>}
  </section>;

  return <section className={galleryStyles.collectionClassRail} aria-label="Class filters">
    {activeRoot && <>
      <div className={`${styles.classFilterDock} ${isPartyComparison ? styles.classFilterDockParty : ''}`}>
        <button className={styles.classFilterTrigger} type="button" aria-haspopup="dialog"
          aria-label={`${isPartyComparison ? 'Change party comparison' : 'Change class filter'}, ${filterDescription}`}
          aria-expanded={scopeDialogOpen} aria-controls="gallery-class-scope-dialog"
          onClick={openClassScope}>
          <span className={`${styles.classFilterIcon} ${isPartyComparison ? styles.classFilterIconParty : ''}`} aria-hidden="true">
            {isPartyComparison
              ? selectedParty.slice(0, PARTY_CLASS_LIMIT).map(item => <span className={styles.classFilterPartyIcon} key={item.id}>
                  {item.familyIcon ? <img src={item.familyIcon} alt="" width="12" height="12" /> : <span>◇</span>}
                </span>)
              : filterFamilyIcon ? <img src={filterFamilyIcon} alt="" width="32" height="32" /> : <span>◇</span>}
          </span>
          <span className={styles.classFilterCopy}>
            <small>{isPartyComparison ? 'PARTY FILTER' : selectedClass ? 'CLASS FILTER' : 'CLASS FAMILY'}</small>
            <strong>{filterTitle}</strong>
          </span>
          <span className={styles.classFilterTier}>{filterTier} <i aria-hidden="true">{scopeDialogOpen ? '⌃' : '⌄'}</i></span>
        </button>
        <button className={styles.classFilterClear} type="button" aria-label="Clear class filters" title="Clear class filters" onClick={onClearClassScope}>×</button>
      </div>

      <dialog id="gallery-class-scope-dialog" ref={dialogRef} className={styles.classScopeDialog} aria-labelledby="class-scope-title" aria-describedby="class-scope-description" onClose={() => { setScopeDialogOpen(false); setFamilyPickerOpen(false); }}>
        <div className={styles.classScopeDialogBody}>
          <header className={styles.classScopeDialogHeader}>
            <div className={styles.classScopeIdentity}>
              <span className={styles.classScopeCrest} aria-hidden="true">
                {activeRoot.icon ? <img src={activeRoot.icon} alt="" width="40" height="40" /> : <span>◇</span>}
              </span>
              <span className={styles.classScopeTitle}>
                <span className="eyebrow">CLASS FAMILY · {activeRoot.name}</span>
                <h1 id="class-scope-title">Choose classes</h1>
              </span>
            </div>
            <button className={styles.classScopeClose} type="button" aria-label="Close class picker" onClick={() => dialogRef.current?.close()}>×</button>
          </header>
          <p id="class-scope-description" className={styles.classScopeDescription}>Choose up to four classes, each from a different C1 family. Any tier can fill a slot.</p>
          <section className={styles.classScopeParty} aria-labelledby="class-scope-party-title">
            <header className={styles.classScopePartyHeading}>
              <h2 id="class-scope-party-title">Party comparison</h2>
              <span>{selectedParty.length}/{PARTY_CLASS_LIMIT}</span>
            </header>
            <ul className={styles.classScopePartySlots}>
              {Array.from({ length: PARTY_CLASS_LIMIT }, (_, index) => {
                const selected = selectedParty[index];
                return <li className={styles.classScopePartySlot} key={selected?.id ?? `empty-${index}`}>
                  {selected ? <button className={styles.partySlotSelected} type="button" aria-label={`Remove ${selected.tier} ${selected.name} from ${selected.familyName} in party comparison`} title="Remove this class from the comparison" onClick={() => onToggleClass(selected.id)}>
                    <span className={styles.partySlotIcon} aria-hidden="true">{selected.familyIcon ? <img src={selected.familyIcon} alt="" width="26" height="26" /> : '◇'}</span>
                    <span className={styles.partySlotCopy}><small>{selected.familyName} · {selected.tier}</small><strong>{selected.name}</strong></span>
                    <span className={styles.partySlotRemove} aria-hidden="true">×</span>
                  </button> : <button className={styles.partySlotEmpty} type="button" aria-label={`Choose a different class family for open party slot ${index + 1}`} aria-expanded={familyPickerOpen} aria-controls={familyPickerOpen ? 'class-scope-family-picker' : undefined} onClick={() => setFamilyPickerOpen(open => !open)}><small>OPEN SLOT</small><span>Choose another family</span></button>}
                </li>;
              })}
            </ul>
          </section>
          <div className={styles.classScopeChoices}>
            {familyPickerOpen && <section className={styles.classScopeFamilyPicker} id="class-scope-family-picker" aria-label="Choose a C1 family">
              <header className={styles.classScopeFamilyPickerHeading}><h2>Choose a C1 family</h2><span>Each party slot needs a different family.</span></header>
              <ClassFamilyIconRail
                items={roots}
                activeSlot={activeSlot}
                selectedSlots={selectedFamilySlots}
                sectionLabel="Choose a C1 family"
                navLabel="Class family choices"
                heading={`${roots.length} families`}
                instruction="Choose a family"
                linkLabel={root => `Open ${root.name || 'unnamed class'} progression`}
                appearance="toolbar-static"
                onSelectRoot={onSelectFamily}
              />
            </section>}
            {loading && <ClassScopeSkeleton />}
            {!!error && <div className={cardStyles.collectionError} role="alert"><p>Class paths could not be loaded. {apiErrorMessage(error)}</p><button className="button button-quiet" type="button" onClick={onRetry}>Retry class paths</button></div>}
            {progression && <div className={styles.scopeTree}>
              <div className={styles.scopeRootChoice}>
                <ScopeOption item={progression.root} tierLabel="C1 · BRONZE" current={selectedClassIds.includes(progression.root.id)} selectionLimitReached={partyFull && !selectedFamilySlots.includes(progression.root.slot)} onToggle={toggleClassInPicker} />
              </div>
              <div className={styles.scopeBranches}>
                {progression.branches.map((branch, branchIndex) => <section className={styles.scopeBranch} key={branch.item.id} aria-label={`C2 branch ${branchIndex + 1}: ${classNodeLabel(branch.item)}`}>
                  <div className={styles.scopeC2Choice}>
                    <ScopeOption item={branch.item} tierLabel="C2 · SILVER" current={selectedClassIds.includes(branch.item.id)} selectionLimitReached={partyFull && !selectedFamilySlots.includes(branch.item.slot.split('/')[0] ?? '')} onToggle={toggleClassInPicker} />
                  </div>
                  <div className={styles.scopeC3Grid}>
                    {branch.classes.map(path => <ScopeOption key={path.item.id} item={path.item} tierLabel="C3 · GOLD" current={selectedClassIds.includes(path.item.id)} selectionLimitReached={partyFull && !selectedFamilySlots.includes(path.item.slot.split('/')[0] ?? '')} onToggle={toggleClassInPicker} />)}
                  </div>
                </section>)}
              </div>
            </div>}
            {!loading && !error && !progression && <p className={styles.scopeHint}>No progression is available for {activeRoot.name} yet.</p>}
          </div>
          <footer className={styles.classScopeDialogFooter}><span>{selectedClassIds.length}/{PARTY_CLASS_LIMIT} PARTY SLOTS</span><small>{partyFull ? 'Party full. Remove a slot above to add a different family.' : 'One class per C1 family · any tier.'}</small><button className="button button-primary" type="button" onClick={() => dialogRef.current?.close()}>Done</button></footer>
        </div>
      </dialog>
    </>}

    {roots.length > 0 && <ClassFamilyIconRail
      items={roots}
      activeSlot={activeSlot}
      selectedSlots={selectedFamilySlots}
      sectionLabel="Class family filters"
      navLabel="Choose a class family"
      heading={`${roots.length} families`}
      instruction="Choose a family to filter cards"
      linkLabel={root => `Show ${root.name || 'unnamed class'} cards`}
      appearance="gallery-static"
      onSelectRoot={root => {
        setPendingOpenSlot(root.slot);
        onSelectFamily(root);
      }}
    />}
  </section>;
}

function ScopeOption({ item, tierLabel, current, selectionLimitReached, onToggle }: {
  item: ClassProgression['root'];
  tierLabel: string;
  current: boolean;
  selectionLimitReached: boolean;
  onToggle: (id: string) => void;
}) {
  const label = classNodeLabel(item);
  const tier = item.tier as CardRarityTier;
  return <div className={styles.scopeOptionRow} data-tier={tierLabel.slice(0, 2).toLowerCase()} data-current={String(current)}>
    <button className={styles.scopeOption} type="button" aria-pressed={current} disabled={selectionLimitReached && !current} title={selectionLimitReached && !current ? `Party full (${PARTY_CLASS_LIMIT} classes). Remove a selected slot above to add this class.` : undefined} onClick={() => onToggle(item.id)}>
      <span className={styles.scopeOptionCopy}>
        <span className={styles.scopeOptionMeta}>
          <span className={styles.scopeOptionCrystal} aria-hidden="true"><CardRarityCrystal tier={tier} size="compact" /></span>
          <span className={styles.scopeTier}>{tierLabel}</span>
        </span>
        <strong>{label}</strong>
      </span>
      <span className={styles.scopeOptionAction} aria-hidden="true">{current ? '✓' : '+'}</span>
    </button>
  </div>;
}

function ClassScopeSkeleton() {
  return <div className={styles.scopeSkeleton} aria-busy="true"><p className="sr-only" role="status">Loading class progression</p><i /><div><i /><i /><i /></div></div>;
}
