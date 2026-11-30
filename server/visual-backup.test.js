import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import sharp from 'sharp';
import { handleApi } from './api.js';
import { createRepository } from './repository.js';
import { createDatabase, createObjectStore } from './sqlite-adapters.js';
import { applyTestMigrations } from './test-database.js';
import { GAMEPLAY_FIELDS } from './vault-domain.js';

function topology() {
  const tiers = [['C1', 15], ['C2', 2], ['C3', 3], ['SPEC', 2]];
  const classes = [];
  function add(level, parentId) {
    const [tier, count] = tiers[level];
    for (let index = 0; index < count; index++) {
      const label = tier + '_' + index;
      const id = parentId ? parentId + '/' + label : label;
      classes.push({ id: id.replaceAll('/', '-'), tier, statedPath: id, name: id, concept: '', notes: '',
        parentId: parentId?.replaceAll('/', '-') ?? null, tags: [] });
      if (level < tiers.length - 1) add(level + 1, id);
    }
  }
  add(0, null);
  return classes;
}

it('backs up visual media references, restores an active revision atomically, and preserves revision numbering after card deletion', async () => {
  const database = new DatabaseSync(':memory:');
  try {
    applyTestMigrations(database);
    const storage = {
      sql: {
        exec(query, ...parameters) {
          const statement = database.prepare(query);
          const rows = statement.all(...parameters.map(value => value instanceof ArrayBuffer ? new Uint8Array(value) : value));
          return { toArray: () => rows, one: () => rows[0], rowsWritten: database.prepare('SELECT changes() AS count').get().count };
        },
      },
      transactionSync(run) {
        database.exec('BEGIN IMMEDIATE');
        try {
          const result = run();
          database.exec('COMMIT');
          return result;
        } catch (error) {
          database.exec('ROLLBACK');
          throw error;
        }
      },
    };
    const env = { storage, DB: createDatabase(storage), OBJECTS: createObjectStore(storage) };
    async function api(path, { method = 'GET', version, input, bytes, status = 200 } = {}) {
      const request = new Request('http://localhost/api/v1/' + path, {
        method, body: bytes ?? (input === undefined ? undefined : JSON.stringify(input)),
        headers: { 'X-LCS-Client': 'test', 'Content-Type': bytes ? 'image/png' : 'application/json',
          ...(version ? { 'If-Match': version } : {}) },
      });
      const response = await handleApi({ request, env, data: { identity: { email: 'studio@example.test', admin: true } }, params: { path: path.split('/') } });
      const body = await response.json();
      expect(response.status, JSON.stringify(body)).toBe(status);
      return body;
    }

    const meta = { schemaVersion: 2, vaultId: 'visual-backup-test', revision: 1, transactionId: 'tx-0000000000000001', updatedAt: '2026-11-29T00:00:00.000Z' };
    await api('import/workspace', { method: 'POST', status: 201, input: {
      vault: { ...meta, format: 'loknite-vault', classes: topology(), skills: [], links: [], presets: [], customGroups: {}, galleryNames: {}, preferences: {} },
      cardvault: { ...meta, format: 'loknite-cardvault', cards: [], keywords: [] },
    } });
    const makeArt = background => sharp({ create: { width: 5, height: 7, channels: 4, background } }).png().toBuffer();
    const originalBytes = await makeArt('#551122');
    const original = await api('media', { method: 'POST', status: 201, bytes: originalBytes });
    const replacement = await api('media', { method: 'POST', status: 201, bytes: await makeArt('#226688') });
    const media = path => ({ sceneBackPath: path, sceneMidPath: path, scenePosterPath: path });
    const created = await api('catalog/cards', { method: 'POST', status: 201, input: {
      category: 'neutral', name: 'Backup fixture', type: 'Skill', element: 'Neutral', cost: '1', ruleText: 'Gain 4 Block.',
      visualProfile: 'full-art-v1', artPath: original.path, ...media(original.path), scenePosterPath: null,
    } });
    const card = 'catalog/cards/' + created.item.id;
    const history = card + '/visual-revisions';
    const publish = (record, expectedActiveRevision) => api(history, { method: 'POST', version: record.version, input: { expectedActiveRevision } });
    const confirmed = await api(card + '/confirm', { method: 'POST', version: created.version, input: {} });
    expect((await api(history)).draftIssues).toEqual([{ code: 'poster-required' }]);
    expect((await api(history, { method: 'POST', status: 422, version: confirmed.version,
      input: { expectedActiveRevision: null } })).code).toBe('poster-required');
    const repaired = await api(card, { method: 'PATCH', version: confirmed.version, input: { scenePosterPath: original.path } });
    expect((await api(history)).draftIssues).toEqual([]);
    expect(await publish(repaired, null)).toEqual({ revision: 1 });
    const originalKey = 'media/' + original.sha256;
    database.prepare('DELETE FROM objects WHERE key = ?').run(originalKey);
    const missing = [{ code: 'media-missing', labels: ['Background', 'Subjects', 'Scene poster'], locked: false }];
    expect(await api(history)).toMatchObject({ draftIssues: missing, activeIssues: missing });
    expect((await api(history + '/active', { status: 422 })).code).toBe('media-missing');
    await env.OBJECTS.put(originalKey, originalBytes);
    const replacementDraft = await api(card, { method: 'PATCH', version: repaired.version, input: media(replacement.path) });
    expect(await publish(replacementDraft, 1)).toEqual({ revision: 2 });

    const backup = await api('backups', { method: 'POST', status: 201, input: {} });
    const archived = await (await env.OBJECTS.get('backups/' + backup.id)).json();
    const legacyCard = { ...archived.cardvault.cards[0], rarity: 'Rare' };
    const legacyFields = Object.fromEntries([...GAMEPLAY_FIELDS, 'rarity'].sort().map(key =>
      [key, key === 'tags' ? [...legacyCard.tags].sort() : legacyCard[key] ?? null]));
    const legacyHash = createHash('sha256').update(JSON.stringify(legacyFields)).digest('hex');
    legacyCard.confirmedGameplayHash = legacyHash;
    const legacyBackup = await createRepository(env, 'studio@example.test', 'test backup')
      .createBackup({ vault: archived.vault, cardvault: { ...archived.cardvault, cards: [legacyCard] } });
    expect(archived.visualHistory.formatVersion).toBe(1);
    expect(archived.visualHistory.revisions.map(row => row.revision)).toEqual([1, 2]);
    expect(archived.visualHistory.publications).toEqual([{ card_id: created.item.id, active_revision: 2 }]);
    expect(archived.cardvault.cards[0].scenePosterPath).toBe(replacement.path);

    const zoomed = await api(card, { method: 'PATCH', version: replacementDraft.version, input: { artZoomPercent: 114, artFlipX: true } });
    expect(await publish(zoomed, 2)).toEqual({ revision: 3 });
    expect((await api(history + '/3')).record.item.artFlipX).toBe(true);
    expect((await api(history + '/2')).record.item.artFlipX).toBe(false);
    const restore = status => api('backups/restore', {
      method: 'POST', status, version: '"' + database.prepare('SELECT revision FROM workspace').get().revision + '"', input: { id: backup.id },
    });
    await api('backups/restore', { method: 'POST', status: 409, version: '"1"', input: { id: backup.id } });
    const key = 'media/' + original.sha256;
    database.prepare('DELETE FROM objects WHERE key = ?').run(key);
    expect((await restore(422)).code).toBe('MISSING_MEDIA');
    expect((await api(history)).activeRevision).toBe(3);
    expect((await api(card)).version).toBe(zoomed.version);

    await env.OBJECTS.put(key, originalBytes);
    await restore(200);
    expect((await api(history)).activeRevision).toBe(2);
    expect((await api(history)).items.map(row => row.revision)).toEqual([3, 2, 1]);
    expect((await api(history + '/1')).record.item.scenePosterPath).toBe(original.path);
    const restored = await api(card);
    expect(restored.item.artZoomPercent).toBe(100);
    expect(restored.item.confirmedGameplayHash).toBe(confirmed.item.confirmedGameplayHash);

    const reopened = await api(card + '/unconfirm', { method: 'POST', version: restored.version, input: {} });
    await api(card, { method: 'DELETE', version: reopened.version, input: {} });
    await api(card, { status: 404 });
    await restore(200);
    expect((await api(history)).items.map(row => row.revision)).toEqual([2, 1]);
    const changed = await api(card, { method: 'PATCH', version: (await api(card)).version, input: { artZoomPercent: 118 } });
    expect(await publish(changed, 2)).toEqual({ revision: 4 });
    await api('backups/restore', {
      method: 'POST', version: '"' + database.prepare('SELECT revision FROM workspace').get().revision + '"',
      input: { id: legacyBackup.id },
    });
    expect((await api(history)).activeRevision).toBe(4);
    expect((await api(card)).item.confirmedGameplayHash).toBe(legacyHash);
  } finally {
    database.close();
  }
});
