CREATE TABLE IF NOT EXISTS account_workspaces (
  owner TEXT PRIMARY KEY NOT NULL,
  revision INTEGER NOT NULL,
  change_id TEXT NOT NULL,
  payload TEXT NOT NULL
);
