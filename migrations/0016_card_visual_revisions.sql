CREATE TABLE card_visual_revisions (
  card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK (revision > 0),
  workspace_revision INTEGER NOT NULL,
  source_record_version TEXT NOT NULL,
  gameplay_hash TEXT NOT NULL,
  frame_id TEXT NOT NULL,
  visual_json TEXT NOT NULL CHECK (json_valid(visual_json)),
  restored_from INTEGER,
  created_at TEXT NOT NULL,
  actor TEXT NOT NULL,
  PRIMARY KEY (card_id, revision)
) STRICT;

CREATE TABLE card_visual_publications (
  card_id TEXT PRIMARY KEY,
  active_revision INTEGER NOT NULL,
  FOREIGN KEY (card_id, active_revision) REFERENCES card_visual_revisions(card_id, revision) ON DELETE CASCADE
) STRICT;
