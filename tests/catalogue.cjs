// Exercise the same inventory rules used by the browser and the payment worker.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,fs.existsSync(__dirname+"/../index.html")?"..":"../dist/client");
const read=file=>fs.readFileSync(fs.existsSync(path.join(root,file))?path.join(root,file):path.join(__dirname,"../templates",file),"utf8");
const catalog=require(path.join(root,"js/products.js"));
const {products,productInfo,inventoryFor}=catalog;
const logic=read("js/products.js")+"\n"+read("js/payments.js");
const payment=vm.runInNewContext(logic+"\n({canOrder,bagTotals,paymentPlan})");

test("Each SKU has a description, a valid price, valid stock and an individual quantity limit",()=>{
  const codes=new Set();
  for(const p of products){
    assert.ok(p.description.trim() && p.originalPrice>=32999 && p.originalPrice<=99054999 && p.colours.length===1);
    const markup=read(productInfo(p).path+"index.html");
    assert.match(markup,/Product description/);
    assert.match(markup,/Pay on Delivery is not available for any product\./);
    assert.match(markup,/Easy returns are available within 7 days of delivery\./);
    assert.match(markup,/Exchanges are not available\./);
    assert.ok(markup.includes(catalog.buyingTerms()));
    assert.doesNotMatch(markup,/aggregateRating|Simulated star/);
    for(const v of inventoryFor(p)){
      assert.ok(Number.isInteger(v.units) && v.units>=1 && v.units<=5);
      assert.ok(!codes.has(v.sku));
      codes.add(v.sku);
      const item={id:p.id,colour:v.colour,size:v.size,qty:v.units};
      assert.equal(payment.canOrder([item],products),catalog.purchasePhoto(p));
      assert.ok(!payment.canOrder([{...item,qty:v.units+1}],products));
      assert.ok(!payment.canOrder([item,item],products));
      const {total}=payment.bagTotals([item],"ROYAL10",products);
      assert.ok(total>=p.couponFloor*v.units);
      assert.equal(payment.paymentPlan(total,"cod"),null);
    }
  }
  assert.equal(codes.size,1081);
});

