CREATE TABLE royal_orders (
  reference TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  mode TEXT NOT NULL CHECK (mode IN ('test','live')),
  order_id TEXT UNIQUE,
  payment_id TEXT UNIQUE,
  checkout_signature TEXT,
  captured_at INTEGER,
  method TEXT NOT NULL CHECK (method IN ('online','cod')),
  consent INTEGER NOT NULL,
  total_paise INTEGER NOT NULL,
  now_paise INTEGER NOT NULL,
  delivery_paise INTEGER NOT NULL,
  details TEXT NOT NULL,
  CHECK (now_paise > 0 AND now_paise + delivery_paise = total_paise),
  CHECK ((method = 'online' AND delivery_paise = 0) OR
         (method = 'cod' AND consent = 1 AND total_paise <= 5000000 AND now_paise * 5 = total_paise))
);
