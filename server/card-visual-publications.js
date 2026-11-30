import { cardFrameId } from '../shared/card-frame-id.js';
import { hasLayeredScene, hasSceneSources } from '../shared/card-scene.js';
import { normalizeCardVisualRecipe } from '../shared/card-visual-recipe.js';
import { writeAudit } from './audit.js';
import { ancestry, recordFor, validateId } from './catalog-read.js';
import { HttpError, json, readJson } from './http.js';
import { gameplayHash, mediaPath } from './vault-domain.js';
import catalog from './catalog.generated.json';

const visualFields = [
  'artPath', 'visualProfile', 'goldMaskPath', 'prismMaskPath', 'sceneBackPath', 'sceneSmokePath',
  'sceneMidPath', 'sceneFrontPath', 'scenePosterPath', 'sceneSettings',
  'artZoomPercent', 'artOffsetXPercent', 'artOffsetYPercent', 'nameFontSize',
  'typeFontSize', 'elementFontSize', 'ruleFontSize', 'flavourFontSize',
  'ruleTextOffsetY', 'flavourTextOffsetY',
];

const snapshot = item => ({
  ...Object.fromEntries(visualFields.map(key => [key, item[key] ?? null])),
  ...(item.artFlipX ? { artFlipX: true } : {}),
});
const activeFor = (sql, id) => sql.exec(
  'SELECT active_revision AS revision FROM card_visual_publications WHERE card_id = ?', id,
).toArray()[0]?.revision ?? null;
const getRevision = (sql, id, revision) => sql.exec(
  'SELECT * FROM card_visual_revisions WHERE card_id = ? AND revision = ?', id, revision,
).toArray()[0];

function currentFrameId(sql, card) {
  const lineage = card.ownerId ?? card.layoutClassId;
  const slot = lineage ? ancestry(sql, lineage)[0]?.slot : null;
  return cardFrameId(slot ?? (card.category === 'class' ? 'C1_' + card.slot : null));
}

function publicationHistory(sql, id, card, before) {
  const activeRevision = activeFor(sql, id);
  const active = activeRevision === null ? null : getRevision(sql, id, activeRevision);
  const hash = gameplayHash(card);
  const result = sql.exec(`SELECT revision, frame_id AS frameId, restored_from AS restoredFrom, created_at AS createdAt, actor
    FROM card_visual_revisions WHERE card_id = ? AND revision < ? ORDER BY revision DESC LIMIT 21`,
  id, before).toArray();
  return {
    activeRevision,
    activeMatchesGameplay: Boolean(active && card.status === 'CONFIRMADO' && active.gameplay_hash === hash &&
      active.frame_id === currentFrameId(sql, card)),
    items: result.slice(0, 20),
    next: result.length > 20 ? result[19].revision : null,
  };
}

function validateAssets(sql, item, frameId) {
  if (hasSceneSources(item) && !hasLayeredScene(item)) {
    throw new HttpError(422, 'Complete a cena com um fundo e outro plano antes de publicar.');
  }
  let recipe;
  try {
    recipe = normalizeCardVisualRecipe(item, { frameId, visualRevision: 1 });
  } catch {
    throw new HttpError(422, 'O visual precisa de uma composição e imagens válidas antes de publicar.');
  }
  if (!recipe.posterAssetId) throw new HttpError(422, 'Salve o pôster da composição antes de publicar.');
  const paths = new Set([...recipe.assets.map(asset => asset.sourcePath), item.goldMaskPath, item.prismMaskPath].filter(Boolean));
  for (const value of paths) {
    const path = mediaPath(value);
    if (!Object.hasOwn(catalog.metadata, path) &&
        !sql.exec(`SELECT 1 FROM media_objects m JOIN objects o ON o.key = 'media/' || m.sha256
          WHERE m.path = ? AND o.size = m.size`, path).toArray().length) {
      throw new HttpError(422, 'Uma imagem do visual está indisponível. Substitua a mídia antes de publicar.');
    }
  }
}

