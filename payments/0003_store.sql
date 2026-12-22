-- Anonymous daily counters in India time. Product zero is the store total.
CREATE TABLE royal_activity (
  day TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('visit','page','impression','view','click','bag')),
  product INTEGER NOT NULL,
  n INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY(day,kind,product)
);
--> statement-breakpoint
CREATE TABLE royal_stock_notes (
  product INTEGER PRIMARY KEY,
  quantity INTEGER,
  cost INTEGER,
  target INTEGER,
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE TABLE royal_direct (
  reference TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  channel TEXT NOT NULL,
  total_paise INTEGER NOT NULL,
  details TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE royal_fulfilment (
  source TEXT NOT NULL,
  reference TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT 'New',
  courier TEXT NOT NULL DEFAULT '',
  tracking TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  confirmed_at INTEGER,
  confirmed_by TEXT,
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  revision INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY(source,reference)
);
--> statement-breakpoint
CREATE TABLE royal_partners (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  account_id TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE TABLE royal_cases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  owner_id TEXT NOT NULL,
  sender TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  reply TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT 'Open'
);
--> statement-breakpoint
CREATE INDEX cases_user ON royal_cases(owner_id,id);
--> statement-breakpoint
CREATE TABLE royal_ads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  name TEXT NOT NULL,
  channel TEXT NOT NULL,
  spend INTEGER NOT NULL,
  clicks INTEGER NOT NULL,
  sales INTEGER NOT NULL
);
