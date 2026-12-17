-- Apply together with chat.sql to the isolated pilot database.
CREATE TABLE IF NOT EXISTS pilot_accounts (
  user_id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  code_hash TEXT NOT NULL UNIQUE,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
  chat_enabled INTEGER NOT NULL DEFAULT 0 CHECK(chat_enabled IN (0,1))
);
CREATE TABLE IF NOT EXISTS pilot_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES pilot_accounts(user_id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS pilot_expiry ON pilot_sessions(expires_at);
