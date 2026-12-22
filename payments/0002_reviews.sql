-- Only the shop owner can enable a purchased item. The buyer fills it once.
CREATE TABLE royal_reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_ref TEXT NOT NULL,
  product_id INTEGER NOT NULL CHECK (product_id > 0),
  source TEXT NOT NULL CHECK (source IN ('transfer','online','cod')),
  verified_by TEXT NOT NULL,
  verified_at INTEGER NOT NULL DEFAULT (unixepoch()),
  state TEXT NOT NULL DEFAULT 'eligible' CHECK (state IN ('eligible','pending','approved','hidden')),
  stars INTEGER CHECK (stars BETWEEN 1 AND 5),
  comment TEXT CHECK (length(comment) BETWEEN 5 AND 1000),
  submitted_at INTEGER,
  moderated_by TEXT,
  moderated_at INTEGER,
  revision INTEGER NOT NULL DEFAULT 0,
  UNIQUE (order_ref, product_id),
  CHECK ((state='eligible' AND stars IS NULL AND comment IS NULL AND submitted_at IS NULL) OR
         (state!='eligible' AND stars IS NOT NULL AND comment IS NOT NULL AND submitted_at IS NOT NULL)),
  CHECK (state NOT IN ('approved','hidden') OR (moderated_by IS NOT NULL AND moderated_at IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX royal_reviews_product ON royal_reviews (state, product_id, id);
--> statement-breakpoint
CREATE INDEX royal_reviews_queue ON royal_reviews (state, id);
