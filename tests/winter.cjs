// Run with node --test tests/winter.cjs. No internet, orders or payments needed.
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const read = name => fs.readFileSync(__dirname + "/../" + name, "utf8");
const {products, winterIds, winterProducts, summerIds, summerProducts, productInfo, productPriceHTML} = require("../js/products.js");
const scripts = read("js/postcodes.js")+"\n"+read("js/products.js") + "\n" + read("js/main.js").split("\nnavigation();")[0];

// Simulate a completed studio intake only for checkout interaction tests.
// The real catalogue and search markup are independently tested without this fixture.
const studioFixture=scripts+`
 for(const p of products) if(!p.photos){
   p.photos=[p.detailImage,p.image];p.photoApproval=p.colours[0];
 }
`;
test("Winter cards use the same product links and prices as the rest of the store", () => {
  const html = read("winter.html");
  const ids = Array.from(html.matchAll(/href="products\/rr-(\d+)\/"/g), m => Number(m[1]));
  assert.deepEqual(ids, winterIds);
  assert.equal(ids.length, new Set(ids).size);
  for (const item of winterProducts) {
    const price = productPriceHTML(item);
    assert.ok(html.includes(price));
    assert.ok(read(productInfo(item).path + "index.html").includes(price));
  }
  assert.ok(read("sitemap.xml").includes("/winter</loc>"));
  for (const file of ["index.html","shop.html","lookbook.html"]) assert.ok(read(file).includes('href="winter.html"'));
});

// Supply the small set of controls that shop() reads, then exercise the real store code.
function view(season,search="",protocol="https:") {
  const controls = {};
  const find = id => controls[id] ??= {add(){},setAttribute(){}};
  let url;
  const document = {title:"Shop",body:{dataset:{page:"shop",season}},
    querySelector:find,querySelectorAll:()=>[],addEventListener(){}};
  const context = {document,localStorage:{getItem(){}},window:{name:""},Option:class {},
    location:{search,protocol},URLSearchParams,history:{replaceState(a,b,path){url=path;}}};
  vm.runInNewContext(scripts + "\nshop();",context);
  return {
    ids:()=>Array.from(find("#catalogue").innerHTML.matchAll(/data-save="(\d+)"/g),m=>Number(m[1])),
    html:()=>find("#catalogue").innerHTML,
    buys:()=>Array.from(find("#catalogue").innerHTML.matchAll(/data-buy="(\d+)"/g),m=>Number(m[1])),
    more:()=>find("#more").onclick(),
    results:()=>find("#results").textContent,
    url:()=>url, clear:()=>find("#reset-filters").onclick(),
    change(key,value) { const field=find("#"+key); field.value=value; field.oninput(); }
  };
}

const arrivals = products.filter(p => p.styleCode && !p.market);
test("The first nine winter pieces have the agreed prices, stock, product links and sizes", () => {
  const page = view("winter");
  assert.equal(page.results(), "43 pieces");
  assert.equal(arrivals.length,45);
  assert.equal(new Set(arrivals.map(p=>p.image)).size,45);
  assert.deepEqual(page.buys(),[]);assert.deepEqual(page.ids(),winterIds);
  assert.doesNotMatch(page.html()+read("winter.html"),/Enquiry only|Ask on WhatsApp|style-ask|winter-preview/);
  const canOrder = vm.runInNewContext(read("js/products.js")+"\n"+read("js/payments.js")+"\ncanOrder");
  for (const p of arrivals.slice(0,9)) {
    const info = productInfo(p);
    const html = read(info.path+"index.html");
    assert.ok(p.originalPrice>=32999 && p.originalPrice<=69999);
    assert.equal(info.schema.offers,undefined);
    assert.match(html,/Preview only/);
    assert.ok(html.includes(p.name) && html.includes(info.shareImage));
    assert.ok(read("sitemap.xml").includes(info.url));
    assert.deepEqual(p.sizes, p.category === "Kids" ? ["5–6","7–8","9–10","11–12"] : ["XS","S","M","L","XL","XXL"]);
    for (const size of p.sizes) {
      assert.ok(!canOrder([{id:p.id,colour:p.colours[0],qty:1,size}],products));
    }
    assert.equal(canOrder([{id:p.id,colour:p.colours[0],qty:1,size:""}],products),false);
    assert.deepEqual(view("winter","?q="+p.styleCode).ids(),[p.id]);
    for (const path of [p.image,p.shareImage]) assert.ok(fs.statSync(__dirname+"/../"+path).size > 1000);
    const fallback = read("winter.html");
    assert.ok(fallback.includes('href="'+info.path+'"'));
    assert.ok(fallback.includes(p.styleCode));
  }
});

