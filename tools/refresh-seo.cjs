// Optional publishing helper. The store works without running this script.
// After editing the catalogue, run 'node tools/refresh-seo.cjs' from the project.
// Uses only Node's built-in file functions. No packages or build step for hosting.
const fs = require("node:fs");
const path = require("node:path");
const { purchasePhoto, products, detailsHTML, highlightHTML, buyingTerms, productInfo, productPriceHTML, storeURL, seasons, seasonalGridHTML } = require("../js/products.js");
const {crumbs,buildFootwear}=require("./footwear.cjs");
const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
// Reserve the exact image ratio before the browser downloads a photograph.
// Read just the WebP header. We never re-encode an original to obtain its size.
function dimensions(src) {
  if(src==="images/royal-ranch-logo.svg")return [736,390];
  if(!src.endsWith(".webp"))return null;
  const header=Buffer.alloc(30),handle=fs.openSync(path.join(root,src),"r");
  try{fs.readSync(handle,header,0,30,0);}finally{fs.closeSync(handle);}
  const type=header.toString("ascii",12,16);
  if(type==="VP8X")return [1+header.readUIntLE(24,3),1+header.readUIntLE(27,3)];
  if(type==="VP8 ")return [header.readUInt16LE(26)&16383,header.readUInt16LE(28)&16383];
  if(type==="VP8L")return [1+(header.readUInt32LE(21)&16383),1+((header.readUInt32LE(21)>>14)&16383)];
  throw Error("Check WebP dimensions for "+src);
}
function reserveImages(contents){
  return contents.replace(/<img [^>]*>/g,tag=>{
    const src=tag.match(/\ssrc="([^"]+)"/)?.[1];
    if(!src||/\swidth=/.test(tag))return tag;
    const d=dimensions(src);
    return d?tag.replace(/>$/,` width="${d[0]}" height="${d[1]}">`):tag;
  });
}
const write=(name,contents)=>fs.writeFileSync(path.join(root,name),reserveImages(contents).replace(/[ \t]+$/gm,""));
const escape = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const money = n => "₹" + n.toLocaleString("en-IN");
const productTemplate = read("product.html");
const labels = {InStock: "In stock", OutOfStock: "Out of stock", PreOrder: "Available for pre-order"};
// Static fallback for the last verified inventory snapshot. Hosted HTML reads the ledger.
const unavailable=new Set(require("../catalogue/last-unavailable.json"));
const productURLs = [];
const ids = new Set();
// Preserve the previously approved printed MRPs. Validate new styles and image mapping at release.
const approved = require("../catalogue/approved-mrps.json");
const launchIds=new Set(require("../catalogue/launch-ids.json"));
for (const p of products) {
  if (!Number.isSafeInteger(p.id) || p.id < 1 || ids.has(p.id)) throw Error("Check product ID " + p.id);
  ids.add(p.id);
  if(p.verified && (p.originalPrice!==approved[p.id]?.mrp ||
    (!Number.isSafeInteger(p.originalPrice)||(!launchIds.has(p.id)&&p.originalPrice<49999)||p.originalPrice>90071992547409)))throw Error("Verify the printed MRP for "+p.id);
  if(p.verified && (p.discountPercent<5 || p.discountPercent>30 || p.colours.length!==1))throw Error("Review colour or discount on "+p.id);
  if(p.verified && approved[p.id] && approved[p.id].shade!==p.colours[0] && (p.image===approved[p.id].image||p.detailImage===approved[p.id].detail))throw Error("Supply matching photography for changed colour "+p.id);
  const previous=approved[p.id];
  if(previous && p.verified && previous.shade!==p.colours[0]){
    const old=[previous.image,previous.detail,previous.share,...(previous.gallery||[])];
    const next=[p.image,p.detailImage,p.shareImage,...(p.photos||[])];
    if(next.some(src=>old.includes(src)))throw Error("Replace every photograph and social card for "+p.id);
  }
  if (p.verified && !productInfo(p).verified) throw Error("Check price and availability on " + p.name);
  for (const image of [p.image,p.detailImage,p.shareImage,...(p.photos||[])].filter(Boolean)) {
    if (!fs.existsSync(path.join(root, image))) throw Error("Missing image " + image);
  }
}

