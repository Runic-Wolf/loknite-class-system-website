import styles from './art-brief-production-map.module.css';

type Layer = { id: string; label: string };

/** Makes the author-to-Studio handoff explicit without conflating runtime UI with painted art. */
export function ArtBriefProductionMap({ layers, fileCount }: { layers: Layer[]; fileCount: number }) {
  const authorPrompts = ['Scene', 'Focus', 'Palette', ...(layers.some(layer => layer.id === 'front') ? ['Breakout'] : [])];
  return <section className={styles.productionMap} aria-label="Art production handoff">
    <header className={styles.mapHeader}>
      <span>THE HANDOFF</span>
      <small>Art direction → playable card</small>
    </header>
    <div className={styles.mapFlow}>
      <div className={styles.mapStage} data-stage="author">
        <span className={styles.stageIndex}>01 <i>AUTHOR</i></span>
        <strong>You direct the image</strong>
        <div className={styles.stageTokens}>
          {authorPrompts.map(prompt => <span key={prompt}>{prompt}</span>)}
        </div>
      </div>
      <span className={styles.flowArrow} aria-hidden="true">
        <svg viewBox="0 0 32 16" fill="none"><path d="M1 8h27m-6-6 6 6-6 6" /></svg>
      </span>
      <div className={styles.mapStage} data-stage="studio">
        <span className={styles.stageIndex}>02 <i>STUDIO</i></span>
        <strong>We prepare the image kit</strong>
        <div className={styles.layerTokens} aria-label={`${layers.length} image planes`}>
          {layers.map((layer, index) => <span key={layer.id}><i>{String(index + 1).padStart(2, '0')}</i>{layer.label}</span>)}
        </div>
        <small>{layers.length === 1
          ? 'One finished canvas · the card finish stays in the Studio'
          : `${fileCount} files · shared crop and scale · transparent cutouts`}</small>
      </div>
    </div>
    <p className={styles.mapFootnote}>Frame, rules UI and in-game effects stay separate from the painted image planes.</p>
  </section>;
}
