-- Only new records. No existing order, inventory or customer table is rewritten.
CREATE TABLE royal_gateway_events(
 provider_id TEXT PRIMARY KEY, reference TEXT NOT NULL, kind TEXT NOT NULL,
 amount INTEGER NOT NULL, created_at INTEGER NOT NULL DEFAULT(unixepoch())
);
--> statement-breakpoint
CREATE INDEX gateway_by_ref ON royal_gateway_events(reference,created_at);
--> statement-breakpoint
CREATE TABLE royal_refund_jobs(
 reference TEXT PRIMARY KEY, payment TEXT NOT NULL UNIQUE, amount INTEGER NOT NULL,
 state TEXT NOT NULL, provider TEXT UNIQUE, updated INTEGER NOT NULL DEFAULT(unixepoch())
);
--> statement-breakpoint
CREATE TABLE royal_dispatch(
 id INTEGER PRIMARY KEY AUTOINCREMENT, reference TEXT NOT NULL, event TEXT NOT NULL,
 channel TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'queued', attempts INTEGER NOT NULL DEFAULT 0,
 next_try INTEGER NOT NULL DEFAULT(unixepoch()), provider_id TEXT, updated INTEGER NOT NULL DEFAULT(unixepoch()),
 UNIQUE(reference,event,channel)
);
--> statement-breakpoint
CREATE TABLE royal_tax_docs(
 id INTEGER PRIMARY KEY AUTOINCREMENT, reference TEXT UNIQUE NOT NULL,
 fiscal TEXT NOT NULL, issued INTEGER NOT NULL DEFAULT(unixepoch()), snapshot TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE royal_return_requests(
 source TEXT NOT NULL,reference TEXT NOT NULL,reason TEXT NOT NULL,
 created_at INTEGER NOT NULL DEFAULT(unixepoch()),PRIMARY KEY(source,reference)
);
--> statement-breakpoint
CREATE TABLE royal_campaign_runs(
 day TEXT PRIMARY KEY, snapshot TEXT NOT NULL, updated INTEGER NOT NULL DEFAULT(unixepoch())
);
--> statement-breakpoint
CREATE TABLE royal_deliveries(
 source TEXT NOT NULL, reference TEXT NOT NULL, delivered INTEGER NOT NULL DEFAULT(unixepoch()),
 PRIMARY KEY(source,reference)
);
