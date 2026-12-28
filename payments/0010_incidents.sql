-- No request bodies, emails, IPs or payment data in the owner alert queue.
CREATE TABLE royal_incidents (
 id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, area TEXT NOT NULL,
 source TEXT NOT NULL, reference TEXT NOT NULL, product INTEGER NOT NULL,
 opened INTEGER NOT NULL DEFAULT(unixepoch()), updated INTEGER NOT NULL DEFAULT(unixepoch()),
 hits INTEGER NOT NULL DEFAULT 1, resolved INTEGER
);
--> statement-breakpoint
CREATE UNIQUE INDEX royal_incident_active ON royal_incidents(kind,area,source,reference,product) WHERE resolved IS NULL;
--> statement-breakpoint
CREATE INDEX royal_incident_queue ON royal_incidents(resolved,updated);
