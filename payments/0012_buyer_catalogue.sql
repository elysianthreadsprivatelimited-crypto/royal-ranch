-- A private release index. There is no public insert or publication endpoint.
-- The original approved listings stay in the release bundle with their permanent IDs.
CREATE TABLE royal_buyer_styles (
 id INTEGER PRIMARY KEY CHECK(id BETWEEN 90000000 AND 99999999),
 code TEXT NOT NULL UNIQUE,
 category TEXT NOT NULL CHECK(category IN ('Women','Men','Kids','Footwear','Accessories')),
 colour TEXT NOT NULL,
 title TEXT NOT NULL,
 keywords TEXT NOT NULL,
 mrp INTEGER NOT NULL CHECK(mrp BETWEEN 49999 AND 90071992547409),
 price INTEGER NOT NULL CHECK(price > 0 AND price <= mrp),
 discount INTEGER NOT NULL CHECK(discount BETWEEN 5 AND 30),
 variants TEXT NOT NULL CHECK(json_valid(variants) AND json_array_length(variants) BETWEEN 1 AND 50),
 item TEXT NOT NULL CHECK(json_valid(item)),
 reviewed INTEGER NOT NULL DEFAULT 0 CHECK(reviewed IN (0,1)),
 public INTEGER NOT NULL DEFAULT 0 CHECK(public IN (0,1) AND public<=reviewed)
);
--> statement-breakpoint
CREATE INDEX royal_buyer_category ON royal_buyer_styles(public,category,price,id);
--> statement-breakpoint
CREATE INDEX royal_buyer_price ON royal_buyer_styles(public,price,id);
--> statement-breakpoint
CREATE INDEX royal_buyer_colour ON royal_buyer_styles(public,colour,id);