// Give social crawlers finished HTML without requiring them to run scripts.
// Product pages use a base URL to resolve shop, image and stylesheet links.
for (const p of products) {
  const info = productInfo(p);
  const visibility = info.verified ? "index,follow,max-image-preview:large" : "noindex,follow";
  if (info.verified) productURLs.push(info.url);
  const tags = {
    description: info.description, robots: visibility,
    "og:title":info.title, "og:description":info.description, "og:url":info.url,
    "og:type":"product", "og:image":info.shareImage, "og:image:alt":info.alt,
    "twitter:card":"summary", "twitter:title":info.title, "twitter:description":info.description,
    "twitter:image":info.shareImage, "twitter:image:alt":info.alt
  };
  if(unavailable.has(p.id)&&info.schema.offers)info.schema.offers.availability="https://schema.org/OutOfStock";
  const schema = JSON.stringify(info.schema,null,2).replaceAll("<","\\u003c");
  if(p.photoApproval && (!purchasePhoto(p)||approved[p.id]?.shade!==p.photoApproval||JSON.stringify(p.photos)!==JSON.stringify(approved[p.id]?.gallery)))throw Error("Unapproved photograph or shade "+p.id);
  const status = !purchasePhoto(p)?"AI illustration · Preview only":info.verified ? unavailable.has(p.id)?"Out of stock":labels[p.availability] : "Sample design and price · For preview only";
  const firstView = `<div class="wrap page" id="product-view">
      <nav class="crumb"><a href="shop.html">Shop</a> / <a href="${p.category.toLowerCase()}.html">${escape(p.category)}</a> / ${escape(p.name)}</nav>
      <section class="product-main">
        <img src="${escape(p.detailImage)}" fetchpriority="high" alt="${escape(info.alt)}">
        <div class="product-info">
          <p class="eyebrow">${escape(p.collection)}</p>
          <h1>${escape(p.name)}</h1>
          <p class="price">${productPriceHTML(p)}</p>
          <h2 class="description-heading">Product description</h2>
          <p>${escape(p.description)}</p>
          ${highlightHTML(p,escape)}
          ${buyingTerms()}
          ${detailsHTML(p,escape)}
          <small class="sample-note">${status}</small>
          <small>${p.market?"Royal Ranch product photography":"AI illustration. Ask a stylist for photos of the actual piece."}</small>
          <p>Colour · ${escape(p.colours.join(", "))}</p>
          <p${purchasePhoto(p)?' id="select-product"':""}>Sizes · ${escape(p.sizes.join(", "))}</p>${purchasePhoto(p)?'<noscript><p>To choose a size online, enable JavaScript or <a href="contact.html?topic=product">contact our team</a> for help.</p></noscript>':""}
          <p>Reference RR-${p.id}</p>
          ${p.photos ? p.photos.slice(1).map((src,i)=>`<img loading="lazy" src="${escape(src)}" alt="${escape(info.alt)} · view ${i+2}">`).join("") : ""}
          ${purchasePhoto(p)?`<a class="btn" href="${info.path}#select-product">${unavailable.has(p.id)?"Request a size alert":"Buy now"}</a>`:'<a class="btn" href="contact.html?topic=product">Request photographs</a>'}
          <a class="text-link" href="contact.html?topic=product">Ask a stylist</a>
        </div>
      </section>
    </div>`;
  const page = productTemplate
    .replace("<head>", '<head>\n  <!-- Catalogue page. Edit js/products.js, then refresh the SEO files. -->')
    .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n  <base href="../../">')
    .replace(/<title>.*?<\/title>/, () => "<title>" + escape(info.title) + "</title>")
    .replace(/  <meta property="og:image:(type|width|height)"[^>]*>\n/g, "")
    .replace(/<meta (name|property)="([^"]+)" content="[^"]*">/g,
      (tag, attr, key) => Object.hasOwn(tags,key) ? `<meta ${attr}="${key}" content="${escape(tags[key])}">` : tag)
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${info.url}">`)
    .replace("</head>", () => `  <script id="product-schema" type="application/ld+json">\n${schema}\n  </script>\n  <script type="application/ld+json">${JSON.stringify(crumbs([[p.category,p.category.toLowerCase()+".html"],[p.name,info.path]]))}</script>\n</head>`)
    .replace('data-page="product"', `data-page="product" data-product-id="${p.id}"`)
    .replace('href="#content"', `href="${info.path}#content"`)
    .replace(/    <!-- The id in product\.html.*\n/, "")
    .replace(/<div class="wrap page" id="product-view">.*?<\/div>/, () => firstView);
  fs.mkdirSync(path.join(root,info.path),{recursive:true});
  write(info.path + "index.html",page);
}

