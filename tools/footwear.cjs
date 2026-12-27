// Build accessible, linkable pages for enquiries. Marketplace stock is separate.
const fs=require("node:fs"),path=require("node:path");
const {sneakers,womensFootwear,storeURL,buyingTerms,productInfo}=require("../js/products.js");
const root=path.join(__dirname,"..");
const template=fs.readFileSync(path.join(root,"product.html"),"utf8");
const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;");
const json=x=>JSON.stringify(x).replaceAll("<","\\u003c");
const money=n=>"₹"+n.toLocaleString("en-IN");
function crumbs(trail) {
  return {"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[["Home",""],...trail].map(([name,href],i)=>({"@type":"ListItem",position:i+1,name,item:storeURL+href.replace(/\.html$/,"")}))};
}
function page({route,title,description,cover,alt,main,trail,product,kind}) {
  const url=storeURL+route.replace(/\.html$/,"");
  const tags={description,robots:"index,follow,max-image-preview:large","og:type":product?"product":"website","og:url":url};
  for(const key of ["og:","twitter:"])Object.assign(tags,{[key+"title"]:title,[key+"description"]:description,[key+"image"]:storeURL+cover,[key+"image:alt"]:alt});
  const html=template.replace('<meta charset="utf-8">','<meta charset="utf-8">'+(product?'\n  <base href="../../">':''))
    .replace(/<title>.*?<\/title>/,()=>"<title>"+esc(title)+"</title>")
    .replace(/  <meta property="og:image:(type|width|height)"[^>]*>\n/g,"")
    .replace(/<meta (name|property)="([^"]+)" content="[^"]*">/g,(m,a,k)=>k in tags?`<meta ${a}="${k}" content="${esc(tags[k])}">`:m)
    .replace(/<link rel="canonical"[^>]*>/,`<link rel="canonical" href="${url}">`)
    .replace("</head>",()=>[crumbs(trail),product].filter(Boolean).map(x=>`<script type="application/ld+json">${json(x)}</script>`).join("\n")+"\n</head>")
    .replace('data-page="product"',`data-page="${kind}"`).replace('href="#content"',`href="${route}#content"`)
    .replace(/<main id="content">[\s\S]*?<\/main>/,()=>`<main id="content" class="page wrap">${main}</main>`);
  const f=path.join(root,route,product?"index.html":"");
  fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,html);
}
function buildFootwear(){
  const landing="mens-sneakers.html";
  for(const p of sneakers) {
    const c=p.colours[0],name=p.name,alt=`Royal Ranch ${name} in ${c}`,url=storeURL+p.path;
    const product={"@context":"https://schema.org","@type":"Product",url,name,sku:p.styleCode,color:c,category:"Men's footwear",brand:{"@type":"Brand",name:"Royal Ranch"},image:p.photos.map(f=>storeURL+f),description:p.description,material:p.specs.Upper};
    const message=`Hello Royal Ranch, please confirm the size, stock and price of ${name}, ${c} (${p.styleCode}). ${url}`;
    const main=`<nav class="crumb"><a href="footwear.html">Footwear</a> / <a href="${landing}">Men’s sneakers</a> / ${esc(name)}</nav>
    <section class="product-main sneaker-detail">
      <div class="shoe-gallery">
        <button type="button" class="zoom" aria-label="Enlarge product photograph"><img width="1080" height="1440" src="${p.photos[0]}" alt="${esc(alt)}" fetchpriority="high"><span>+</span></button>
        <div class="gallery-rail">${p.photos.map((f,i)=>`<a href="${f}" aria-label="Show photo ${i+1}" aria-current="${i===0}"><img src="${f}" loading="lazy" width="1080" height="1440" alt="${esc(alt)}, view ${i+1}"></a>`).join("")}</div>
      </div>
      <div class="product-info">
        <p class="eyebrow">${p.tier} · ${p.styleCode}</p><h1>${esc(name)}</h1>
        <p class="price">${money(p.price)} <small>Royal Ranch price</small></p><p>Colour · ${esc(c)}</p>
        <p>${esc(p.description)}</p><h2 class="description-heading">Key product highlights</h2><p>${esc(p.features.join(" · "))}</p>
        <div class="enquire"><strong>Check availability</strong><p>Send your India / UK size to our team. We’ll confirm the fit and stock before you order.</p>
        <a href="https://wa.me/919973010775?text=${encodeURIComponent(message)}" class="btn" target="_blank" rel="noopener noreferrer">Enquire on WhatsApp</a>
        <button class="text-link" data-save="${p.id}" type="button" aria-pressed="false">Save to wishlist</button></div>
        <a href="${esc(p.market)}" class="text-link" target="_blank" rel="noopener noreferrer">View on Myntra ↗</a>
        <p><small>Myntra prices, availability and return terms may differ.</small></p>
        <div class="piece-details">
        <details open><summary>Specifications</summary><dl>${Object.entries(p.specs).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl></details>
        <details><summary>Royal Ranch orders</summary>${buyingTerms()}<p>Marketed by Elysian Threads Private Limited</p></details></div>
      </div></section>
      <p class="centre"><a href="mens-sneakers.html" class="text-link">Explore all men’s sneakers</a></p>`;
    page({route:p.path,kind:"sneaker",title:`${name} in ${c} | Royal Ranch India`,description:p.description,cover:p.photos[0],alt,main,trail:[["Men’s sneakers",landing],[name,p.path]],product});
  }
  for(const women of [true,false]){
    const title=women?"Women’s footwear":"Men’s sneakers", list=women?womensFootwear():sneakers;
    const route=women?"womens-footwear.html":landing;
    const intro=women?"From embroidered juttis to ankle boots, explore heels, flats and trainers in India and UK sizes.":"Explore the Royal Ranch sneaker collection, from colour-blocked low profiles to contrast high-tops. Enquire for sizes and availability.";
    const hero=women?list.find(p=>p.id===184):list.find(p=>p.id===38414706);
    const main=`<nav class="crumb"><a href="shop.html">Shop</a> / <a href="footwear.html">Footwear</a> / ${title}</nav>
      <header class="shoe-intro"><div><p class="eyebrow">The footwear edit</p><h1>${title}</h1><p>${intro}</p>
      <a href="${women?landing:"womens-footwear.html"}" class="text-link">${women?"Men’s sneakers":"Women’s footwear"}</a></div>
      <img src="${women?hero.detailImage:hero.photos[0]}" alt="${esc(hero.name)} in ${hero.colours[0]}" fetchpriority="high"></header>
      <div class="shoe-tools"><input type="search" id="edit-query" aria-label="Search this edit" placeholder="Search this edit"><select id="edit-shade" aria-label="Colour"><option value="">All colours</option></select>
      <select id="edit-sort" aria-label="Sort by"><option value="">Featured</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option></select>
      <span id="edit-count" role="status">${list.length} styles</span></div>
      <div class="product-grid" id="catalogue">${list.map(p=>`<article class="card"><a href="${p.path||productInfo(p).path}"><div class="card-photo"><img loading="lazy" src="${p.image}" alt="${esc(p.name)} in ${esc(p.colours[0])}"></div><h3>${esc(p.name)}</h3>${money(p.price)} · ${women?"View sizes":"Enquire"}</a></article>`).join("")}</div>`;
    page({route,title:title+" | Royal Ranch India",description:intro,main,kind:women?"women-shoes":"men-shoes",trail:[[title,route]],alt:hero.name+" in "+hero.colours[0],cover:women?hero.shareImage:hero.photos[0]});
  }
  return sneakers.map(p=>storeURL+p.path);
}
module.exports={crumbs,buildFootwear};
