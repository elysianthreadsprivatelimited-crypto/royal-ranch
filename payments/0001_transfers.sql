-- A transfer request is always pending until staff reconcile the bank credit.
-- It never goes through Razorpay's paid-order flow.
CREATE TABLE royal_transfers (
  reference TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  total_paise INTEGER NOT NULL CHECK (total_paise > 0),
  details TEXT NOT NULL
);
