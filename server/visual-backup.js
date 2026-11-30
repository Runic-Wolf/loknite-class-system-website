import catalog from './catalog.generated.json';
import { normalizeCardVisualRecipe } from '../shared/card-visual-recipe.js';
import { VaultError, mediaPath } from './vault-domain.js';

export const visualRevisionColumns = [
  'card_id', 'revision', 'workspace_revision', 'source_record_version', 'gameplay_hash',
  'frame_id', 'visual_json', 'restored_from', 'created_at', 'actor',
];

export const visualHistoryQueries = [
  `SELECT ${visualRevisionColumns.join(', ')} FROM card_visual_revisions ORDER BY card_id, revision`,
  'SELECT card_id, active_revision FROM card_visual_publications ORDER BY card_id',
  'SELECT card_id, last_revision FROM card_visual_revision_counters ORDER BY card_id',
];

const revisionNumber = value => Number.isSafeInteger(value) && value > 0;
const revisionKey = (id, revision) => JSON.stringify([id, revision]);
const invalid = () => new VaultError('INVALID_VISUAL_BACKUP', 'O histórico visual deste backup é inválido.');

export async function checkVisualBackup(db, history, cards) {
  if (history?.formatVersion !== 1 || !Array.isArray(history.revisions) || !Array.isArray(history.publications)) throw invalid();
  const ids = new Set(cards.map(card => card.id));
  const snapshots = new Map();
  const media = new Set();
  for (const row of history.revisions) {
    if (!row || !ids.has(row.card_id) || !revisionNumber(row.revision) || !revisionNumber(row.workspace_revision) ||
        typeof row.source_record_version !== 'string' || typeof row.visual_json !== 'string' ||
        !/^[a-f0-9]{64}$/.test(row.gameplay_hash) || typeof row.frame_id !== 'string' ||
        typeof row.actor !== 'string' || typeof row.created_at !== 'string' ||
        (row.restored_from !== null && (!revisionNumber(row.restored_from) || row.restored_from >= row.revision))) throw invalid();
    const key = revisionKey(row.card_id, row.revision);
    if (snapshots.has(key)) throw invalid();
    try {
      const visual = JSON.parse(row.visual_json);
      const recipe = normalizeCardVisualRecipe({ ...visual, id: row.card_id }, { frameId: row.frame_id, visualRevision: row.revision });
      if (!recipe.posterAssetId) throw invalid();
      for (const path of [...recipe.assets.map(asset => asset.sourcePath), visual.goldMaskPath, visual.prismMaskPath]) {
        if (path) media.add(mediaPath(path));
      }
    } catch {
      throw invalid();
    }
    snapshots.set(key, row);
  }
  for (const row of history.revisions) {
    if (row.restored_from !== null && !snapshots.has(revisionKey(row.card_id, row.restored_from))) throw invalid();
  }
  const publishedCards = new Set();
  for (const pointer of history.publications) {
    if (!pointer || publishedCards.has(pointer.card_id) || !snapshots.has(revisionKey(pointer.card_id, pointer.active_revision))) throw invalid();
    publishedCards.add(pointer.card_id);
  }
  if (history.counters !== undefined) {
    if (!Array.isArray(history.counters)) throw invalid();
    const counters = new Map();
    for (const counter of history.counters) {
      if (!counter || typeof counter.card_id !== 'string' || !/^[A-Za-z0-9_.:-]{1,160}$/.test(counter.card_id) ||
          !revisionNumber(counter.last_revision) || counters.has(counter.card_id)) throw invalid();
      counters.set(counter.card_id, counter.last_revision);
    }
    if (history.revisions.some(row => (counters.get(row.card_id) ?? 0) < row.revision)) throw invalid();
  }

  const missing = [...media].filter(path => !Object.hasOwn(catalog.metadata, path));
  for (let start = 0; start < missing.length; start += 100) {
    const paths = missing.slice(start, start + 100);
    const { results } = await db.prepare(`SELECT m.path FROM media_objects m
      JOIN objects o ON o.key = 'media/' || m.sha256 AND o.size = m.size
      WHERE m.path IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(paths)).all();
    const available = new Set(results.map(row => row.path));
    const unavailable = paths.find(path => !available.has(path));
    if (unavailable) throw new VaultError('MISSING_MEDIA', 'Mídia de uma revisão visual indisponível: ' + unavailable);
  }

  const { results } = await db.prepare(visualHistoryQueries[0]).all();
  for (const saved of results) {
    const backup = snapshots.get(revisionKey(saved.card_id, saved.revision));
    if (backup && visualRevisionColumns.some(column => saved[column] !== backup[column])) {
      throw new VaultError('VISUAL_REVISION_CONFLICT', 'Uma revisão visual existente difere da cópia do backup.');
    }
  }
  return [...media];
}
