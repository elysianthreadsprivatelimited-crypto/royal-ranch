CREATE TABLE royal_subscriptions (
  email TEXT PRIMARY KEY, consented_at INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE TABLE royal_addresses (
  customer_key TEXT PRIMARY KEY, delivery TEXT NOT NULL, updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE TABLE royal_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT, created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  title TEXT NOT NULL, data TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE royal_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  action TEXT NOT NULL, status INTEGER NOT NULL
);

--> statement-breakpoint
CREATE TABLE royal_calendar (
 id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, theme TEXT NOT NULL,
 scope TEXT NOT NULL, rate INTEGER NOT NULL CHECK(rate BETWEEN 5 AND 10),
 begins INTEGER NOT NULL, ends INTEGER NOT NULL, cancelled INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE royal_limits (
 bucket TEXT PRIMARY KEY, requests INTEGER NOT NULL, expires INTEGER NOT NULL
);
