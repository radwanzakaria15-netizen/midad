CREATE TABLE IF NOT EXISTS midad_class_joins (
  token TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT NOT NULL,
  class_id TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_midad_joins_owner ON midad_class_joins(owner_id);
CREATE TABLE IF NOT EXISTS midad_join_inbox (
  owner_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  class_id TEXT NOT NULL,
  student_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, student_id)
);
