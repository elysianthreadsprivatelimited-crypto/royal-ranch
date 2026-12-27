// Exercise the same inventory rules used by the browser and the payment worker.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,fs.existsSync(__dirname+"/../index.html")?"..":"../dist/client");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const catalog=require(path.join(root,"js/products.js"));
const {products,productInfo,inventoryFor}=catalog;
const logic=read("js/products.js")+"\n"+read("js/payments.js");
const payment=vm.runInNewContext(logic+"\n({canOrder,bagTotals,paymentPlan})");

test("Each SKU has a description, a fixed discount, valid stock and an individual quantity limit",()=>{
  const codes=new Set();
  for(const p of products){
    assert.ok(p.description.trim() && p.discountPercent>=5 && p.discountPercent<=30);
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
      assert.ok(payment.canOrder([item],products));
      assert.ok(!payment.canOrder([{...item,qty:v.units+1}],products));
      assert.ok(!payment.canOrder([item,item],products));
      const {total}=payment.bagTotals([item],"ROYAL10",products);
      assert.ok(total*100>=70*p.originalPrice*v.units);
      assert.equal(payment.paymentPlan(total,"cod"),null);
    }
  }
  assert.equal(codes.size,2468);
});

test("Explore, drawer and footer link the same accounts and profiles. Chat stays local",()=>{
  const nodes={}, find=id=>nodes[id]??={setAttribute(){},querySelector:find,showModal(){}};
  const document={querySelector:find,querySelectorAll:()=>[],body:{dataset:{page:"explore"}},addEventListener(){}};
  const app=vm.runInNewContext(logic+"\n"+read("js/main.js").split("\nnavigation();")[0]+
    "\nnavigation();footer();({shopAnswer,STORE,availableUnits,stockMessage})",{document,location:{protocol:"https:",search:""},window:{},URLSearchParams});
  find("#menu").onclick();
  const links=["admin.html","admin.html#staff","account.html","admin.html#portal","investors.html","franchise.html",...Object.values(app.STORE.social)];
  assert.equal(links.length,10);
  for(const page of [read("explore.html"),find("#dialog").innerHTML,find("#footer").innerHTML]){
    for(const link of links)assert.ok(page.includes('href="'+link+'"'),link);
    assert.ok(page.match(/noopener noreferrer/g).length>=4);
  }
  const submit={}, note={}, form={elements:{size:{value:"S"},colour:{value:"Ivory"}},querySelectorAll:()=>[submit]};
  const style=products.find(item=>item.id===103);
  app.availableUnits.set("RR-103-01-02",0);
  app.stockMessage(style,form,note);
  assert.ok(submit.disabled);
  assert.match(note.textContent,/Sold out/);
  form.elements.colour.value="Navy";
  app.stockMessage(style,form,note);
  assert.ok(!submit.disabled);
  assert.match(app.shopAnswer("Returns"),/7 days/);
  for (const item of products) {
    const answer=app.shopAnswer("This item",item);
    assert.ok(answer.includes(item.name.replaceAll("&","&amp;").replaceAll("'","&#39;")));
    assert.ok(answer.includes("₹") && answer.includes("Sizes") && answer.includes("Colours"));
  }
  assert.match(app.shopAnswer("Staff login"),/admin.html#staff/);
  assert.match(app.shopAnswer("Instagram"),/explore.html#profiles-title/);
  assert.match(app.shopAnswer("Pay on delivery"),/unavailable/);
  assert.match(app.shopAnswer("RR-103-01-02"),/rr-103/);
  assert.match(app.shopAnswer("discount"),/30%/);
  assert.doesNotMatch(app.shopAnswer("<script>"),/<script>/);
});

test("Each new listing has an illustrated product, approval, merchant information and a valid price",()=>{
  const launch=products.filter(p=>p.id>=148);
  assert.equal(new Set(launch.map(p=>p.image)).size,60);
  assert.equal(new Set(products.map(p=>p.name)).size,207);
  for(const p of products){
    const detail=read(productInfo(p).path+"index.html");
    for(const heading of ["Specifications","Features","Key product highlights","Manufacturer information","Marketed by","Elysian Threads Private Limited"])assert.ok(detail.includes(heading));
    assert.ok(!productInfo(p).schema.manufacturer);
    assert.equal(p.features.length,2);
    if(p.id>=148)assert.equal(p.originalPrice,p.category==="Footwear"?19999:p.category==="Accessories"?9999:29999);
  }
});

test("Every women's stock link and all colour previews use the right choice",()=>{
  const rows=catalog.womensSelection();
  assert.equal(rows.length,300);
  assert.equal(new Set(rows.map(r=>r.sku)).size,300);
  assert.equal(new Set(rows.map(r=>r.p.id)).size,48);
  const document={querySelector(){},querySelectorAll(){return []},body:{dataset:{}},addEventListener(){}};
  const app=vm.runInNewContext(logic+"\n"+read("js/main.js").split("\nnavigation();")[0]+
    "\n({card,itemImage,bankPanel,selectionLink,updatePreview})",{document,location:{href:"https://royalranchluxury.shop/women?view=selection",protocol:"https:",search:""},window:{},URLSearchParams});
  for(const r of rows){
    assert.ok(r.units>0 && r.p.category==="Women");
    const markup=app.card(r.p,r);
    assert.ok(markup.includes("?sku="+r.sku) && markup.includes('data-shade="'+r.colour+'"') && markup.includes('data-fit="'+r.size+'"'));
  }
  for(const p of products)for(const colour of p.colours){
    const photo=app.itemImage(p,false,colour);
    assert.ok(photo.includes(p.image) && photo.includes('data-colour="'+colour+'"'));
    if(colour!==p.colours[0]){
      assert.match(photo,/shade-preview/);
      assert.doesNotMatch(photo,/NaN|undefined/);
      assert.ok(photo.includes('clip-rule="evenodd"'));
    }
  }
  const link="https://razorpay.me/@royalranchluxury";
  const bank={name:"Sample bank",account:"00000000000",paymentPage:link};
  assert.ok(!app.bankPanel(bank).includes(link));
  assert.ok(!app.bankPanel({...bank,paymentPage:link+"-other"},10000).includes(link));
  const order=app.bankPanel(bank,10000);
  assert.ok(order.includes('href="'+link+'"') && order.includes("₹100") && order.includes("pending"));
});

test("Merchant feed uses reserved stock and gives every listing a direct style and size link",async()=>{
  const source=require("../tools/payment-server.cjs");
  const worker=(await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"))).default;
  const DB={prepare(){return{bind:()=>({all:async()=>({results:[{sku:"RR-001-01-01",units:10}]})})}}};
  const response=await worker.fetch(new Request("https://royalranchluxury.shop/catalogue.xml"),{DB});
  assert.equal(response.status,200);
  const xml=await response.text();
  assert.equal((xml.match(/<item>/g)||[]).length,products.reduce((n,p)=>n+p.sizes.length,0));
  assert.ok(xml.split("</item>")[0].includes("out_of_stock"));
  for (const p of products){
    const variant=inventoryFor(p)[0];
    assert.ok(xml.includes(productInfo(p).url+"?sku="+variant.sku));
  }
  assert.ok(!xml.includes("bank")||!xml.includes("beneficiary"));
});
