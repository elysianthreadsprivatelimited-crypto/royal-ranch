// Optional server packaging. The storefront itself needs no preparation.
// Publish only this result to the server, never put server credentials in JS.
const fs = require("node:fs");
const path = require("node:path");
const browser = fs.existsSync(path.join(__dirname, "../js/products.js")) ? "js" : "dist/client/js";
const parts = [browser + "/postcodes.js", browser + "/products.js", browser + "/payments.js", "payments/reviews.mjs", "payments/desk.mjs", "payments/customers.mjs", "payments/commerce.mjs", "payments/locations.mjs", "payments/service.mjs", "payments/worker.mjs"];
const source = parts.map(file => fs.readFileSync(path.join(__dirname, "..", file), "utf8")).join("\n");
if (require.main === module) process.stdout.write(source);
else module.exports = source;
