// Optional server packaging. The storefront itself needs no preparation.
// Publish only this result to the server, never put server credentials in JS.
const fs = require("node:fs");
const path = require("node:path");
const browser = fs.existsSync(path.join(__dirname, "../js/products.js")) ? "js" : "dist/client/js";
const parts = [browser + "/postcodes.js", browser + "/products.js", browser + "/payments.js", "payments/reviews.mjs", "payments/desk.mjs", "payments/customers.mjs", "payments/commerce.mjs", "payments/locations.mjs", "payments/service.mjs", "payments/grievances.mjs", "payments/incidents.mjs", "payments/dispatch.mjs", "payments/buyer.mjs", "payments/worker.mjs"];
const source = parts.map(file => fs.readFileSync(path.join(__dirname, "..", file), "utf8")).join("\n");
// On asset-first hosts, keep these templates outside the public asset directory.
// The Worker supplies current stock and prevents caching of private page shells.
function pageTemplates(){
  const base=path.resolve(__dirname,browser==="js"?"..":"../templates");
  const store=require("../"+browser+"/products.js");
  const pages={};
  for(const p of store.products.filter(p=>p.verified)){
    const route=store.productInfo(p).path;
    if(!/^(products|sneakers)\/[a-z0-9-]+\/$/.test(route))throw Error("Invalid style path");
    pages["/"+route]=fs.readFileSync(path.join(base,route,"index.html"),"utf8");
  }
  // Route all top-level pages through the same security policy, including new ones.
  for(const file of fs.readdirSync(base).filter(f=>/^[a-z0-9-]+\.html$/.test(f)).sort()){
    const route=file==="index.html"?"/":"/"+file.slice(0,-5);
    pages[route]=fs.readFileSync(path.join(base,file),"utf8");
  }
  return "const hostedTemplates="+JSON.stringify(pages)+";\n";
}
if (require.main === module) process.stdout.write(pageTemplates()+source);
else module.exports = source;
