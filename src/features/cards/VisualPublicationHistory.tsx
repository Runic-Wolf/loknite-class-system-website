import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiErrorMessage } from '../../ui/feedback';
import { getPublishedVisual, getVisualHistory, publishCardVisual } from './api';
import type { CardRecord } from './types';
import styles from './cards.module.css';

export function VisualPublicationHistory({ record, onRefresh }: { record: CardRecord; onRefresh: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [before, setBefore] = useState<number | null>(null);
  const [restoreRevision, setRestoreRevision] = useState<number | undefined>();
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const client = useQueryClient();
  const id = record.item.id;
  const queryKey = ['catalog', 'cards', 'visual-history', id] as const;
  const history = useQuery({
    queryKey: [...queryKey, before, record.version],
    queryFn: ({ signal }) => getVisualHistory(id, before, signal),
    enabled: open,
  });
  const data = history.data;
  const confirmed = record.item.status === 'CONFIRMADO';
  const publishable = confirmed && record.item.visualProfile === 'full-art-v1' && Boolean(record.item.artPath || record.item.scenePosterPath);

  async function publish(revision?: number) {
    if (!data) return;
    setFeedback('');
    setError('');
    setPending(true);
    try {
      const result = await publishCardVisual(record, data.activeRevision, revision);
      setRestoreRevision(undefined);
      setBefore(null);
      await client.invalidateQueries({ queryKey });
      setFeedback(result.unchanged ? `Revision ${result.revision} is already active.` : `Revision ${result.revision} is active.`);
    } catch (cause) {
      setError(apiErrorMessage(cause));
      await Promise.all([client.invalidateQueries({ queryKey }), onRefresh()]);
    } finally {
      setPending(false);
    }
  }

  async function downloadActive() {
    setFeedback('');
    setError('');
    setPending(true);
    try {
      const { record: published, frameId, revision } = await getPublishedVisual(id);
      const { downloadVisualPackage } = await import('./export-card-visual');
      await downloadVisualPackage(published, frameId, revision);
      setFeedback(`Unity package for revision ${revision} is ready.`);
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setPending(false);
    }
  }

  return <details className={styles.visualHistory} open={open} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Visual publications</summary>
    {open && <>
      <p>Publish the saved appearance or restore an earlier one. The artwork draft and rules stay as they are.</p>
      {history.isPending && <p role="status">Loading visual history…</p>}
      {history.isError && <p className={styles.formError} role="alert">{apiErrorMessage(history.error)}</p>}
      {data && <>
        <p>{data.activeRevision === null ? 'No visual published yet.' : `Active revision ${data.activeRevision}.`}</p>
        {!confirmed && <p>Confirm the card to publish its visual.</p>}
        {data.activeRevision !== null && !data.activeMatchesGameplay && confirmed && <p>Publish a visual for the current confirmation to export it for the game.</p>}
        <div className={styles.detailActions}>
          {publishable && <button type="button" className="button button-primary" disabled={pending || history.isFetching} onClick={() => void publish()}>Publish saved visual</button>}
          {data.activeMatchesGameplay && <button type="button" className="button button-quiet" disabled={pending} onClick={() => void downloadActive()}>Export published visual</button>}
        </div>
        {data.items.length > 0 && <ul>
          {data.items.map(item => <li key={item.revision}>
            <span><strong>Revision {item.revision}{item.revision === data.activeRevision ? ' · Active' : ''}</strong>
              <small>{new Date(item.createdAt).toLocaleString()}{item.restoredFrom ? ` · Restored from ${item.restoredFrom}` : ''}</small></span>
            {confirmed && item.revision !== data.activeRevision && <button type="button" className="button button-quiet"
              disabled={pending} aria-label={`Restore visual revision ${item.revision}`} onClick={() => setRestoreRevision(item.revision)}>Restore</button>}
          </li>)}
        </ul>}
        {restoreRevision !== undefined && <div className={styles.discardNotice}>
          <p>Publish a copy of revision {restoreRevision} as the active visual?</p>
          <button type="button" className="button button-quiet" disabled={pending} onClick={() => setRestoreRevision(undefined)}>Cancel restore</button>
          <button type="button" className="button button-primary" disabled={pending || history.isFetching} onClick={() => void publish(restoreRevision)}>Restore and publish</button>
        </div>}
        <div className={styles.detailActions}>
          {before !== null && <button type="button" className="button button-quiet" disabled={pending} onClick={() => setBefore(null)}>Latest revisions</button>}
          {data.next !== null && <button type="button" className="button button-quiet" disabled={pending} onClick={() => setBefore(data.next)}>Earlier revisions</button>}
        </div>
      </>}
      {feedback && <p className={styles.inlineHint} role="status">{feedback}</p>}
      {error && <p className={styles.formError} role="alert">{error}</p>}
    </>}
  </details>;
}
