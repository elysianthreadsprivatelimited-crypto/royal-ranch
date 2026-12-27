-- Immutable adjustments. A count never rewrites or releases a customer's reservation.
CREATE TABLE royal_counts (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 sku TEXT NOT NULL,
 delta INTEGER NOT NULL CHECK(delta <> 0),
 before_count INTEGER NOT NULL,
 after_count INTEGER NOT NULL CHECK(after_count BETWEEN 0 AND 5),
 reason TEXT NOT NULL,
 actor TEXT NOT NULL,
 created_at INTEGER NOT NULL DEFAULT(unixepoch())
);
--> statement-breakpoint
CREATE INDEX royal_counts_by_sku ON royal_counts(sku);
--> statement-breakpoint
CREATE VIEW royal_allocated AS
SELECT sku, SUM(net) AS units FROM (
 SELECT sku,units AS net FROM royal_reserved_skus
 UNION ALL
 SELECT sku,-delta FROM royal_counts
) GROUP BY sku;
--> statement-breakpoint
-- These are owner records of a full refund processed through the original provider.
CREATE TABLE royal_refunds (
 source TEXT NOT NULL,
 reference TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('Initiated','Completed')),
 actor TEXT NOT NULL,
 provider_ref TEXT NOT NULL,
 updated_at INTEGER NOT NULL DEFAULT(unixepoch()),
 PRIMARY KEY(source,reference),
 UNIQUE(provider_ref)
);
