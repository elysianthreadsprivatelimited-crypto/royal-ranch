// Run node tools/stock-list.cjs after changing products. These are opening units.
// For available stock after reservations use Staff & stock on the live website.
const fs=require("node:fs");
const {products,inventoryFor,productInfo,marketer,specifications,highlights}=require("../js/products.js");
const rows=[["SKU","Style","Product","Category","Collection","Colour","Size","Description of first colour","Opening stock","List price INR","Discount percent","Selling price INR","Return window days","Exchange","Pay on delivery","Product URL","Features","Specifications","Highlights","Marketed by","Manufacturer details"]];
for(const p of products)for(const v of inventoryFor(p)){
  rows.push([v.sku,"RR-"+p.id,p.name,p.category,p.collection,v.colour,v.size,p.description,v.units,p.originalPrice??"Review",p.discountPercent,p.price,7,"No","No",productInfo(p).url+"?sku="+v.sku,p.features.join(", "),specifications(p).slice(-2).map(a=>a.join(" ")).join(" / "),highlights(p)[1],marketer,"Request product label"]);
}
const csv=rows.map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(",")).join("\n");
fs.writeFileSync(__dirname+"/../catalogue/Royal-Ranch-"+(rows.length-1)+".csv","\uFEFF"+csv+"\n");
