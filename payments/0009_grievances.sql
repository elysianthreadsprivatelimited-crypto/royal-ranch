-- Public submissions have an unguessable private tracking secret. Only its digest persists.
CREATE TABLE royal_grievances(
 reference TEXT PRIMARY KEY, tracker TEXT UNIQUE NOT NULL, submitted INTEGER NOT NULL DEFAULT(unixepoch()),
 customer TEXT NOT NULL, email TEXT NOT NULL, mobile TEXT NOT NULL, order_ref TEXT NOT NULL,
 category TEXT NOT NULL, description TEXT NOT NULL, evidence TEXT,
 state TEXT NOT NULL DEFAULT 'Received', response TEXT NOT NULL DEFAULT '',
 updated INTEGER NOT NULL DEFAULT(unixepoch()), revision INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX royal_grievance_queue ON royal_grievances(state,submitted);
--> statement-breakpoint
CREATE TABLE royal_grievance_history(
 reference TEXT NOT NULL, revision INTEGER NOT NULL, state TEXT NOT NULL,
 response TEXT NOT NULL, changed INTEGER NOT NULL DEFAULT(unixepoch()),
 PRIMARY KEY(reference,revision)
);
