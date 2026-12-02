import styles from './CardEditorLoadingState.module.css';

export function CardEditorLoadingState({ visualOnly }: { visualOnly: boolean }) {
  const label = visualOnly ? 'appearance editor' : 'card studio';

  return <section className={styles.state} aria-busy="true" aria-label={`Preparing ${label}`}>
    <p className="sr-only" role="status">Preparing the {label}…</p>
    <header className={styles.heading}>
      <span className={styles.glyph} aria-hidden="true">✦</span>
      <div>
        <span className="eyebrow">LOK’NITE · CARD STUDIO</span>
        <h2>{visualOnly ? 'Preparing the appearance bench' : 'Preparing your card workspace'}</h2>
        <p>{visualOnly ? 'Loading the finish tools and saved artwork.' : 'Loading the card builder and its visual tools.'}</p>
      </div>
      <span className={styles.spinner} aria-hidden="true" />
    </header>
    <div className={styles.steps} aria-hidden="true">
      {(visualOnly ? ['Artwork', 'Finish', 'Review'] : ['Brief', 'Card', 'Artwork', 'Finish', 'Review']).map((step, index) => <span className={styles.step} key={step}>
        <i>{String(index + 1).padStart(2, '0')}</i><b>{step}</b>
      </span>)}
    </div>
    <div className={styles.preview} aria-hidden="true"><i /><div><b /><span /><span /><span /></div></div>
  </section>;
}
