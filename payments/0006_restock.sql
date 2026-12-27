CREATE TABLE royal_restock (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  sku TEXT NOT NULL,
  requested INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE(email,sku)
);
--> statement-breakpoint
CREATE INDEX royal_restock_age ON royal_restock(requested);
