CREATE TABLE card_visual_revision_counters (
  card_id TEXT PRIMARY KEY,
  last_revision INTEGER NOT NULL CHECK (last_revision > 0)
) STRICT;

INSERT INTO card_visual_revision_counters (card_id, last_revision)
SELECT card_id, MAX(revision) FROM card_visual_revisions GROUP BY card_id;

INSERT INTO card_visual_revision_counters (card_id, last_revision)
SELECT resource_id, MAX(json_extract(details, '$.visualRevision'))
FROM audit_events
WHERE action IN ('publish-visual', 'restore-visual') AND resource = 'card' AND resource_id IS NOT NULL
  AND json_type(details, '$.visualRevision') = 'integer' AND json_extract(details, '$.visualRevision') > 0
GROUP BY resource_id
ON CONFLICT(card_id) DO UPDATE SET last_revision = MAX(last_revision, excluded.last_revision);
