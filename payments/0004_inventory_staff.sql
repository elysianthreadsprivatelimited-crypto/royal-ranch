-- New SKUs start at the published opening counts. Older orders have no SKU.
-- A pending transfer reserves stock until staff reconcile or cancel the request.
-- Captures stay reserved. A closed return or cancellation releases the units.
CREATE VIEW royal_reserved_skus AS
WITH requests AS (
  SELECT 'transfer' AS source, reference, details FROM royal_transfers
  UNION ALL
  SELECT 'direct', reference, details FROM royal_direct
  UNION ALL
  SELECT 'online', reference, details FROM royal_orders
    WHERE mode='live' AND (captured_at IS NOT NULL OR created_at > unixepoch()-1800)
)
SELECT json_extract(line.value,'$.sku') AS sku, sum(json_extract(line.value,'$.qty')) AS units
FROM requests r LEFT JOIN royal_fulfilment f
  ON f.reference=r.reference AND f.source=r.source
JOIN json_each(r.details,'$.items') line
WHERE coalesce(f.stage,'New') NOT IN ('Cancelled','Returned')
  AND json_extract(line.value,'$.sku') IS NOT NULL
GROUP BY json_extract(line.value,'$.sku');
--> statement-breakpoint
CREATE TABLE royal_staff (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  account_id TEXT,
  active INTEGER NOT NULL CHECK (active IN (0,1)),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
