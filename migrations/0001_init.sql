-- NBA Live Analytics - D1 schema.
-- The MVP serves the reel from JSON fixtures. Seeding these tables is the
-- documented next step, driven by src/workflows/espn-ingest.ts.

CREATE TABLE IF NOT EXISTS games (
  event_id TEXT PRIMARY KEY,
  mode TEXT NOT NULL DEFAULT 'replay',
  name TEXT NOT NULL,
  status TEXT,
  home TEXT,
  away TEXT,
  home_score INTEGER,
  away_score INTEGER,
  raw_updated_at TEXT
);

CREATE TABLE IF NOT EXISTS plays (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  period INTEGER,
  clock TEXT,
  text TEXT,
  scoring_play INTEGER DEFAULT 0,
  score_value INTEGER,
  away_score INTEGER,
  home_score INTEGER,
  x REAL,
  y REAL,
  FOREIGN KEY (event_id) REFERENCES games (event_id)
);

CREATE TABLE IF NOT EXISTS clips (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  source_url TEXT,
  label_json TEXT,
  duration_ms INTEGER,
  trim_start_ms INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS detections (
  clip_id TEXT NOT NULL,
  frame_idx INTEGER NOT NULL,
  t_ms INTEGER NOT NULL,
  class_name TEXT NOT NULL,
  track_id TEXT,
  x1 REAL,
  y1 REAL,
  x2 REAL,
  y2 REAL,
  conf REAL,
  PRIMARY KEY (clip_id, frame_idx, track_id)
);

CREATE TABLE IF NOT EXISTS cues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  clip_id TEXT NOT NULL,
  start_ms INTEGER NOT NULL,
  end_ms INTEGER NOT NULL,
  kind TEXT,
  label TEXT,
  play_id TEXT
);

CREATE INDEX IF NOT EXISTS idx_plays_event ON plays (event_id, period, clock);
CREATE INDEX IF NOT EXISTS idx_cues_clip ON cues (clip_id, start_ms);
