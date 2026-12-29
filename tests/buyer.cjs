// Read-only buyer portal regression tests. All counts and styles are private fixtures.
const {test,after}=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {DatabaseSync}=require("node:sqlite");
const db=new DatabaseSync(":memory:");
const file=n=>path.resolve(__dirname,"..",n);
const read=n=>fs.readFileSync(file(n),"utf8");
const client=fs.existsSync(file("js/buyer.js"))?"":"dist/client/";
for(const {tag} of JSON.parse(read("payments/meta/_journal.json")).entries)db.exec(read("payments/"+tag+".sql"));
after(()=>db.close());
const DB={prepare(q){
  const s=db.prepare(q),bind=(...args)=>({first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})});
  return {...bind(),bind};
}};
const source=require("../tools/payment-server.cjs");
const worker=import("data:text/javascript;base64,"+Buffer.from(source).toString("base64")).then(m=>m.default);
const {products,purchasePhoto,inventoryFor}=require(file(client+"js/products.js"));
const live=products.filter(purchasePhoto);
async function get(route,status=200){
  const result=await(await worker).fetch(new Request("https://shop.example/api/"+route),{DB});
  assert.equal(result.status,status,route);
  assert.equal(result.headers.get("cache-control"),"no-store");
  return result.json();
}
const page=query=>get("catalogue?"+query);
test("Two pages contain only the confirmed photographed styles and every stocked size",async()=>{
  const a=await page(""),b=await page("page=2");
  assert.equal(a.total,live.length);
  assert.equal(a.ids.length,24);
  assert.deepEqual([...a.ids,...b.ids].sort(),live.map(p=>p.id).sort());
  assert.equal(Object.keys({...a.stock,...b.stock}).length,live.flatMap(inventoryFor).length);
  assert.equal((await page("page=9000")).total,live.length);
  assert.deepEqual((await page("page=9000")).ids,[]);
  await get("catalogue?min=22&max=11",400);
  await get("catalogue?sort=invalid",400);
  assert.equal((await page("q=nonexistentfixture")).total,0);
});
test("Scoped availability, colour, price, name, discount and size use the live selling options",async()=>{
  const index=id=>live.find(p=>p.id===id);
  const q=await page("category=Footwear&size=6&sort=low");
  assert.ok(q.ids.length);
  assert.ok(q.ids.every((id,i)=>index(id).sizes.includes("6")&&(!i||index(q.ids[i-1]).price<=index(id).price)));
  const p=index(q.ids[0]),v=inventoryFor(p)[0];
  assert.deepEqual((await page("q="+v.sku)).ids,[p.id]);
  assert.ok((await page("colour="+encodeURIComponent(v.colour)+"&max="+p.price)).ids.includes(p.id));
  const small=await get("commerce/availability?ids="+p.id);
  assert.deepEqual(small.inventory,(await get("payments/inventory?id="+p.id)).stock);
  assert.equal(Object.keys(small.inventory).length,p.sizes.length);
  for(const key of ["high","name","saving"]){
    const list=(await page("sort="+key)).ids.map(index);
    assert.ok(list.every((p,i)=>!i||(key==="name"?p.name.toLowerCase()>=list[i-1].name.toLowerCase():
      key==="high"?p.price<=list[i-1].price:p.discountPercent<=list[i-1].discountPercent)));
  }
});
test("A last-unit count removes the matching size from search without hiding other sizes",async()=>{
  const p=live.find(p=>p.sizes.length>1),v=inventoryFor(p)[0],key="q="+v.sku;
  db.exec("SAVEPOINT qty");
  try{
    db.prepare("INSERT INTO royal_counts (sku,delta,before_count,after_count,reason,actor) VALUES (?,?,?,0,'local only','fixture')").run(v.sku,-v.units,v.units);
    assert.deepEqual((await page(key+"&size="+v.size)).ids,[]);
    assert.equal((await page(key)).stock[v.sku],0);
    assert.equal((await get("commerce/availability?ids="+p.id)).inventory[v.sku],0);
  }finally{db.exec("ROLLBACK TO qty; RELEASE qty");}
  assert.deepEqual((await page(key+"&size="+v.size)).ids,[p.id]);
});
function insert(id,publish=1){
  const folder="images/catalogue/"+id+"/";
  const v=[{sku:"RR-"+id+"-01-01",size:"M",units:1}];
  const x={image:folder+"tile.webp",photos:[folder+"front.webp",folder+"side.webp"],photoApproval:"Ivory",
    features:["Test"],description:"Fixture",specifications:"Local only",privateNote:"must stay private"};
  db.prepare("INSERT INTO royal_buyer_styles VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)").run(id,"sample-"+id,"Women","Ivory","Fixture "+id,"fixture "+id,50000,45000,10,JSON.stringify(v),JSON.stringify(x),publish,publish);
}
test("New releases require both approvals, return no private fields and hydrate a deep link",async()=>{
  db.exec("SAVEPOINT receipt");
  try{
    insert(90000001);insert(90000002,0);
    const r=await page("category=Women&size=M");
    assert.deepEqual(r.ids,[90000001]);
    assert.equal(r.items[0].price,45000);
    assert.equal(r.items[0].originalPrice,50000);
    assert.equal(r.items[0].path,"product?id=90000001");
    assert.equal(JSON.stringify(r).includes("privateNote"),false);
    assert.deepEqual((await page("ids=90000001,90000002")).items,r.items);
    assert.deepEqual((await get("payments/inventory?id=90000001")).stock,r.stock);
    assert.deepEqual((await get("commerce/availability?ids=90000001")).inventory,r.stock);
    assert.equal(products.some(p=>p.id===90000001),false);
  }finally{db.exec("ROLLBACK TO receipt; RELEASE receipt");}
});


