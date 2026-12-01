import { useEffect, useRef } from 'react';
import type { CardItem, CardRow } from './types';
import { CardFace } from './CardFace';
import styles from './CardFocusDialog.module.css';
import sharedStyles from './cards.module.css';

export function CardFocusDialog({ row, item, loading, onClose, onInspect }: {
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
        goldMaskPath: item.goldMaskPath ?? null,
        prismMaskPath: item.prismMaskPath ?? null,
        sceneSettings: item.sceneSettings ?? null,
        scenePosterPath: item.scenePosterPath ?? null,
        sceneBackPath: item.sceneBackPath ?? null,
        sceneMidPath: item.sceneMidPath ?? null,
        sceneFrontPath: item.sceneFrontPath ?? null,
        sceneSmokePath: item.sceneSmokePath ?? null,
      }
    : row;

  return <dialog
    ref={dialog}
    className={styles.dialog}
    aria-labelledby="focused-card-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}
  >
    <div className={styles.body}>
      <header className={styles.heading}>
        <div><span className="eyebrow">CARD FOCUS · COLLECTION POSITION PRESERVED</span><h2 id="focused-card-title">{visualRow?.name || item?.name || (loading ? 'Loading card' : 'Card preview')}</h2></div>
        <button ref={closeButton} className="button button-quiet" type="button" onClick={onClose} aria-label="Close card focus">Close</button>
      </header>
      {visualRow ? <div className={styles.content}>
        <div className={styles.card}><CardFace row={visualRow} fullRule={item?.ruleText} fullFlavour={item?.flavourText} fitText animatedMana /></div>
        <div className={styles.copy}>
          <span className="eyebrow">{visualRow.category} · {visualRow.type || 'Free Note'}</span>
          <p className={styles.rule}>{item?.ruleText || visualRow.ruleTextPreview || 'No rules written yet.'}</p>
          {item?.flavourText && <div><span className={sharedStyles.fieldCaption}>FLAVOUR TEXT</span><p>{item.flavourText}</p></div>}
          <p className={styles.meta}>{visualRow.element || item?.element || 'Neutral'} · Cost {visualRow.cost || item?.cost || '0'} · {visualRow.status === 'CONFIRMADO' ? 'Confirmed' : 'Draft'}</p>
          <button className="button button-primary" type="button" onClick={onInspect}>Inspect and edit fields</button>
        </div>
      </div> : loading ? <div className={styles.skeleton} aria-busy="true"><p className="sr-only" role="status">Loading focused card</p><span /><div><i /><i /><i /></div></div> : <p>Card preview unavailable. Close focus to continue in the collection.</p>}
    </div>
  </dialog>;
}
