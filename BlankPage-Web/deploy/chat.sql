-- Local pilot only. One current UTC day counter per approved account.
CREATE TABLE IF NOT EXISTS chat_budget (
  user_id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  used INTEGER NOT NULL CHECK (used >= 0),
  daily_limit INTEGER NOT NULL DEFAULT 0 CHECK (daily_limit BETWEEN 0 AND 10)
);