// Include real links in the initial markup for visitors and search engines.
function fillGrid(file, id, list, season) {
  const renderCard = (p,i) => {
    const info = productInfo(p);
    const load = ["featured","boutique"].includes(id) || i > 3 ? ' loading="lazy"' : "";
    const price = info.verified
      ? productPriceHTML(p)
      : `<span data-nosnippet>${money(p.price)} · Sample</span>`;
    const buy = purchasePhoto(p) && info.verified && p.availability === "InStock" && p.sizes.length && p.colours.length
      ? `<a href="${info.path}#select-product" class="btn quick-buy" aria-label="Buy ${escape(p.name)} now">Buy now</a>`
      : "<small>AI illustration · Preview only</small>";
    return `        <article class="card"><a href="${info.path}">
          <div class="card-photo${p.styleCode ? " signed-photo" : ""}"><img src="${escape(p.image)}" alt="${escape(info.alt)}"${load} decoding="async"></div>
          ${p.styleCode ? `<small class="style-code">${p.category} · ${escape(p.styleCode)}</small>` : ""}<h3>${escape(p.name)}</h3>${price}
        </a>${buy}</article>`;
  };
  const entries = season ? seasonalGridHTML(list,renderCard,season) : list.map(renderCard).join("\n");
  const start = '<div class="product-grid" id="' + id + '">';
  const end = '<!-- end ' + id + ' -->';
  let html = read(file);
  const a = html.indexOf(start);
  const b = html.indexOf(end, a);
  if (a < 0) throw Error("Missing grid in " + file);
  const after = b < 0 ? a + start.length + "</div>".length : b + end.length;
  html = html.slice(0,a) + start + "\n" + entries + "\n      </div>" + end + html.slice(after);
  if (season) {
    const total = list.length;
    const count = total + (total === 1 ? " piece" : " pieces");
    html = html.replace(/<span id="results" role="status">[^<]*<\/span>/, `<span id="results" role="status">${count}</span>`);
  }
  write(file,html);
}
fillGrid("index.html","boutique",[148,160,172,196].map(id=>products.find(p=>p.id===id)));
fillGrid("index.html","featured",products.filter(p=>p.featured));
// Match the buyer API's featured order. Do not preload a different set of
// thumbnails or substitute unverified artwork when fewer than 24 are available.
const liveOrder=products.filter(p=>purchasePhoto(p)&&p.availability==="InStock"&&!unavailable.has(p.id))
  .sort((a,b)=>b.id-a.id);
fillGrid("shop.html","catalogue",liveOrder.slice(0,24));
const shopOrder=[...products].sort((a,b)=>Number(purchasePhoto(b))-Number(purchasePhoto(a)) || (a.market?13:a.id>=148?(a.id-148)%12:12)-(b.market?13:b.id>=148?(b.id-148)%12:12));
for (const [key, season] of Object.entries(seasons)) {
  if (new Set(season.ids).size !== season.ids.length || season.items.length !== season.ids.length) {
    throw Error("Please check for missing or repeated product IDs in " + season.name);
  }
  fillGrid(key+".html","catalogue",season.items,key);
}
for (const category of ["Men","Women","Kids","Footwear","Accessories"]) {
  fillGrid(category.toLowerCase()+".html","catalogue",shopOrder.filter(p=>p.category===category));
}

// A stable, crawlable directory. Filters are generated from verified stock.
const {styleGroup}=require("../js/products.js");
const departments=[
  ["Women","images/boutique/rr-148.webp","Avni emerald pleated midi dress"],
  ["Men","images/boutique/rr-160.webp","Adil teal asymmetric kurta"],
  ["Footwear","images/footwear/38414706-0.webp","Terrace black and white high-top sneaker"],
  ["Accessories","images/boutique/rr-196.webp","Iris emerald pleated clutch"],
  ["Kids","images/boutique/rr-172.webp","Daisy blue day dress with white flowers"]
];
const sections=departments.map(([name,image,alt],index)=>{
  const styles=products.filter(p=>p.category===name && p.verified);
  const groups=[...new Set(styles.map(styleGroup))].sort();
  const url=name.toLowerCase()+".html";
  return `<section class="rr-wardrobe" id="${name.toLowerCase()}"><div class="rr-cover"><img loading="lazy" decoding="async" alt="${alt}" src="${image}"></div><div>
    <p class="eyebrow">0${index+1} / ${styles.length} styles</p><h2><a href="${url}">${name}</a></h2><nav aria-label="${name} styles">
    ${groups.map(group=>`<a href="${url}?group=${encodeURIComponent(group)}">${escape(group)}<span>${styles.filter(p=>styleGroup(p)===group).length}</span></a>`).join("\n")}
    </nav></div></section>`;
});
write("collections.html",read("collections.html").replace(/<!-- directory -->[\s\S]*?<!-- end directory -->/,()=>
  "<!-- directory -->\n"+sections.join("\n")+"\n<!-- end directory -->"));


// Build the sitemap from the canonical URLs of public pages only.
const enquiries=buildFootwear();
const publicPages = [];
for (const name of fs.readdirSync(root).filter(name=>name.endsWith(".html")).sort()) {
  const html = read(name);
  if (html.includes('name="robots" content="noindex')) continue;
  const url = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!url || !url.startsWith(storeURL)) throw Error("Check the canonical URL in " + name);
  publicPages.push(url);
}
const urls = [...publicPages.sort(), ...productURLs,...enquiries];
const entries = urls.map(url => "  <url><loc>" + escape(url) + "</loc></url>").join("\n");
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`);
write("robots.txt", "User-agent: *\nAllow: /\n\nSitemap: " + storeURL + "sitemap.xml\n");
console.log(products.length + " product pages, " + products.filter(purchasePhoto).length + " photographed listings, " + urls.length + " sitemap URLs.");

// Cover handwritten pages as well as pages generated above.
for(const name of fs.readdirSync(root).filter(n=>n.endsWith(".html"))){
  const raw=read(name);
  if(reserveImages(raw)!==raw)write(name,raw);
}
