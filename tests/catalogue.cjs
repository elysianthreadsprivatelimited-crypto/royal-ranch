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
  assert.equal(codes.size,2192);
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
