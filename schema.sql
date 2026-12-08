CREATE TABLE IF NOT EXISTS periods (
  period_id TEXT PRIMARY KEY,
  result_number INTEGER,
  big_small TEXT,
  color_result TEXT,
  result_at TEXT,
  source TEXT DEFAULT 'provider'
);

CREATE TABLE IF NOT EXISTS signals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  period_id TEXT NOT NULL UNIQUE,
  prediction TEXT NOT NULL,
  confidence TEXT NOT NULL,
  actual_result INTEGER,
  status TEXT NOT NULL DEFAULT 'PENDING',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  settled_at TEXT
);

CREATE TABLE IF NOT EXISTS devices (
  device_id TEXT PRIMARY KEY,
  device_name TEXT,
  platform TEXT,
  first_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  access_until TEXT
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_periods_result_at ON periods(result_at);
CREATE INDEX IF NOT EXISTS idx_signals_created_at ON signals(created_at);
