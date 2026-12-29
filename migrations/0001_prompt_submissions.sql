CREATE TABLE prompt_submissions (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  route TEXT NOT NULL,
  model TEXT NOT NULL,
  category TEXT,
  prompt_text TEXT NOT NULL,
  prompt_length INTEGER NOT NULL,
  client_ip_hash TEXT,
  user_agent TEXT,
  origin TEXT,
  referer TEXT,
  verified_bot_category TEXT,
  response_status INTEGER NOT NULL
);

CREATE INDEX prompt_submissions_created_at_idx
  ON prompt_submissions(created_at);

CREATE INDEX prompt_submissions_ip_created_at_idx
  ON prompt_submissions(client_ip_hash, created_at);
