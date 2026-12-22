// Run with node --test tests/winter.cjs. No internet, orders or payments needed.
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const read = name => fs.readFileSync(__dirname + "/../" + name, "utf8");
const {products, winterIds, winterProducts, productInfo, productPriceHTML, winterEnquiries} = require("../js/products.js");
const scripts = read("js/products.js") + "\n" + read("js/main.js").split("\nnavigation();")[0];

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
  assert.ok(read("sitemap.xml").includes("/winter.html</loc>"));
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
    preview:()=>find("#winter-preview").innerHTML || "",
    styles:()=>Array.from((find("#winter-preview").innerHTML||"").matchAll(/data-style="([^"]+)"/g),m=>m[1]),
    results:()=>find("#results").textContent,
    url:()=>url, clear:()=>find("#reset-filters").onclick(),
    change(key,value) { const field=find("#"+key); field.value=value; field.oninput(); }
  };
}

test("Each enquiry has a unique image, a matching WhatsApp draft and no way to pay", () => {
  const page = view("winter");
  assert.equal(page.results(), "25 pieces");
  assert.equal(new Set(page.styles()).size,9);
  assert.equal(new Set(winterEnquiries.map(s=>s.image)).size,9);
  assert.ok(read("winter.html").includes(page.preview()));
  assert.doesNotMatch(page.preview(), /₹|data-save=|checkout|cart\.html|Add to bag|InStock/i);
  const canOrder = vm.runInNewContext(read("js/payments.js")+"\ncanOrder");
  for (const style of winterEnquiries) {
    const entry = page.preview().split('data-style="'+style.code+'">')[1].split("</article>")[0];
    assert.match(entry,/AI illustration/);
    assert.match(entry,/Enquiry only/);
    assert.ok(entry.includes(style.image) && readBinary(style.image).length>1000);
    const link = new URL(entry.match(/href="(https:\/\/wa\.me\/[^"]+)"/)[1]);
    assert.equal(link.origin+link.pathname,"https://wa.me/919973010775");
    const draft = link.searchParams.get("text");
    assert.ok(draft.includes(style.code) && draft.includes(style.name) && draft.includes(style.category));
    assert.match(draft,/availability, price and sizes/);
    const url = new URL(draft.split(" ").pop());
    assert.deepEqual(view("winter",url.search).styles(),[style.code]);
    assert.equal(canOrder([{id:style.code,qty:1}],products),false);
    assert.equal(style.price,undefined);
  }
  function readBinary(name) { return fs.readFileSync(__dirname+"/../"+name); }
});

test("Each winter type has three styles and supports category, search and price filters",()=>{
  for (const type of ["sweaters","coats","jackets"]) {
    for (const protocol of ["file:","https:"]) {
      const page = view("winter","?q="+type,protocol);
      assert.equal(page.styles().length,3);
      assert.deepEqual(page.ids(),[]);
      assert.deepEqual(view("","?q="+type,protocol).styles(),page.styles());
      for (const category of ["Men","Women","Kids"]) {
        page.change("category",category);
        assert.equal(page.styles().length,1);
        assert.equal(winterEnquiries.find(s=>s.code===page.styles()[0]).category,category);
      }
      page.change("price","1");
      assert.deepEqual(page.styles(),[]);
      page.clear();
      assert.equal(page.styles().length,9);
      page.change("size","M");
      assert.deepEqual(page.styles(),[]);
    }
  }
  assert.deepEqual(view("winter","?category=Footwear").styles(),[]);
  assert.deepEqual(view("winter","?category=Accessories").styles(),[]);
  assert.deepEqual(view("","").styles(),[]);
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
    assert.deepEqual(search.ids().sort(),[...winterIds].sort());
  }
});
