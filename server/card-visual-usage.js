import { HttpError } from './http.js';
import { codecs, decode } from './records.js';
import { gameplayHash } from './vault-domain.js';
import { cardEffectCatalog } from '../shared/card-effects.js';
import { cardFrameId } from '../shared/card-frame-id.js';
import { cardParticleTextures } from '../shared/card-particles.js';
import { normalizeCardVisualRecipe } from '../shared/card-visual-recipe.js';
import { sceneLayerPaths } from '../shared/card-scene.js';

const cardCodec = codecs().find(codec => codec.table === 'cards');
const layoutLabels = { 'bushi.v1': 'Bushi', 'fighter.v1': 'Fighter', 'arcanist.v1': 'Mage', 'neutral.v1': 'Neutral' };
const catalog = [
  ...cardEffectCatalog.map(({ id, label }) => ({ id, label, group: 'Material', availability: 'active' })),
  { id: 'frame-holo', label: 'Frame foil', group: 'Frame', availability: 'active' },
  { id: 'frame-petals', label: 'Bushi frame petals', group: 'Frame', availability: 'standby' },
  { id: 'arcane-circles', label: 'Arcane circles', group: 'Flair', availability: 'active' },
  ...cardParticleTextures.map(({ id, label, status }) => ({ id: 'flair-' + id, label, group: 'Flair', availability: status })),
];

export function cardVisualUsage(sql, scope) {
  if (scope !== 'saved' && scope !== 'published') throw new HttpError(422, 'Escopo visual inválido.');
  const rows = sql.exec(`SELECT t.*, owner.slot AS class_slot, v.visual_json, v.frame_id, v.gameplay_hash, v.revision AS active_revision,
      (SELECT json_group_array(tag) FROM card_tags WHERE entity_id = t.id) AS tags_json
    FROM cards t LEFT JOIN classes owner ON owner.id = t.owner_id
    LEFT JOIN card_visual_publications p ON p.card_id = t.id
    LEFT JOIN card_visual_revisions v ON v.card_id = p.card_id AND v.revision = p.active_revision
    WHERE t.type <> 'Class Mechanic' AND (t.visual_profile = 'full-art-v1' OR v.visual_json IS NOT NULL)
    ORDER BY t.name COLLATE NOCASE, t.id`).toArray();
  const effects = new Map(catalog.map(effect => [effect.id, { ...effect, count: 0, targets: {}, cardIds: [] }]));
  const layouts = Object.entries(layoutLabels).map(([id, label]) => ({ id, label, cardIds: [] }));
  const cards = {};
  let total = 0;
  let decorated = 0;
  for (const row of rows) {
    const item = decode(row, cardCodec);
    const frameId = cardFrameId(row.class_slot ?? (item.category === 'class' ? 'C1_' + item.slot : null));
    let visual = item;
    if (scope === 'published') {
      if (!row.visual_json || item.status !== 'CONFIRMADO' || row.frame_id !== frameId ||
          row.gameplay_hash !== gameplayHash({ ...item, tags: JSON.parse(row.tags_json) })) continue;
      visual = { ...item, ...JSON.parse(row.visual_json) };
    }
    if (visual.visualProfile !== 'full-art-v1') continue;
    total++;
    cards[item.id] = { name: item.name, category: item.category };
    layouts.find(layout => layout.id === frameId).cardIds.push(item.id);
    // A saved draft can have a layout selected before any art is added.
    if (!visual.artPath && !Object.values(sceneLayerPaths).some(field => visual[field]) &&
        !Object.values(visual.sceneSettings ?? {}).some(layer => layer?.sourcePath)) continue;
    const recipe = normalizeCardVisualRecipe(visual, { frameId, visualRevision: row.active_revision ?? 1 });
    const visible = new Set(recipe.planes.filter(plane => plane.visible).map(plane => plane.id));
    const passes = recipe.effects.filter(({ target }) => target === 'frame' || visible.has(target))
      .map(({ materialId, target }) => [materialId, target]);
    for (const emitter of recipe.emitters) {
      if (visible.has(emitter.target)) passes.push(['flair-' + emitter.texture, emitter.target]);
    }
    if (recipe.framePetals && frameId === 'bushi.v1') passes.push(['frame-petals', 'frame']);
    if (recipe.arcaneFlair) passes.push(['arcane-circles', 'frame']);
    const used = new Map();
    for (const [id, target] of passes) {
      if (!used.has(id)) used.set(id, new Set());
      used.get(id).add(target);
    }
    if (used.size) decorated++;
    for (const [id, targets] of used) {
      const effect = effects.get(id);
      if (!effect) continue;
      effect.count++;
      for (const target of targets) effect.targets[target] = (effect.targets[target] ?? 0) + 1;
      effect.cardIds.push(item.id);
    }
  }
  return { scope, total, decorated, cards, layouts, effects: [...effects.values()] };
}