function publish(storage, id, expected, input, actor) {
  return storage.transactionSync(() => {
    const { sql } = storage;
    const record = recordFor(sql, 'cards', id);
    if (!expected) throw new HttpError(428, 'Abra o registro antes de publicar.');
    if (expected !== record.version) throw new HttpError(409, 'A carta mudou. Recarregue antes de publicar.');
    const activeRevision = activeFor(sql, id);
    if (input.expectedActiveRevision !== activeRevision) throw new HttpError(409, 'A publicação mudou. Recarregue o histórico.');
    if (record.item.status !== 'CONFIRMADO') throw new HttpError(409, 'Confirme a carta antes de publicar o visual.');

    const restoredFrom = input.restoreRevision ?? null;
    const previous = restoredFrom === null ? null : getRevision(sql, id, restoredFrom);
    if (restoredFrom !== null && !previous) throw new HttpError(404, 'Revisão visual indisponível.');
    const visual = previous ? JSON.parse(previous.visual_json) : snapshot(record.item);
    const frameId = currentFrameId(sql, record.item);
    if (previous && ((visual.artPath ?? null) !== (record.item.artPath ?? null) || previous.frame_id !== frameId)) {
      throw new HttpError(409, 'A arte principal ou a família da revisão é diferente da carta confirmada.');
    }
    if (record.item.type === 'Class Mechanic' || visual.visualProfile !== 'full-art-v1') {
      throw new HttpError(422, 'O histórico visual está disponível para cartas Full Art.');
    }
    validateAssets(sql, { ...record.item, artFlipX: false, ...visual }, frameId);
    const hash = gameplayHash(record.item);
    const serialized = JSON.stringify(visual);
    const active = activeRevision === null ? null : getRevision(sql, id, activeRevision);
    if (active?.visual_json === serialized && active.gameplay_hash === hash && active.frame_id === frameId) {
      return { revision: activeRevision, unchanged: true };
    }

    const revision = sql.exec(`INSERT INTO card_visual_revision_counters (card_id, last_revision) VALUES (?, 1)
      ON CONFLICT(card_id) DO UPDATE SET last_revision = last_revision + 1 RETURNING last_revision`, id).one().last_revision;
    const workspaceRevision = sql.exec('SELECT revision FROM workspace WHERE id = 1').one().revision + 1;
    const now = new Date().toISOString();
    const transaction = 'tx-' + crypto.randomUUID();
    const action = previous ? 'restore-visual' : 'publish-visual';
    sql.exec('INSERT INTO vault_revisions VALUES (?, ?, ?, ?, ?)', workspaceRevision, transaction, now, actor, action + ' cards/' + id);
    sql.exec(`INSERT INTO card_visual_revisions
      (card_id, revision, workspace_revision, source_record_version, gameplay_hash, frame_id, visual_json, restored_from, created_at, actor)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, revision, workspaceRevision, record.version, hash, frameId, serialized, restoredFrom, now, actor);
    sql.exec(`INSERT INTO card_visual_publications VALUES (?, ?)
      ON CONFLICT(card_id) DO UPDATE SET active_revision = excluded.active_revision`, id, revision);
    writeAudit(sql, {
      revision: workspaceRevision, actor, action, resource: 'card', resourceId: id, resourceName: record.item.name,
      changedFields: ['visualPublication'], details: { visualRevision: revision, previousRevision: activeRevision, restoredFrom }, createdAt: now,
    });
    sql.exec('UPDATE workspace SET revision = ?, transaction_id = ?, updated_at = ? WHERE id = 1', workspaceRevision, transaction, now);
    return { revision };
  });
}

const validRevision = value => Number.isSafeInteger(value) && value > 0;

export async function handleCardVisualPublications({ request, storage, identity, id: rawId, selection }) {
  const id = validateId(rawId);
  const { sql } = storage;
  if (request.method === 'POST' && !selection) {
    const input = await readJson(request, 4096);
    if (!input || Array.isArray(input) || typeof input !== 'object' ||
        (input.expectedActiveRevision !== null && !validRevision(input.expectedActiveRevision)) ||
        (input.restoreRevision != null && !validRevision(input.restoreRevision))) {
      throw new HttpError(422, 'Identificação de revisão inválida.');
    }
    return json(publish(storage, id, request.headers.get('If-Match'), input, identity.email));
  }
  if (request.method !== 'GET') throw new HttpError(405, 'Operação visual indisponível.');
  const record = recordFor(sql, 'cards', id);
  if (!selection) {
    const before = Number(new URL(request.url).searchParams.get('before') ?? Number.MAX_SAFE_INTEGER);
    if (!validRevision(before)) throw new HttpError(422, 'Cursor de revisão inválido.');
    return json(publicationHistory(sql, id, record.item, before));
  }
  const revision = selection === 'active' ? activeFor(sql, id) : Number(selection);
  const published = validRevision(revision) ? getRevision(sql, id, revision) : null;
  if (!published) throw new HttpError(404, 'Revisão visual indisponível.');
  if (record.item.status !== 'CONFIRMADO' || published.gameplay_hash !== gameplayHash(record.item) ||
      published.frame_id !== currentFrameId(sql, record.item)) {
    throw new HttpError(409, 'Esta revisão foi publicada para outra confirmação da carta.');
  }
  return json({
    revision: published.revision, frameId: published.frame_id,
    record: { ...record, item: { ...record.item, artFlipX: false, ...JSON.parse(published.visual_json) }, version: published.source_record_version },
  });
}