test("Each type supports category, colour, size and price filters on the page and in the shop",()=>{
  for (const type of ["sweaters","coats","jackets"]) {
    for (const protocol of ["file:","https:"]) {
      const page = view("winter","?q="+type,protocol);
      assert.ok(page.ids().length>=3);
      assert.deepEqual(page.buys(),[]);
      assert.deepEqual(view("","?q="+type,protocol).ids().sort(),page.ids().sort());
      for (const category of ["Men","Women","Kids"]) {
        page.change("category",category);
        assert.ok(page.ids().length>=1);
        assert.equal(arrivals.find(p=>p.id===page.ids()[0]).category,category);
      }
      page.change("price","1");
      assert.ok(page.ids().every(id=>arrivals.find(p=>p.id===id).price<50000));
      page.clear();
      assert.deepEqual(page.buys(),[]);assert.deepEqual(page.ids(),winterIds);
      page.change("size","M");
      assert.deepEqual(page.ids(),winterProducts.filter(p=>p.sizes.includes("M")).map(p=>p.id));
      page.change("colour","Forest Green");
      assert.deepEqual(page.ids(),[106]);
      assert.deepEqual(view("winter","?size=7%E2%80%938").ids(),winterProducts.filter(p=>p.sizes.includes("7–8")).map(p=>p.id));
      for(const category of ["Footwear","Accessories"]) {
        assert.deepEqual(view("winter","?category="+category).ids(),winterProducts.filter(p=>p.category===category).map(p=>p.id));
      }
    }
  }
});