test("Buyer controls render orders, pagination, saved URL state, empty results and retry",async()=>{
  // Small DOM boundary for the real browser functions. No real checkout or network.
  const nodes={},inputs={},lookup=k=>nodes[k]??={classList:{add(){}},firstElementChild:{insertAdjacentHTML(){}},hidden:true,innerHTML:"",value:"",
    querySelector:lookup,querySelectorAll:()=>[],scrollIntoView(){},focus(){},setAttribute(){},removeAttribute(){},
    replaceChildren(){this.innerHTML="";}};
  const root=lookup("#buyer-shop"),form=lookup("#buyer-form");
  form.elements={namedItem:k=>inputs[k]??={value:""}};
  form.checkValidity=()=>true;
  const location=new URL("https://shop.example/shop?size=6&sort=high");
  const update=(_,title,url)=>{location.href=String(url);};
  const history={replaceState:update,pushState:update};
  const document={body:{dataset:{page:"shop"}},querySelector:lookup,querySelectorAll:()=>[],addEventListener(){}};
  let fail=false;
  const env=vm.createContext({URL,URLSearchParams,window:{addEventListener(){}},history,document,location,
    setTimeout,clearTimeout,AbortController,setInterval(){},fetch:async route=>{
      if(fail)return {ok:false};
      return (await worker).fetch(new Request("https://shop.example"+route),{DB});
    }});
  const source=["products","buyer","main"].map(f=>read(client+"js/"+f+".js").split("\nnavigation();")[0]).join("\n");
  vm.runInContext(source+"\nif(useBuyerPortal())openBuyerShop();",env);
  const settle=()=>new Promise(r=>setImmediate(r));
  await settle();
  const grid=lookup("#catalogue"),pager=lookup("#buyer-pages");
  assert.match(root.innerHTML,/Shop the/);
  assert.match(lookup("#results").textContent,/1–24 of 35 styles in stock/);
  assert.equal((grid.innerHTML.match(/data-buy="/g)||[]).length,24);
  assert.equal((grid.innerHTML.match(/data-bag-first=/g)||[]).length,24);
  assert.equal((grid.innerHTML.match(/data-fit="6"/g)||[]).length,72);
  assert.doesNotMatch(grid.innerHTML,/undefined|illustration/i);
  pager.onclick({target:{closest:()=>({dataset:{turn:"2"}})}});
  await settle();
  assert.equal(location.searchParams.get("page"),"2");
  assert.equal((grid.innerHTML.match(/data-buy="/g)||[]).length,11);
  const run=async()=>{form.onsubmit({preventDefault(){}});await settle();};
  inputs.q.value="not-a-style";await run();
  assert.match(grid.innerHTML,/No matching styles/);
  inputs.q.value="";inputs.min.value="50000";inputs.max.value="100";await run();
  assert.match(lookup("#results").textContent,/price range/);
  inputs.min.value=inputs.max.value="";
  fail=true;await run();assert.match(grid.innerHTML,/Check again/);
  fail=false;await lookup("button").onclick();await settle();assert.match(grid.innerHTML,/data-buy=/);
});


test("Legacy style links lead to their canonical page in one step with the selected SKU",async()=>{
  for(const p of products){
    const v=inventoryFor(p)[0];
    const res=await(await worker).fetch(new Request("https://shop.example/product.html?id="+p.id+"&sku="+v.sku),{DB});
    assert.equal(res.status,308);
    assert.equal(res.headers.get("location"),"https://shop.example/"+(p.path||"products/rr-"+p.id+"/")+"?sku="+v.sku);
  }
});
test("A quick second tap and an unconfirmed later retry cannot reopen a hosted payment",()=>{
  let accept=false,blocked=0;
  const link={dataset:{},closest:()=>null};
  const tap={target:{closest:()=>link},preventDefault(){blocked++;}};
  const s=read(client+"js/main.js");
  const fn=s.slice(s.indexOf("function guardHostedLink"),s.indexOf('document.addEventListener("click",event=>guardHostedLink'));
  const run=vm.runInNewContext(fn+"\nguardHostedLink",{window:{confirm:()=>accept}});
  run(tap,1000);assert.equal(blocked,0);
  run(tap,1500);assert.equal(blocked,1);
  run(tap,15000);assert.equal(blocked,2);
  accept=true;run(tap,16000);assert.equal(blocked,2);
  assert.equal(link.dataset.opened,"16000");
});

test("Wishlist and bag survive a reload. A single pair cannot be oversold. Removal clears the code.",()=>{
  const map=new Map(),localStorage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};
  const p=live[0],seen=inventoryFor(p)[0];
  const browser=["products","payments","main"].map(f=>read(client+"js/"+f+".js").split("\nnavigation();")[0]).join("\n");
  const handlers=[],nodes={},find=k=>nodes[k]??={setAttribute(){},focus(){},value:"",querySelector:find};
  const controls=["plus","remove"].map(action=>({dataset:{row:"0",action}}));
  const mock=()=>{
    handlers.length=0;
    const ctx=vm.createContext({localStorage,window:{},location:{protocol:"https:",search:""},URLSearchParams,
      document:{body:{dataset:{page:"cart"}},querySelector:find,querySelectorAll:s=>s==="[data-row]"?controls:[],
        addEventListener:(type,fn)=>{if(type==="click")handlers.push(fn);}}});
    vm.runInContext(browser+"\nmodal=toast=()=>{};sessionPin=()=>''",ctx);
    return code=>vm.runInContext(code,ctx);
  };
  const heart=()=>handlers.forEach(fn=>fn({target:{closest:sel=>sel==="[data-save]"?{dataset:{save:String(p.id)}}:null}}));
  let run=mock();
  heart();assert.deepEqual(JSON.parse(map.get("royal.wishlist")),[p.id]);
  run(`addSelection(productById(${p.id}),${JSON.stringify(seen.colour)},${JSON.stringify(seen.size)},false,1)`);
  run=mock();run("syncState()");
  assert.equal(run("saved[0]"),p.id);assert.equal(run("cart[0].qty"),1);
  controls[0].onclick();assert.equal(run("cart[0].qty"),1);
  find("#promo").onsubmit({preventDefault(){},target:{elements:{code:{value:"royal10"}}}});
  assert.ok(run("totals().total")>=Math.ceil(p.originalPrice*.7));
  assert.ok(run("totals().total")<=p.price);
  controls[1].onclick();heart();
  assert.equal(run("loadCart().length"),0);assert.equal(run("saved.length"),0);
  assert.equal(run("promo"),"");
});

test("The fallback shop and live first page use the same 24 featured styles", async()=>{
  const s=read(client?"templates/shop.html":"shop.html");
  const front=await page("");
  const ids=[...s.matchAll(/class="card-photo[^"]*"><img src="images\/footwear\/(\d+)-tile\.webp"/g)].map(m=>Number(m[1]));
  assert.deepEqual(ids,front.ids);
});
test("HTML reserves actual WebP dimensions and gives every image a text alternative",()=>{
  const root=file(client?"templates":".");
  const pages=fs.readdirSync(root).filter(f=>f.endsWith(".html"));
  for(const p of products)pages.push((p.path||"products/rr-"+p.id+"/")+"index.html");
  for(const name of pages){
    const html=fs.readFileSync(path.join(root,name),"utf8");
    for(const [tag] of html.matchAll(/<img [^>]+>/g)){
      assert.match(tag,/\salt="[^"]+"/,name);
      const src=tag.match(/\ssrc="([^"]+\.webp)"/)?.[1];
      if(!src)continue;
      const header=fs.readFileSync(file(client+src));
      const type=header.toString("ascii",12,16);
      const dims=type==="VP8X"?[1+header.readUIntLE(24,3),1+header.readUIntLE(27,3)]:
        type==="VP8 "?[header.readUInt16LE(26)&16383,header.readUInt16LE(28)&16383]:
        [1+(header.readUInt32LE(21)&16383),1+((header.readUInt32LE(21)>>14)&16383)];
      assert.deepEqual([Number(tag.match(/ width="(\d+)"/)?.[1]),Number(tag.match(/ height="(\d+)"/)?.[1])],dims,name+" "+src);
    }
  }
});
