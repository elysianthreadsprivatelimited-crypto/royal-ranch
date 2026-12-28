-- Outbound booking lock. One forward parcel per confirmed store order.
CREATE TABLE royal_parcels (
 reference TEXT PRIMARY KEY, state TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
 shipment TEXT UNIQUE, awb TEXT UNIQUE, carrier TEXT, pickup TEXT, label TEXT,
 scan TEXT, checked INTEGER, next_try INTEGER NOT NULL DEFAULT 0,
 created_at INTEGER NOT NULL DEFAULT(unixepoch()), updated INTEGER NOT NULL DEFAULT(unixepoch())
);
--> statement-breakpoint
CREATE INDEX royal_parcel_due ON royal_parcels(state,next_try);
--> statement-breakpoint
-- A full credit links to the immutable invoice. No amounts come from the browser.
CREATE TABLE royal_credit_notes (
 id INTEGER PRIMARY KEY AUTOINCREMENT, reference TEXT UNIQUE NOT NULL,
 fiscal TEXT NOT NULL, issued INTEGER NOT NULL DEFAULT(unixepoch()),
 original TEXT UNIQUE NOT NULL, reason TEXT NOT NULL, snapshot TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE royal_acknowledgements (
 reference TEXT PRIMARY KEY, kind TEXT NOT NULL, contact TEXT NOT NULL,
 created_at INTEGER NOT NULL DEFAULT(unixepoch())
);