// Run the actual click and submit handlers with a small DOM and real storage semantics.
function buyer(protocol,cart=[],route="shop") {
  const listeners = [], nodes = {}, storage = new Map([["royal.cart",JSON.stringify(cart)]]);
  const find = key => nodes[key] ??= {querySelector:find, setAttribute(){}, showModal(){}, close(){}};
  const base = protocol === "file:" ? "file:///preview/" : "https://royalranchluxury.shop/";
  const document = {baseURI:base+"winter.html",body:{dataset:{page:route}},querySelector:find,
    querySelectorAll:()=>[],addEventListener(name,fn){if (name==="click") listeners.push(fn);}};
  const location = {protocol,search:"",href:document.baseURI};
  const context = vm.createContext({document,location,window:{name:""},URL,URLSearchParams,
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
  vm.runInContext(read("js/payments.js")+"\n"+studioFixture,context);
  return {
    open(id) {
      const event={target:{closest:sel=>sel==="[data-buy]"?{dataset:{buy:String(id)}}:null}};
      for (const fn of listeners) fn(event);
      return find("#dialog").innerHTML;
    },
    submit(size,value="checkout",colour="") {
      const form = find("#quick-order");
      form.elements = {size:{value:size},colour:{value:colour}};
      form.onsubmit({preventDefault(){},submitter:{value}});
    },
    cart:()=>JSON.parse(vm.runInContext("JSON.stringify(loadCart())",context)),
    html:()=>vm.runInContext("summary(false)",context),
    checkout:()=>location.href.startsWith(base+"checkout.html?buy="),
    selection:()=>JSON.parse(vm.runInContext("JSON.stringify(directPurchase(new URL(location.href).searchParams))",context)),
    evaluate:code=>vm.runInContext(code,context)
  };
}
test("Studio fixture · Buy now requires a size and sends the selected piece straight to the correct checkout",()=>{
  for (const protocol of ["https:","file:"]) {
    for (const p of products) {
      const customer = buyer(protocol);
      const html = customer.open(p.id);
      assert.ok(html.includes(p.name) && html.includes(productPriceHTML(p)));
      assert.equal((html.match(/ required>/g)||[]).length,p.sizes.length>1?p.sizes.length:0);
      assert.doesNotMatch(html,/name="size"[^>]+ checked|wa\.me/);
      if (p.colours.length>1) {
        assert.match(html,/name="colour"/);
        assert.equal((html.match(/name="colour"/g)||[]).length,p.colours.length);
        customer.submit(p.sizes[0],"checkout","invalid");
        assert.deepEqual(customer.cart(),[]);
      }
      if(p.sizes.length>1){
        customer.submit("");
        assert.deepEqual(customer.cart(),[]);
        assert.equal(customer.checkout(),false);
      } else assert.ok(html.includes("<p>"+p.sizes[0]+"</p>"));
      const size = p.sizes.at(-1);
      customer.submit(size,"checkout",p.colours.at(-1));
      assert.equal(customer.checkout(),true);
      assert.deepEqual(customer.cart(),[]);
      assert.deepEqual(customer.selection(),[{id:p.id,qty:1,colour:p.colours.at(-1),size}]);
      customer.evaluate("cart=directPurchase(new URL(location.href).searchParams)");
      assert.match(customer.html(),/Edit bag/);
      assert.doesNotMatch(customer.html(),/Preview only/);
      assert.ok(customer.html().includes(p.name));
      assert.equal(customer.evaluate('promo="ROYAL10"; totals().total'),Math.max(p.couponFloor,p.price-Math.round(p.price/10)));
    }
  }
});
test("Studio fixture · Buy now isolates a repeated size, preserves the original bag and blocks unavailable items",()=>{
  const original = {id:1,qty:1,colour:"Black",size:"L"};
  const customer = buyer("https:",[original]);
  assert.ok(customer.open(103).includes("other bag items"));
  customer.submit("S","bag","Ivory");
  assert.equal(customer.checkout(),false);
  customer.open(103);
  customer.submit("S","checkout","Ivory");
  assert.deepEqual(customer.cart(),[original,{id:103,colour:"Ivory",size:"S",qty:1}]);
  assert.deepEqual(customer.selection(),[{id:103,colour:"Ivory",size:"S",qty:1}]);
  assert.ok(customer.checkout());
  assert.equal(customer.evaluate('productById(103).availability="OutOfStock"; card(productById(103)).includes("data-buy")'),false);
  assert.equal(customer.evaluate('productById(104).verified=false; card(productById(104)).includes("data-buy")'),false);
});

test("Clearing filters keeps winter shoppers in the collection across all five categories", () => {
  for (const group of ["Men","Women","Kids","Accessories","Footwear"]) {
    const state = view("winter","?category="+group);
    assert.deepEqual(state.ids(),winterProducts.filter(p=>p.category===group).map(p=>p.id));
    assert.equal(state.url(),"winter.html?category="+group);
    state.clear();
    assert.deepEqual(state.ids(),winterIds);
    assert.equal(state.url(),"winter.html");
  }
});

test("Search, sorting and the main collection selector work online and locally", () => {
  for (const protocol of ["file:","https:"]) {
    const page = view("winter","",protocol);
    page.change("sort","low");
    const sorted = [...winterProducts].sort((a,b)=>a.price-b.price);
    assert.deepEqual(page.ids(),sorted.map(p=>p.id));
    page.change("query","velvet");
    assert.deepEqual(page.ids(),sorted.filter(p=>/velvet/i.test(p.name+" "+p.description)).map(p=>p.id));
    page.change("query","no results for this phrase");
    assert.deepEqual(page.ids(),[]);
    page.clear();
    assert.deepEqual(page.ids(),winterIds);
    assert.deepEqual(view("","?collection=Winter+Collection",protocol).ids(),winterIds);
    const search = view("","?q=winter",protocol);
    search.more();
    assert.deepEqual(search.ids().sort(),[...winterIds].sort());
  }
});

// The product detail page loads in a subfolder with a site-root base URL.
test("Studio fixture · Product pages use the chosen size and the same checkout as the collection",()=>{
  for (const p of products) {
    const nodes = {};
    const find = key => nodes[key] ??= {querySelector:find,setAttribute(){},isConnected:true};
    const document = {baseURI:"https://royalranchluxury.shop/",body:{dataset:{page:"product",productId:String(p.id)}},
      querySelector:find,querySelectorAll:()=>[],addEventListener(){}};
    const location = {protocol:"https:",search:"",href:productInfo(p).url};
    const form = find("#select-product");
    form.elements = {colour:{value:p.colours[0]},size:{value:""}};
    const size = p.sizes.at(-1);
    const context = vm.createContext({document,location,window:{name:""},URL,URLSearchParams,
      FormData:class {constructor(f){return Object.entries(f.elements).map(([k,v])=>[k,v.value]);}},
      localStorage:{getItem(k){return this[k]},setItem(k,v){this[k]=v}}});
    vm.runInContext(studioFixture+"\nproductReviews=()=>{}; productPage();",context);
    assert.match(find("#product-view").innerHTML,/class="btn buy-now" type="submit" value="checkout">Buy now/);
    form.elements.size.value = size;
    form.onsubmit({preventDefault(){},submitter:{value:"checkout"}});
    assert.equal(location.href.split("?")[0],document.baseURI+"checkout.html");
    assert.equal(context.localStorage["royal.cart"],undefined);
    assert.deepEqual(JSON.parse(vm.runInContext("JSON.stringify(directPurchase(new URL(location.href).searchParams))",context)),[{id:p.id,colour:p.colours[0],size,qty:1}]);
  }
});

test("All 36 new styles have matching season, approved sizes, photos, prices and preview links",()=>{
  assert.equal(summerIds.length,18);
  assert.equal(new Set(arrivals.map(p=>p.styleCode)).size,45);
  for(const [season,items] of [["summer",summerProducts],["winter",winterProducts]]){
    const html=read(season+".html");
    const styles=items.filter(p=>p.id>=112);
    assert.equal(styles.length,18);
    assert.deepEqual(view(season).ids(),items.map(p=>p.id));
    assert.ok(read("sitemap.xml").includes("/"+season+"</loc>"));
    for(const path of ["index.html","shop.html","lookbook.html"])assert.ok(read(path).includes('href="'+season+'.html"'));
    for(const item of styles){
      assert.ok(html.includes(item.image) && html.includes(productPriceHTML(item)));
      const info=productInfo(item);
      assert.ok(read(info.path+"index.html").includes(item.name));
      assert.equal(info.schema.offers,undefined);
      const sizes=item.category==="Kids"?["5–6","7–8","9–10","11–12"]:item.category==="Accessories"?["One size"]:
        item.category==="Footwear"?[124,142].includes(item.id)?["3","4","5","6","7","8"]:["6","7","8","9","10","11"]:["XS","S","M","L","XL","XXL"];
      assert.deepEqual(item.sizes,sizes);
      assert.ok(html.includes('href="'+info.path+'"'));
      assert.deepEqual(view(season,"?q="+item.styleCode).ids(),[item.id]);
    }
    for(const group of ["Women","Men","Kids","Footwear","Accessories"]){
      const state=view(season,"?category="+group);
      assert.deepEqual(state.ids(),items.filter(p=>p.category===group).map(p=>p.id));
      state.clear();assert.equal(state.url(),season+".html");
    }
  }
  assert.deepEqual(view("","?collection=Summer+Collection").ids(),summerIds);
});

test("Every catalogue tile links to the correct Buy now options with the same sale price as checkout",()=>{
  const shop = view("","");
  for(let n=24;n<products.length;n+=24)shop.more();
  assert.deepEqual(shop.buys().slice(0,5),products.filter(p=>p.photos).slice(0,5).map(p=>p.id));
  assert.deepEqual(shop.buys().sort((a,b)=>a-b),products.filter(p=>p.photos).map(item=>item.id).sort((a,b)=>a-b));
  for(const name of ["index","shop","winter","summer","women","men","kids","accessories","footwear"]){
    const html=read(name+".html");
    const cards=[...html.matchAll(/<article class="card"><a href="(?:products\/rr-|sneakers\/[a-z-]+-)(\d+)\/">([\s\S]*?)<\/article>/g)];
    assert.ok(cards.length>0);
    for(const [,id,markup] of cards){
      const item=products.find(p=>p.id===Number(id));
      assert.equal(markup.includes('#select-product"'),Boolean(item.photos));
      assert.ok(markup.includes(productPriceHTML(item)));
    }
  }
  const buyerPage=buyer("https:");
  for(const p of products) {
    const card=buyerPage.evaluate("card(productById("+p.id+"))");
    assert.ok(card.includes('data-buy="'+p.id+'"'));
    assert.ok(card.includes(productPriceHTML(p)));
    const html=read(productInfo(p).path+"index.html");
    const offer=JSON.parse(html.match(/<script id="product-schema" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]).offers;
    if(!p.photos){assert.equal(offer,undefined);assert.match(html,/Preview only/);continue;}
    assert.equal(offer.price,p.price);
    assert.equal(offer.priceSpecification.price,p.originalPrice);
    assert.ok(html.includes(productPriceHTML(p)));
  }
});

test("A customer already at the sale limit can see and remove a zero-value coupon",()=>{
  const p=products.find(p=>p.price===p.couponFloor);
  const customer=buyer("https:",[{id:p.id,colour:p.colours[0],size:p.sizes[0],qty:1}]);
  const summary=customer.evaluate('promo="ROYAL10"; summary(true)');
  assert.match(summary,/lowest eligible price/);
  assert.match(summary,/id="remove-code"/);
  assert.doesNotMatch(summary,/−₹0/);
  assert.equal(customer.evaluate("totals().total"),p.price);
});

test("Studio fixture · Add to bag and quick view are available for every confirmed style",()=>{
  for(const p of products){
    const user=buyer("https:");
    assert.ok(user.evaluate("card(productById("+p.id+"))").includes('data-preview="'+p.id+'"'));
    user.open(p.id);
    user.submit(p.sizes[0],"bag");
    assert.deepEqual(user.cart(),[{id:p.id,qty:1,colour:p.colours[0],size:p.sizes[0]}]);
    assert.equal(user.checkout(),false);
  }
});
test("Concierge gives catalogue-only recommendations, budgets and Hindi help",()=>{
  const user=buyer("https:");
  const matches=JSON.parse(user.evaluate('JSON.stringify(budgetSearch("black shoes under 50000"))'));
  assert.ok(matches.length && matches.every(p=>p.price<=50000 && p.category==="Footwear"));
  assert.equal(user.evaluate('budgetSearch("shoes under 500").length'),0);
  assert.match(user.evaluate('assistantReply("रिटर्न की जानकारी")'),/7 दिनों/);
  assert.match(user.evaluate('assistantReply("compare")'),/compare.html/);
  assert.match(user.evaluate('assistantReply("Track order")'),/tracking.html/);
  assert.ok(user.evaluate('typoMatches("sneekers").length')>0);
});

test("Studio fixture · Standalone checkout validates sku, quantity and catalogue price across every size",()=>{
  const flow=buyer("https:");
  assert.equal(flow.evaluate(`products.every(p=>inventoryFor(p).every(v=>{
    const buy=qty=>directPurchase(new URLSearchParams({buy:v.sku,qty,price:1}));
    const order=buy(v.units);
    return !buy(0).length && !buy(v.units+1).length && !buy(0.5).length &&
       order.length===1 && order[0].size===v.size && order[0].qty===v.units &&
       bagTotals(order,"",products).total===p.price*v.units;
  }))`),true);
  assert.equal(flow.evaluate("directPurchase(new URLSearchParams('buy=bad&qty=1')).length"),0);
});

test("Compare shows four unique styles, highlights differences, disables unavailable variants and removes a style",()=>{
  const client=buyer("https:",[],"compare");
  const html=client.evaluate(`
    $("#comparison").querySelector=()=>null;
    $(".compare-scroll").classList={toggle(){}};
    save("compare",[1,13,24,31]);
    for(const v of inventoryFor(productById(1)))availableUnits.set(v.sku,0);
    comparePage();$("#comparison").innerHTML`);
  assert.equal((html.match(/data-compare=/g)||[]).length,4);
  assert.equal((html.match(/data-bag-first=/g)||[]).length,3);
  for(const label of ["RR-001","Stock","different","Buy now","Size alerts","Delivery","Verified reviews"])assert.ok(html.includes(label));
  assert.equal(client.evaluate('compareClick({target:{closest:()=>({dataset:{compare:"13"}})}});readList("compare").length'),3);
});
test("All seven departments and seasonal collections reuse the master record and offer permitted actions",()=>{
  const client=buyer("https:");
  for(const p of products){
    const card=client.evaluate("card(productById("+p.id+"))");
    for(const field of ["data-bag-first","data-compare","data-buy","data-save"])assert.ok(card.includes(field));
    assert.ok(p.detailImage&&fs.existsSync(__dirname+"/../"+p.detailImage));
  }
  for(const k of ["men","women","kids","footwear","accessories","summer","winter"])assert.match(read(k+".html"),/data-page="shop"/);
});

test("Viewer magnifier, double-click, double tap, pinch, fit and full-screen controls",()=>{
 const user=buyer("https:");
 const results=user.evaluate(`(()=>{
   const p=productById(1),main=$('.zoom img');
   main.src=new URL(p.detailImage,document.baseURI).href;
   main.alt=p.name;
   const a=$('.inspect-area'),photo=$('img'),lens=$('[data-lens]'),root=$('#dialog');
   const rect=()=>({left:0,top:0,width:300,height:400});
   Object.assign(a,{style:{},clientWidth:300,clientHeight:400,getBoundingClientRect:rect,setPointerCapture(){}});
   Object.assign(photo,{style:{},src:main.src,naturalWidth:600,naturalHeight:800,getBoundingClientRect:rect});
   lens.style={};lens.hidden=true;
   let full=false;
   root.classList={remove(){},toggle(){full=!full;},contains(){return full;}};
   modal=()=>{};productGallery(p);$('.zoom').onclick();
   const point={button:0,pointerType:'touch',clientX:150,clientY:200,pointerId:1};
   a.onpointermove({...point,pointerType:"mouse"});const magnify=!lens.hidden;
   a.ondblclick(point);const desktop=photo.style.transform;
   $('[data-zoom]').onclick();
   for(let i=0;i<2;i++){a.onpointerdown(point);a.onpointerup(point);}
   const mobile=photo.style.transform;
   $('[data-zoom]').onclick();a.onpointerdown(point);
   a.onpointerdown({...point,pointerId:2,clientX:200});
   a.onpointermove({...point,pointerId:2,clientX:300});
   const pinch=photo.style.transform;
   $('[data-screen]').onclick();
   return [magnify,desktop,mobile,pinch,full,photo.style.transform];
 })()`);
 assert.deepEqual([...results],[true,...[2.2,2.2,3].map(x=>"translate(0px,0px) scale("+x+")"),true,"translate(0px,0px) scale(1)"]);
});

test("Shoe and premium edits, comparison controls and cart PIN are shared",()=>{
 const casual=view("","?collection=Casual+footwear");
 assert.ok(casual.ids().length>0);assert.ok(casual.ids().every(id=>products.find(p=>p.id===id).category==="Footwear"));
 const formal=view("","?collection=Formal+footwear");
 assert.ok(formal.ids().length>0);
 const premium=view("","?collection=Premium+Collection");
 assert.ok(premium.ids().length>0&&premium.ids().every(id=>products.find(p=>p.id===id).tier==="Premium"));
 const client=buyer("https:",[],"compare");
 const html=client.evaluate(`
  $("#comparison").querySelector=()=>null;$(".compare-scroll").classList={toggle(){}};
  save("compare",[1,13,24,31]);comparePage();$("#comparison").innerHTML`);
 for(const label of ["Clear all","Only differences","Not specified","Heel type","Inner material","Product description","Care instructions","Comfort features"])assert.ok(html.includes(label),label);
 assert.equal(client.evaluate('$("#clear-comparison").onclick();readList("compare").length'),0);
 const p=products[0],cart=buyer("https:",[{id:p.id,qty:1,colour:p.colours[0],size:p.sizes[0]}],"cart");
 assert.match(cart.evaluate('renderBag();$("#bag-view").innerHTML'),/id="bag-pin"/);
});
test("Comparison zoom, postal address formatting, grievance, footer and tax contact details",()=>{
 const client=buyer("https:",[],"compare");
 const html=client.evaluate(`
  $("#comparison").querySelector=()=>null;$(".compare-scroll").classList={toggle(){}};
  save("compare",[1,13,24,31]);comparePage();$("#comparison").innerHTML`);
 assert.equal((html.match(/data-inspect=/g)||[]).length,4);
 assert.equal(client.evaluate('completeStreet({address:"Apt 3, Kochi", city:"Kochi", district:"Ernakulam", region:"Kerala"})'),"Apt 3, Kochi, Ernakulam, Kerala");
 const grievance=read("grievance.html");
 assert.doesNotMatch(grievance,/Keep the original correspondence/);
 for(const term of ["tel:+919973010775","mailto:ayush769kumar@gmail.com","48 hours","one month","supporting","care-tracker"])assert.ok(grievance.toLowerCase().includes(term));
 const footer=client.evaluate('footer();$("#footer").innerHTML');
 for(const word of ["newsletter","back-top","grievance.html","privacy.html","payment-policy.html","terms.html","20AAICE2786L1ZG","U74101JH2024PTC022913"])assert.ok(footer.includes(word));
});

test("Suggestions respect the use and audience of every style, including handbags and sneakers",()=>{
  const client=buyer("https:",[],"compare");
  assert.equal(client.evaluate(`products.every(p=>{
    const matches=similarStyles(p);
    return new Set(matches.map(q=>q.id)).size===matches.length && matches.every((q,i)=>{
      if(q.id===p.id||q.category!==p.category||shoeDepartment(p)!==shoeDepartment(q))return false;
      if(styleGroup(p)==="Handbags"&&styleGroup(q)!=="Handbags")return false;
      if(/sneakers/i.test(styleGroup(p))&&!/sneakers/i.test(styleGroup(q)))return false;
      return !i||styleSimilarity(p,matches[i-1])>=styleSimilarity(p,q);
    });
  })`),true);
  assert.equal(client.evaluate('comparisonStart().length'),4);
  assert.equal(client.evaluate(`save("compare",[1,1,2,13,3,24,31,100]);comparisonSelection().join(",")`),"1,13,24,31");
  assert.equal(client.evaluate(`
    $("#comparison").querySelector=()=>null;$(".compare-scroll").classList={toggle(){}};
    compareClick({target:{closest:()=>({dataset:{compare:"2"}})}});
    readList("compare").join(",")`),"1,1,2,13,3,24,31,100");
  assert.equal(client.evaluate('$("#replace-comparison").onclick();comparisonSelection().join(",")'),"2");
  for(const n of [2,3,4]){
    const html=client.evaluate(`save("compare",[1,13,24,31].slice(0,${n}));comparePage();$("#comparison").innerHTML`);
    assert.equal((html.match(/data-inspect=/g)||[]).length,n);
    for(const label of ["Brand","Product category","Product colour","MRP","Selling price","Discount","Material","Available sizes","Product specifications","Stock availability","Shipping timeline","Estimated delivery","Customer ratings","Return eligibility","Add to cart","Buy now"])assert.ok(html.includes(label),label);
  }
});

test("Session PIN is editable, ignores stale replies and never promises delivery on a postal match",async()=>{
  const flow=buyer("https:",[],"product");
  flow.evaluate(`
    const pins=new Map(),sessionStorage={getItem:key=>pins.get(key),setItem:(k,v)=>pins.set(k,v),removeItem:k=>pins.delete(k)};
    const output=$("#status"),control=$("#postcode");
    control.focus=()=>{};control.dispatchEvent=()=>showPin(control.value,output);
    const Event=function(){};
    let delayed;customerTool=async(_,d)=>d.pin==="110001"?new Promise(resolve=>delayed=resolve):
      {pin:d.pin,area:"Mumbai",state:"Maharashtra",source:"directory",prepaid:null};
    const slow=showPin("110001",output);
  `);
  await flow.evaluate('showPin("400001",output)');
  await flow.evaluate('delayed({pin:"110001",area:"Delhi"});slow');
  assert.equal(flow.evaluate('sessionPin()'),"400001");
  assert.match(flow.evaluate('output.innerHTML'),/Mumbai.*400001/s);
  assert.match(flow.evaluate('output.innerHTML'),/cannot currently be confirmed/);
  assert.equal(flow.evaluate('$(".change-pin").onclick();sessionPin()'),"");
  assert.equal(flow.evaluate('showPin("000000",output);output.textContent.startsWith("PIN not listed")'),true);
  await flow.evaluate(`customerTool=async(_,d)=>({pin:d.pin,source:"Courier",area:"Delhi",standard:false,prepaid:false,eta:"2098-01-03"});showPin("110001",output)`);
  assert.match(flow.evaluate('output.innerHTML'),/Delivery is unavailable/);
  assert.doesNotMatch(flow.evaluate('output.innerHTML'),/2098/);
  await flow.evaluate(`customerTool=async(_,d)=>({pin:d.pin,source:"Courier",area:"Delhi",standard:true,prepaid:true,eta:"2098-01-03",charge:0});showPin("110001",output)`);
  assert.match(flow.evaluate('output.innerHTML'),/Prepaid delivery available.*2098.*Included/s);
  assert.equal(flow.evaluate('pins.size'),1);
});

test("The shared footer labels the founder and links all eight networks, payment help and consumer rights",()=>{
  for(const route of ["product","compare","utility","grievance","cart","checkout"]){
    const flow=buyer("https:",[],route);
    const footer=flow.evaluate('footer();$("#footer").innerHTML');
    assert.equal(flow.evaluate('Object.keys(STORE.social).length'),8);
    assert.equal(flow.evaluate('Object.values(STORE.social).every(url=>$("#footer").innerHTML.includes(url))'),true);
    for(const part of ["LinkedIn · Founder","Secure Checkout","Privacy Policy","Terms &amp; Conditions","Back to Top","Grievance Redressal"])assert.ok(footer.includes(part),part);
    for(const id of ["qr","bank","hosted"]){
      assert.ok(footer.includes("payment-policy.html#"+id));
      assert.ok(read("payment-policy.html").includes('id="'+id+'"'));
    }
  }
  const grievance=read("grievance.html");
  assert.match(grievance,/Ayush Kumar Sharma/);
  assert.doesNotMatch(grievance,/Sahrma|National Consumer Helpline/);
  assert.match(read("terms.html"),/National Consumer Helpline/);
});

test("Luxury price and unisex edits use existing stock codes without making duplicate listings",()=>{
 const apparel=view("","?collection=Luxury+edit").ids();
 assert.equal(new Set(apparel).size,apparel.length);
 assert.ok(apparel.length>0);
 assert.ok(apparel.every(id=>{const p=products.find(v=>v.id===id);return p.price>=32999&&p.price<=9954999;}));
 const shared=view("","?collection=Unisex").ids();
 for(const id of [126,145,201])assert.ok(shared.includes(id));
 assert.ok(shared.every(id=>products.find(p=>p.id===id).category==="Accessories"));
});
test("Courier tools use approved destinations and never attach an AWB to an outbound link",()=>{
 const client=buyer("https:",[],"tracking");
 const html=client.evaluate('partnerFooter()');
 assert.equal((html.match(/tracking\.html\?carrier=/g)||[]).length,4);
 const status=client.evaluate('parcelStatus({courier:"VRL Logistics",tracking:"DEMO5483",shipment:null})');
 assert.match(status,/currently unavailable/);
 assert.doesNotMatch(status,/href="[^"]*DEMO5483/);
 assert.equal(client.evaluate('parcelStatus({courier:"<iframe>",tracking:"<img>"})').includes("<iframe>"),false);
 assert.match(client.evaluate('parcelStatus({courier:"Delhivery",tracking:"DEMO12",shipment:{status:"In transit",checkedAt:Date.now(),eta:"2098-01-03"}})'),/In transit.*2098-01-03/s);
});

test("Shop now and Design previews lead to separate, complete collections",()=>{
  for(const name of ["Shop now","Design previews"]){
    const page=view("","?collection="+encodeURIComponent(name));
    const want=products.filter(p=>!!p.photos===(name==="Shop now")).map(p=>p.id);
    for(let i=24;i<want.length;i+=24)page.more();
    assert.deepEqual(page.ids().sort(),want.sort());
    assert.deepEqual(page.buys().sort(),name==="Shop now"?want:[]);
    if(name==="Design previews")assert.match(page.html(),/Preview only/);
  }
});