test("Explore, drawer and footer link the same accounts and profiles. Chat stays local",()=>{
  const nodes={}, find=id=>nodes[id]??={setAttribute(){},querySelector:find,showModal(){}};
  const document={querySelector:find,querySelectorAll:()=>[],body:{dataset:{page:"explore"}},addEventListener(){}};
  const app=vm.runInNewContext(logic+"\n"+read("js/main.js").split("\nnavigation();")[0]+
    "\nnavigation();footer();({shopAnswer,STORE,availableUnits,stockMessage})",{document,location:{protocol:"https:",search:""},window:{},URLSearchParams});
  find("#menu").onclick();
  const links=["account.html","admin.html#portal","investors.html","franchise.html",...Object.values(app.STORE.social)];
  assert.equal(links.length,12);
  for(const page of [read("explore.html"),find("#dialog").innerHTML,find("#footer").innerHTML]){
    assert.doesNotMatch(page,/href="admin.html(#staff)?"/);
    for(const link of links)assert.ok(page.includes('href="'+link+'"'),link);
    assert.ok(page.match(/noopener noreferrer/g).length>=4);
  }
  const submit={}, note={}, form={elements:{size:{value:"S"},colour:{value:"Ivory"}},querySelectorAll:()=>[submit]};
  const style=products.find(item=>item.id===103);
  app.availableUnits.set("RR-103-01-02",0);
  app.stockMessage(style,form,note);
  assert.ok(submit.disabled);
  assert.match(note.textContent,/Sold out/);
  form.elements.size.value="M";
  app.stockMessage(style,form,note);
  assert.ok(submit.disabled,"A size change cannot enable an illustrated piece");
  assert.match(app.shopAnswer("Returns"),/7 days/);
  for (const item of products) {
    const answer=app.shopAnswer("This item",item);
    assert.ok(answer.includes(item.name.replaceAll("&","&amp;").replaceAll("'","&#39;")));
    assert.ok(answer.includes("₹") && answer.includes("Sizes") && answer.includes("Colours"));
  }
  assert.match(app.shopAnswer("Staff login"),/private management/);
  assert.match(app.shopAnswer("Instagram"),/explore.html#profiles-title/);
  assert.match(app.shopAnswer("Pay on delivery"),/unavailable/);
  assert.match(app.shopAnswer("RR-103-01-02"),/rr-103/);
  assert.match(app.shopAnswer("discount"),/ROYAL10/);
  assert.doesNotMatch(app.shopAnswer("<script>"),/<script>/);
});

test("Each new listing has an illustrated product, approval, merchant information and a valid price",()=>{
  const launch=products.filter(p=>p.id>=148 && p.id<=207);
  assert.equal(new Set(launch.map(p=>p.image)).size,60);
  assert.equal(new Set(products.map(p=>p.name)).size,242);
  for(const p of products){
    const detail=read(productInfo(p).path+"index.html");
    for(const heading of ["Specifications","Features","Key product highlights","Product information","Marketed by","Elysian Threads Private Limited"])assert.ok(detail.includes(heading));
    assert.ok(!productInfo(p).schema.manufacturer);
    assert.ok(p.features.length>=2);
    if(p.id>=148 && p.id<=207)assert.equal(p.originalPrice,32999);
  }
});

test("Style pages show one colour and use the correct image and stock link",()=>{
  const rows=catalog.womensSelection().flatMap(p=>inventoryFor(p).map(v=>({...v,p})));
  assert.equal(new Set(rows.map(r=>r.p.id)).size,48);
  assert.equal(new Set(rows.map(r=>r.sku)).size,rows.length);
  assert.equal(catalog.womensFootwear().length,16);
  const document={querySelector(){},querySelectorAll(){return []},body:{dataset:{}},addEventListener(){}};
  const app=vm.runInNewContext(logic+"\n"+read("js/main.js").split("\nnavigation();")[0]+
    "\n({card,itemImage,razorSteps,selectionLink,updatePreview})",{document,location:{href:"https://royalranchluxury.shop/women?view=selection",protocol:"https:",search:""},window:{},URLSearchParams});
  for(const r of rows){
    assert.ok(r.units>0 && r.p.category==="Women");
    const markup=app.card(r.p,r);
    assert.ok(markup.includes("?sku="+r.sku) && markup.includes('data-shade="'+r.colour+'"') && markup.includes('data-fit="'+r.size+'"'));
  }
  for(const p of products)for(const colour of p.colours){
    const photo=app.itemImage(p,false,colour);
    assert.ok(photo.includes(p.image) && photo.includes('data-colour="'+colour+'"'));
    assert.ok(app.itemImage(p,true,colour).includes(p.detailImage));
    assert.ok(!photo.includes("shade-preview"));
  }
  assert.equal(catalog.sneakers.length,35);
  assert.equal(new Set(catalog.sneakers.map(p=>p.id)).size,35);
  for (const p of catalog.sneakers){
    const html=read(p.path+"index.html");
    const state=JSON.parse(html.match(/<script id="product-schema"[^>]*>([\s\S]*?)<\/script>/)[1]).offers.availability;
    assert.ok(html.includes(state.endsWith("OutOfStock")?"Request a size alert":"Buy now") && app.card(p).includes(`data-buy="${p.id}"`));
    assert.ok(p.photos.every(f=>html.includes(f)) && p.originalPrice>=32999 && p.originalPrice<=99054999);
    for(const size of p.sizes){assert.ok(payment.canOrder([{id:p.id,qty:1,size,colour:p.colours[0]}],products));assert.ok(!payment.canOrder([{id:p.id,qty:2,size,colour:p.colours[0]}],products));}
    assert.ok(app.card(p).includes(p.path));
  }
  const link="https://razorpay.me/@royalranchluxury";
  const bank={name:"Sample bank",account:"00000000000",paymentPage:link};
  assert.throws(()=>app.razorSteps({beneficiary:bank}));
  assert.throws(()=>app.razorSteps({beneficiary:{...bank,paymentPage:link+"-other"},now:10000}));
  const order=app.razorSteps({beneficiary:bank,now:10000,reference:"private"});
  assert.ok(order.includes('href="'+link+'"') && order.includes("₹100") && order.includes("Awaiting"));
  assert.ok(!order.includes(bank.account));
});

test("Merchant feed uses reserved stock and gives every listing a direct style and size link",async()=>{
  const source=require("../tools/payment-server.cjs");
  const worker=(await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"))).default;
  const DB={prepare(){return{bind:()=>({all:async()=>({results:[{sku:"RR-40839993-01-01",units:10}]})})}}};
  const response=await worker.fetch(new Request("https://royalranchluxury.shop/catalogue.xml"),{DB});
  assert.equal(response.status,200);
  const xml=await response.text();
  assert.equal((xml.match(/<item>/g)||[]).length,products.filter(catalog.purchasePhoto).reduce((n,p)=>n+p.sizes.length,0));
  assert.ok(xml.includes("<g:additional_image_link>") && xml.includes("<g:size_system>UK</g:size_system>"));
  assert.ok(xml.split("</item>")[0].includes("out_of_stock"));
  for (const p of products){
    const variant=inventoryFor(p)[0];
    assert.equal(xml.includes(productInfo(p).url+"?sku="+variant.sku),catalog.purchasePhoto(p));
  }
  assert.ok(!xml.includes("bank")||!xml.includes("beneficiary"));
});

test("Every verified style has a working directory filter and a complete gallery",()=>{
  const directory=read("collections.html");
  const groups=new Set();
  for(const p of products){
    const group=catalog.styleGroup(p);
    const target=p.category.toLowerCase()+".html?group="+encodeURIComponent(group);
    groups.add(target);
    assert.ok(directory.includes('href="'+target+'"'),target);
    assert.ok([p.detailImage,p.image,p.shareImage,...(p.photos||[])].every(f=>fs.existsSync(path.join(root,f))));
  }
  assert.equal(groups.size,(directory.match(/html\?group=/g)||[]).length);
});

test("Seasonal calendar changes themes without changing selling prices",()=>{
  const code=read("js/main.js");
  const choose=vm.runInNewContext(code.slice(code.indexOf("function seasonalEdit"),code.indexOf("function setSeason"))+";seasonalEdit");
  for(const [day,theme] of [["01-14","ivory"],["02-01","berry"],["06-20","ivory"],["08-05","royal"],["11-04","jade"],["12-27","onyx"]]){
    const [,palette,url]=choose("2027-"+day);
    assert.equal(theme,palette);
    assert.match(read(url.split("?")[0]),/<!doctype html>/i);
  }
});

test("Search markup follows the last reservation, releases and unavailable inventory reads",async()=>{
 const source=require("../tools/payment-server.cjs");
 const worker=(await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"))).default;
 const p=catalog.sneakers.find(p=>p.id===40833355),v=inventoryFor(p)[0];
 const html=read(p.path+"index.html");
 const ASSETS={fetch:()=>new Response(html,{headers:{"content-type":"text/html","etag":"old"}})};
 async function preview(held){
   const DB={prepare(){if(held===null)throw Error("unavailable");return {bind:()=>({all:()=>({results:[{sku:v.sku,units:held}]})})}}};
   const res=await worker.fetch(new Request(productInfo(p).url),{ASSETS,DB});
   assert.equal(res.headers.get("cache-control"),"no-store");
   const content=await res.text();
   return [content,JSON.parse(content.match(/<script id="product-schema" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]).offers.availability];
 }
 const [sold,a]=await preview(v.units);
 assert.match(sold,/Request a size alert/);assert.equal(a,"https://schema.org/OutOfStock");
 const [back,b]=await preview(0);
 assert.match(back,/>Buy now</);assert.equal(b,"https://schema.org/InStock");
 const [unknown,c]=await preview(null);assert.equal(c,undefined);assert.match(unknown,/Check size availability/);
});

test("Compiled storefront renders stock and private pages before static hosting",async()=>{
 const {execFileSync}=require("node:child_process");
 const built=execFileSync(process.execPath,[path.resolve(__dirname,"../tools/payment-server.cjs")],{maxBuffer:6*1024*1024});
 const worker=(await import("data:text/javascript;base64,"+built.toString("base64"))).default;
 const get=(name,method="GET")=>worker.fetch(new Request("https://royalranchluxury.shop/"+name,{method}),{
   DB:{prepare:()=>({bind:()=>({all:()=>({results:[]})})})},
   ASSETS:{fetch(){throw Error("This page must reach the server first.");}}
 });
 const base=fs.existsSync(path.join(root,"index.html"))?root:path.join(__dirname,"../templates");
 const files=fs.readdirSync(base).filter(f=>f.endsWith(".html"));
 assert.ok(files.length>=43);
 for(const file of files){
   const route=file==="index.html"?"":file.slice(0,-5);
   const r=await get(route);
   assert.equal(r.status,200);assert.equal(r.headers.get("x-content-type-options"),"nosniff");
   assert.match(r.headers.get("strict-transport-security"),/max-age/);
   assert.match(r.headers.get("content-security-policy"),/object-src 'none'/);
   assert.equal(await r.text(),read(file));
   const alias=await get(file+"?ref=1");assert.equal(alias.status,308);
   assert.equal(alias.headers.get("location"),"https://royalranchluxury.shop/"+route+"?ref=1");
 }
 const help=await get("grievance");
 assert.equal(help.headers.get("cache-control"),"no-store");
 assert.match(help.headers.get("content-security-policy"),/form-action 'self'/);
 assert.equal(help.headers.get("referrer-policy"),"no-referrer");
 for(const name of ["admin","account","pay","tracking","cart","review-admin","checkout"]){
   const r=await get(name);
   assert.equal(r.status,200);
   assert.equal(r.headers.get("cache-control"),"no-store");
   assert.match(r.headers.get("x-robots-tag"),/noindex/);
   assert.match(r.headers.get("content-security-policy"),/script-src-attr 'none'/);
   assert.match(await r.text(),/<meta name="robots" content="noindex/);
   assert.equal((await get(name+".html?ref=1")).headers.get("location"),"https://royalranchluxury.shop/"+name+"?ref=1");
 }
 for(const item of products){
   const route=productInfo(item).path;
   const r=await get(route);
   assert.equal(r.status,200);
   assert.equal(r.headers.get("cache-control"),"no-store");
   const doc=await r.text();
   assert.ok(doc.includes(productInfo(item).url));
   if(catalog.purchasePhoto(item))assert.match(doc,/schema.org\/InStock/);
   else {assert.doesNotMatch(doc,/schema.org\/InStock|>Buy now</);assert.match(doc,/Preview only/);}
 }
 assert.equal((await get("products/rr-1/","HEAD")).status,200);
 assert.equal((await get("checkout","POST")).status,405);
});

test("Owner intake checks supplier CSVs locally, rejects shade conflicts and separates sizes",()=>{
  const desk=read("js/desk.js");
  const parse=desk.slice(desk.indexOf("  function importCSV("),desk.indexOf("  function exportListing("));
  const {supplierIntake,importCSV}=vm.runInNewContext(logic+"\n"+read("js/intake.js")+"\n"+parse+"\n({supplierIntake,importCSV})");
  const {inspect,columns}=supplierIntake;
  const a='SAMPLE,SAMPLE-M,"Name, example",Women,Ivory,M,1,49999,10,Demo,Demo,Demo,front.webp,side.webp,supplier,yes';
  const b=a.replace("SAMPLE-M","SAMPLE-L").replace(",M,",",L,");
  const check=(...rows)=>inspect(importCSV([columns.join(","),...rows].join("\r\n")),products);
  assert.equal(check(a,b).problems,0);
  assert.equal(check(a,b).styles,1);
  for(const bad of [a,b.replace("Ivory","Red"),b.replace("side.webp","front.webp"),b.replace("49999","20000"),b.replace("yes","no"),b.replace("supplier","ai"),b.replace("front.webp","../front.webp")]){
    assert.ok(check(a,bad).problems);
  }
  assert.equal(check(a.replace("SAMPLE,","RR-1,")).problems,1);
  assert.ok(read("admin.html").includes('src="js/intake.js"'));
});
