// Offline checks. Uses an in-memory database, fake merchandise and fake Razorpay replies.
const assert = require("node:assert/strict");
const {test} = require("node:test");
const {DatabaseSync} = require("node:sqlite");
const {readFileSync} = require("node:fs");
const {createHmac,createHash,randomBytes} = require("node:crypto");
const source = require("../tools/payment-server.cjs");
const url = "https://royalranchluxury.shop";
const env = {
  RAZORPAY_KEY_ID:"rzp_test_fixture", RAZORPAY_KEY_SECRET:crypto.randomUUID(),
  RAZORPAY_WEBHOOK_SECRET:crypto.randomUUID(), RAZORPAY_MODE:"test"
};
const db = new DatabaseSync(":memory:");
db.exec(readFileSync(require.resolve("../payments/0000_orders.sql"), "utf8"));
db.exec(readFileSync(require.resolve("../payments/0001_transfers.sql"), "utf8"));
for(const tag of ["0003_store","0004_inventory_staff"])db.exec(readFileSync(require.resolve("../payments/"+tag+".sql"),"utf8"));
env.DB = {prepare(sql) {
  const statement = db.prepare(sql);
  return {bind(...args) {
    return {first:()=>statement.get(...args), run:()=>({meta:statement.run(...args)})};
  }};
}};
const line = {id:1, qty:1, colour:"Black", size:"S"};
const body = {cart:[line], promo:"", method:"cod", consent:true, reference:crypto.randomUUID(),
  customer:"Example", phone:"9876543210", address:"Sample address", gift:false, note:"", expectedTotal:50000, mode:"test"};
const signature = (value,secret) => createHmac("sha256",secret).update(value).digest("hex");
async function main() {
  // Exercise the deployed policy first. Use a separate in-memory fixture to test
  // the optional COD implementation without enabling it for customers.
  const liveCode = source + "\nexport {products,canOrder,paymentPlan,bagTotals};";
  const actual = await import("data:text/javascript;base64," + Buffer.from(liveCode).toString("base64"));
  const code = liveCode.replace("const COD_ENABLED = false;", "const COD_ENABLED = true;");
  const {default:worker,products,canOrder,paymentPlan,bagTotals} =
    await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
  async function call(route,payload,server=env,headers={}) {
    return worker.fetch(new Request(url+"/api/payments/"+route,{
      method:payload ? "POST" : "GET",headers:{"Content-Type":"application/json",Origin:url,...headers},
      body:payload ? JSON.stringify(payload) : undefined
    }),server);
  }
  let creations = 0;
  let payment = {id:"pay_Example",order_id:"order_Example",currency:"INR",amount:1000000,
    status:"captured",captured:true,amount_refunded:0};
  global.fetch = async (path,options) => {
    if (path === "https://api.razorpay.com/v1/orders") {
      creations++;
      const payload = JSON.parse(options.body);
      assert.equal(payload.currency,"INR");
      assert.equal(payload.partial_payment,false);
      assert.ok(!options.body.includes(body.phone));
      return Response.json({...payload,id:creations===1?"order_Example":"order_Example"+creations,status:"created"});
    }
    assert.equal(path,"https://api.razorpay.com/v1/payments/"+payment.id);
    return Response.json(payment);
  };
  await test("₹50,000 inclusive, exact paise and after-discount boundary",()=>{
    assert.deepEqual(paymentPlan(50000,"cod"),{now:1000000,delivery:4000000});
    assert.equal(paymentPlan(50001,"cod"),null);
    assert.equal(paymentPlan(50001,"online").now,5000100);
    assert.deepEqual(paymentPlan(29999,"cod"),{now:599980,delivery:2399920});
    assert.equal(paymentPlan(0,"cod"),null);
    assert.equal(paymentPlan(1,"unknown"),null);
    const {total} = bagTotals([line],"ROYAL10",[{id:1,price:55555}]);
    assert.equal(total,49999);
    for (let amount = 5; amount <= 50000; amount++) {
      const split = paymentPlan(amount,"cod");
      assert.equal(split.now+split.delivery,amount*100);
      assert.equal(split.delivery,4*split.now);
    }
  });
  await test("Off by default and when keys or origins do not match",async()=>{
    assert.equal((await (await call("config",null,{})).json()).mode,"off");
    assert.equal((await call("order",body,{...env,RAZORPAY_MODE:"live"})).status,503);
    assert.equal((await call("order",body,env,{Origin:"https://example.org"})).status,403);
    assert.equal((await call("order",body,{})).status,503);
    assert.equal((await call("order",body,{...env,RAZORPAY_WEBHOOK_SECRET:""})).status,503);
  });
  await test("All 207 original prices have a fixed 5–30% discount and the seasonal list prices are preserved",()=>{
    for (const item of actual.products) {
      if (item.id > 102) {
        const price = item.id<=111 ? [29999,69999,49999][(item.id - 103) % 3]
          : item.category==="Footwear" ? 19999 : item.category==="Accessories" ? 9999
          : /Parka|Vest|Jacket/.test(item.name) ? 49999 : /Coat/.test(item.name) ? 69999 : 29999;
        assert.equal(item.originalPrice,price);
      }
      assert.ok(Number.isInteger(item.discountPercent) && item.discountPercent >= 5 && item.discountPercent <= 30);
      assert.ok(Number.isSafeInteger(item.originalPrice) && item.originalPrice > item.price);
      const minimum = Math.ceil(70 * item.originalPrice / 100);
      assert.equal(item.price, Math.max(minimum,item.originalPrice - Math.round(item.originalPrice * item.discountPercent / 100)));
      for(const qty of [1,2,7,99]) {
        const cart = [{id:item.id,qty}];
        const bag = actual.bagTotals(cart,"ROYAL10",actual.products);
        assert.equal(bag.total,Math.max(minimum*qty,item.price*qty-Math.round(item.price*qty/10)));
        assert.ok((bag.productSavings+bag.discount)*100 <= 30*qty*item.originalPrice);
      }
    }
    const catalogue = [
      {id:1,originalPrice:10000,price:8000},
      {id:2,originalPrice:1000,price:950},
      {id:3,price:1500}
    ];
    const mixed = [{id:1,qty:2},{id:2,qty:1},{id:3,qty:1}];
    assert.deepEqual(actual.bagTotals(mixed,"ROYAL10",catalogue),
      {subtotal:18450,productSavings:4050,discount:1845,total:16605});
    assert.equal(actual.bagTotals([line],"ROYAL10",catalogue).total,7200);
    assert.equal(actual.bagTotals([line],"",catalogue).total,8000);
  });
  await test("ROYAL10 caps savings on each product in mixed bags and cannot reduce a fully discounted item",()=>{
    const stock = [
      {id:1,originalPrice:10000,price:9500},
      {id:2,originalPrice:10000,price:7500},
      {id:3,originalPrice:9999,price:7000}
    ];
    const mixed = [{id:1,qty:1},{id:2,qty:2},{id:3,qty:1}];
    assert.deepEqual(actual.bagTotals(mixed,"ROYAL10",stock),
      {subtotal:31500,productSavings:8499,discount:1950,total:29550});
    assert.equal(actual.bagTotals([{id:3,qty:1}],"ROYAL10",stock).discount,0);
    assert.equal(actual.bagTotals(mixed,"",stock).total,31500);
  });
  await test("Published catalogue accepts full bank payment requests only and keeps ROYAL10",async()=>{
    const settings = {enabled:true,name:"Example Bank",payee:"Test merchant",branch:"Test branch",
      account:"000000012345",ifsc:"TEST0000001"};
    const server = {DB:env.DB, ROYAL_BANK:JSON.stringify(settings), ROYAL_UPI_ID:"shop@example",
      ROYAL_QR_PNG:"iVBORw0KGgoExample"};
    const post = (path,payload) => actual.default.fetch(new Request(url + "/api/payments/" + path,{
      method:"POST", headers:{"Content-Type":"application/json",Origin:url}, body:JSON.stringify(payload)
    }),server);
    const config = await actual.default.fetch(new Request(url + "/api/payments/config"),server);
    assert.deepEqual(await config.json(),{mode:"off",transfer:true,qr:true});
    assert.equal(actual.paymentPlan(29999,"cod"),null);
    assert.equal(actual.paymentPlan(50000,"cod"),null);
    assert.equal(actual.products.length,207);
    const hostedURL = "https://razorpay.me/@royalranchluxury";
    // Only a matching hosted link may be offered for manual payment.
    server.ROYAL_RAZORPAY_LINK="https://invalid.example/";
    assert.equal((await (await call("config",null,server)).json()).hostedLink,undefined);
    server.ROYAL_RAZORPAY_LINK=hostedURL;
    assert.equal((await (await call("config",null,server)).json()).hostedLink,true);
    assert.equal((await (await call("config",null,{...server,...env})).json()).hostedLink,undefined);
    // Discard these synthetic orders after the test. Nothing leaves the in-memory database.
    db.exec("SAVEPOINT storetest");
    try {
      for (const item of actual.products) {
        const cart = [{id:item.id,qty:1,colour:item.colours[0],size:item.sizes[0]}];
        assert.equal(actual.canOrder(cart,actual.products),true);
        for(const promo of ["","ROYAL10"]){
          // Each promo scenario starts with the original stock.
          db.exec("DELETE FROM royal_transfers");
          const expectedTotal = Math.max(Math.ceil(item.originalPrice*70/100), item.price - (promo ? Math.round(item.price / 10) : 0));
          const data = {...body,mode:"transfer",method:"transfer",consent:false,reference:crypto.randomUUID(),cart,promo,expectedTotal};
          const response = await post("transfer",data);
          assert.equal(response.status,200);
          const order = await response.json();
          assert.equal(order.status,"pending");
          assert.equal(order.now,expectedTotal*100);
          assert.equal(order.delivery,0);
          assert.equal(order.beneficiary.upi,"shop@example");
          assert.equal(order.beneficiary.paymentPage,hostedURL);
          const record = db.prepare("SELECT details FROM royal_transfers WHERE reference=?").get(data.reference);
          const saved = JSON.parse(record.details);
          assert.equal(saved.items[0].price,item.price);
          if(item.stock[0][0]===1) {
            assert.equal((await post("transfer",data)).status,200);
            assert.equal((await post("transfer",{...data,reference:crypto.randomUUID()})).status,409);
          }
          assert.equal(saved.items[0].originalPrice,item.originalPrice);
          assert.equal(saved.items[0].discountPercent,item.discountPercent);
          if (promo && item.discountPercent === 30) {
            const over = {...data,reference:crypto.randomUUID(),expectedTotal:item.price-Math.round(item.price/10)};
            assert.equal((await post("transfer",over)).status,400);
          }
          assert.equal(saved.productSavings,(item.originalPrice ?? item.price)-item.price);
          assert.equal(saved.discount,item.price-expectedTotal);
          const link = await (await post("link",{key:data.reference})).json();
          assert.equal(link.now,order.now);
          assert.equal(link.beneficiary.qr,server.ROYAL_QR_PNG);
          assert.equal((await post("transfer",{...data,expectedTotal:1})).status,400);
          assert.equal((await post("transfer",{...data,method:"cod",consent:true})).status,400);
        }
      }
    } finally {
      db.exec("ROLLBACK TO storetest; RELEASE storetest");
    }
    assert.equal(creations,0);
  });
  await test("An unapproved item blocks its own and mixed orders",async()=>{
    const item = products[0];
    const cart = products.slice(0,2).map(p => ({id:p.id,qty:1,colour:p.colours[0],size:p.sizes[0]}));
    item.verified = false;
    for(const lines of [[cart[0]],cart]){
      assert.equal(canOrder(lines,products),false);
      const expectedTotal = bagTotals(lines,"",products).total;
      assert.equal((await call("order",{...body,cart:lines,method:"online",expectedTotal})).status,400);
    }
    assert.equal(creations,0);
  });
  // Only modify the in-memory fixture. Never write to the published catalogue.
  products.splice(0,products.length,{id:1,price:50000,stock:[[5]],verified:true,availability:"InStock",sizes:["S"],colours:["Black"]},
    {id:2,price:1000,verified:false,availability:"InStock",sizes:["S"],colours:["Black"]});
  await test("A concierge enquiry cannot create a charge or COD advance",async()=>{
    assert.equal(paymentPlan(50000,"concierge"),null);
    assert.equal((await call("order",{...body,method:"concierge"})).status,400);
    assert.equal(creations,0);
  });
  await test("Reject untrusted checkout fields, disabled COD and unverified variants",async()=>{
    for (const changes of [{cart:[line,{...line,id:2}]},{cart:[{...line,qty:0}]},{cart:[{...line,qty:1.2}]},
      {cart:[{...line,qty:2}],expectedTotal:100000},{cart:[{...line,size:"XL"}]},{consent:false},
      {consent:"true"},{promo:"FREE"},{expectedTotal:100},{method:"other"},{phone:"x"},{mode:"live"}]) {
      assert.equal((await call("order",{...body,...changes})).status,400);
    }
    products[0].availability="OutOfStock";
    assert.equal((await call("order",body)).status,400);
    products[0].availability="InStock";
    assert.equal(creations,0);
  });
  await test("Retry after dismissal reuses a server-priced advance order",async()=>{
    const order = await (await call("order",{...body,amount:1})).json();
    assert.equal(order.now,1000000);
    assert.equal(order.delivery,4000000);
    assert.equal(order.keyId,env.RAZORPAY_KEY_ID);
    assert.equal(order.orderId,"order_Example");
    assert.ok(!JSON.stringify(order).includes(env.RAZORPAY_KEY_SECRET));
    assert.deepEqual(await (await call("order",body)).json(),order);
    assert.equal((await call("order",{...body,method:"online"})).status,409);
    assert.equal(creations,1);
  });
  const response = {reference:body.reference,razorpay_order_id:payment.order_id,razorpay_payment_id:payment.id,
    razorpay_signature:signature(payment.order_id+"|"+payment.id,env.RAZORPAY_KEY_SECRET)};
  await test("Incorrect signature, amount, currency, order and pending or refunded payments stay unpaid",async()=>{
    assert.equal((await call("verify",{...response,razorpay_signature:"0".repeat(64)})).status,403);
    for (const changes of [{amount:1},{currency:"USD"},{order_id:"order_Other"},{status:"authorized",captured:false},{amount_refunded:1}]) {
      const old=payment;
      payment={...payment,...changes};
      assert.equal((await call("verify",response)).status,409);
      payment=old;
    }
    assert.equal(db.prepare("SELECT captured_at FROM royal_orders").get().captured_at,null);
  });
  await test("Signed captured webhook reconciles a closed tab and tolerates a duplicate",async()=>{
    const event={event:"payment.captured",payload:{payment:{entity:payment}}};
    assert.equal((await call("webhook",event)).status,403);
    const headers={"X-Razorpay-Signature":signature(JSON.stringify(event),env.RAZORPAY_WEBHOOK_SECRET)};
    for (let i=0;i<2;i++) assert.equal((await call("webhook",event,env,headers)).status,200);
    assert.equal(db.prepare("SELECT payment_id FROM royal_orders").get().payment_id,payment.id);
    const confirmed=await (await call("verify",response)).json();
    assert.equal(confirmed.captured,true);
    assert.equal(confirmed.delivery,4000000);
    assert.equal((await call("order",body)).status,409);
  });
  await test("Full online order above limit and discount-qualified COD",async()=>{
    products[0].price=50001;
    const data={...body,reference:crypto.randomUUID(),expectedTotal:50001};
    assert.equal((await call("order",data)).status,400);
    const full=await (await call("order",{...data,method:"online",consent:false})).json();
    assert.equal(full.now,5000100);
    assert.equal(full.delivery,0);
    const promo=await (await call("order",{...data,reference:crypto.randomUUID(),promo:"ROYAL10",expectedTotal:45001})).json();
    assert.equal(promo.now,900020);
    assert.equal(promo.delivery,3600080);
  });
  await test("Transfer details stay private and samples, test mode and COD cannot request them",async()=>{
    const settings = {enabled:true,name:"Example Bank",payee:"Test merchant",branch:"Test branch",
      account:"000000012345",ifsc:"TEST0000001"};
    const server = {DB:env.DB, ROYAL_BANK:JSON.stringify(settings)};
    const input = {...body,method:"transfer",mode:"transfer",expectedTotal:50001,reference:crypto.randomUUID()};
    const config = await (await call("config",null,server)).json();
    assert.deepEqual(config,{mode:"off",transfer:true,qr:false});
    assert.equal((await call("transfer",input,{...server,RAZORPAY_MODE:"test"})).status,503);
    assert.equal((await call("transfer",input,{...server,ROYAL_BANK:""})).status,503);
    assert.equal((await call("transfer",input,server,{Origin:"https://example.org"})).status,403);
    assert.equal((await call("order",{...input,mode:"test"},env)).status,400);
    for (const changes of [{method:"cod"},{method:"online"},{expectedTotal:1},{cart:[line,{...line,id:2}]},
      {cart:[{...line,id:2}],expectedTotal:1000},{promo:"MADEUP"},{mode:"test"}]) {
      const response=await call("transfer",{...input,...changes},server);
      assert.equal(response.status,400);
      assert.ok(!(await response.text()).includes(settings.account));
    }
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM royal_transfers").get().n,0);
  });
  await test("Verified bank requests are pending, full amount, private, and idempotent",async()=>{
    const settings = {enabled:true,name:"Example Bank",payee:"Test merchant",branch:"Test branch",
      account:"000000012345",ifsc:"TEST0000001"};
    const server = {DB:env.DB, ROYAL_BANK:JSON.stringify(settings)};
    const input = {...body,method:"transfer",mode:"transfer",expectedTotal:50001,reference:crypto.randomUUID()};
    const before = creations;
    const result = await call("transfer",input,server);
    assert.equal(result.status,200);
    assert.equal(result.headers.get("Cache-Control"),"no-store");
    const output = await result.json();
    assert.equal(output.status,"pending");
    assert.equal(output.now,5000100);
    assert.equal(output.delivery,0);
    assert.equal(output.beneficiary.account,settings.account);
    assert.equal(output.beneficiary.qr,undefined);
    assert.equal(output.beneficiary.upi,undefined);
    assert.equal(output.captured,undefined);
    assert.deepEqual(await (await call("transfer",input,server)).json(),output);
    assert.equal((await call("transfer",{...input,customer:"Different"},server)).status,409);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM royal_transfers").get().n,1);
    assert.equal(creations,before);
    const qrServer = {...server, ROYAL_BANK:JSON.stringify({...settings,upi:"test@example"}),
      ROYAL_QR_PNG:"iVBORw0KGgoExample"};
    const withQR = await (await call("transfer",{...input,reference:crypto.randomUUID()},qrServer)).json();
    assert.equal(withQR.beneficiary.upi,"test@example");
    assert.equal(withQR.beneficiary.qr,qrServer.ROYAL_QR_PNG);
  });
  await test("Invoice links check the supplied key and never accept bank details or amounts from visitors",async()=>{
    const settings = {enabled:true,name:"Example Bank",payee:"Test merchant",branch:"Test branch",
      account:"000000012345",ifsc:"TEST0000001"};
    const key = randomBytes(24).toString("hex");
    const server = {DB:env.DB,ROYAL_BANK:JSON.stringify(settings),
      ROYAL_INVOICE_LINK_HASH:createHash("sha256").update(key).digest("hex")};
    const count = () => db.prepare("SELECT COUNT(*) AS n FROM royal_transfers").get().n;
    const before = count();
    const result = await call("link",{key,now:100,beneficiary:{account:"12345"}},server);
    assert.equal(result.status,200);
    assert.equal(result.headers.get("Cache-Control"),"no-store");
    const details = await result.json();
    assert.deepEqual(Object.keys(details).sort(),["beneficiary","kind"]);
    assert.equal(details.kind,"invoice");
    assert.equal(details.beneficiary.account,settings.account);
    assert.equal(count(),before);
    for(const badKey of [null, "", "invalid", "0".repeat(48),key+"0",crypto.randomUUID()]) {
      const invalid = await call("link",{key:badKey},server);
      assert.equal(invalid.status,404);
      assert.ok(!(await invalid.text()).includes(settings.account));
    }
    assert.equal((await call("link",{key},server,{Origin:"https://example.org"})).status,403);
    assert.equal((await call("link",{key},{...server,RAZORPAY_MODE:"test"})).status,404);
    assert.equal((await call("link",{key},{...server,ROYAL_INVOICE_LINK_HASH:""})).status,404);
    assert.equal((await call("link",{key},{...server,ROYAL_BANK:""})).status,404);
  });
  await test("Order links show the stored total without any customer information",async()=>{
    const settings = {enabled:true,name:"Example Bank",payee:"Test merchant",branch:"Test branch",
      account:"000000012345",ifsc:"TEST0000001"};
    const server = {DB:env.DB,ROYAL_BANK:JSON.stringify(settings)};
    const reference = crypto.randomUUID();
    const request = {...body,customer:"Private Customer",method:"transfer",mode:"transfer",expectedTotal:50001,reference};
    assert.equal((await call("transfer",request,server)).status,200);
    const result = await call("link",{key:reference,now:1,amount:1,expectedTotal:1},server);
    assert.equal(result.status,200);
    const details=await result.json();
    assert.deepEqual(Object.keys(details).sort(),["beneficiary","kind","now","reference"]);
    assert.equal(details.kind,"order");
    assert.equal(details.now,5000100);
    assert.equal(details.reference,reference);
    assert.deepEqual(Object.keys(details.beneficiary).sort(),["account","branch","ifsc","name","payee"]);
    for(const privateData of [request.address,request.phone,request.customer]) assert.ok(!JSON.stringify(details).includes(privateData));
    assert.equal((await call("link",{key:body.reference},server)).status,404);
    db.prepare("INSERT INTO royal_fulfilment(source,reference,confirmed_at) VALUES('transfer',?,unixepoch())").run(reference);
    assert.equal((await call("link",{key:reference},server)).status,404);
    assert.equal((await call("transfer",request,server)).status,409);
  });
  await test("Full Razorpay checkout verifies INR payments with no cash due",async()=>{
    const previous = payment;
    for (const method of ["upi","card","netbanking"]) {
      const reference = crypto.randomUUID();
      const details = {...body, reference, expectedTotal:50001, consent:false, method:"online"};
      const response = await call("order",details);
      assert.equal(response.status,200);
      const order = await response.json();
      assert.equal(order.now,5000100);
      assert.equal(order.delivery,0);
      payment = {...previous, method, id:"pay_Test"+method, order_id:order.orderId, amount:order.now};
      const proof = {
        reference, razorpay_order_id:order.orderId, razorpay_payment_id:payment.id,
        razorpay_signature:signature(order.orderId+"|"+payment.id,env.RAZORPAY_KEY_SECRET)
      };
      const result = await call("verify",proof);
      assert.equal(result.status,200);
      assert.deepEqual(await result.json(), {captured:true,reference,mode:"test",now:5000100,delivery:0});
      const row = db.prepare("SELECT * FROM royal_orders WHERE reference=?").get(reference);
      assert.equal(row.method,"online");
      assert.equal(row.payment_id,payment.id);
      assert.equal(row.now_paise,row.total_paise);
      assert.equal(row.delivery_paise,0);
      assert.ok(row.captured_at);
      assert.equal((await call("order",details)).status,409);
    }
    payment = previous;
  });
  db.close();
}
main().catch(e=>{console.error(e.message.slice(0,350));process.exitCode=1;});

test("Checkout lists all four choices and selects only Razorpay by default", () => {
  const root = require("node:fs").existsSync(__dirname + "/../checkout.html") ? ".." : "../dist/client";
  const page = readFileSync(__dirname + "/" + root + "/checkout.html", "utf8");
  const options = page.match(/<input\b[^>]*name="method"[^>]*>/g);
  assert.deepEqual(options.map(input => input.match(/value="([^"]+)"/)[1]), ["online", "cod", "transfer", "concierge"]);
  assert.deepEqual(options.map(input => /\bchecked\b/.test(input)), [true, false, false, false]);
});

// Run checkout with a tiny stand-in for the page. Capture the WhatsApp URL locally.
test("Concierge opens a bag-only draft and survives a late payment check", async () => {
  const root = require("node:fs").existsSync(__dirname + "/../js") ? ".." : "../dist/client";
  const scripts = ["products", "payments", "main"].map(name =>
    readFileSync(__dirname + "/" + root + "/js/" + name + ".js", "utf8")
  ).join("\n").split("\nnavigation();")[0];
  for (const verified of [false, true]) {
    const fields = new Map();
    function find(id) {
      if (id === ".draft") return null;
      if (!fields.has(id)) fields.set(id, {
        querySelector: find, addEventListener() {}, insertAdjacentHTML() {},
        classList: {toggle() {}}, append() {}
      });
      return fields.get(id);
    }
    const form = find("#order");
    const method = ["online","cod","transfer","concierge"].map(id => find("#" + id));
    form.elements = {method, consent:{}, phone:{value:"9876543210"}, address:{value:"Example Street"},
      customer:{value:"Test Customer"}, giftMessage:{}};
    const opened = [], calls = [];
    const context = {
      document:{body:{dataset:{page:"checkout"}},querySelector:find,createElement:find,addEventListener(){}},
      location:{protocol:"https:",search:""}, URLSearchParams,
      window:{open:target => opened.push(new URL(target))},
      FormData:class {constructor() {assert.fail("Concierge accessed delivery fields");}},
      verified, calls
    };
    require("node:vm").runInNewContext(scripts + `
      const item = products[0];
      item.verified = verified;
      item.availability = "InStock";
      Object.assign(item, {price:80000,originalPrice:100000,discountPercent:20});
      cart = [{id:item.id,qty:1,size:item.sizes[0],colour:item.colours[0]}];
      promo = "ROYAL10";
      gift = true;
      giftNote = "Private gift note";
      paymentAPI = async route => { calls.push(route); return {mode:"off",transfer:true}; };
      checkout();
    `, context);
    assert.equal(find("#cod").disabled, true);
    method.value = "concierge";
    find("#concierge").onchange();
    await new Promise(setImmediate);
    assert.equal(method.value, "concierge");
    assert.equal(find("#delivery-details").disabled, true);
    assert.equal(find("#pay").hidden, true);
    assert.equal(opened.length, 0);
    form.onsubmit({preventDefault(){}, submitter:find("#ask-order")});
    assert.deepEqual(calls, verified ? ["config"] : []);
    assert.equal(opened.length, 1);
    assert.equal(opened[0].origin, "https://wa.me");
    assert.match(opened[0].pathname, /^\/91[6-9]\d{9}$/);
    const draft = opened[0].searchParams.get("text");
    assert.match(draft, /personal shopper/);
    assert.match(draft, /RR-/);
    assert.match(draft, /ROYAL10/);
    assert.match(draft, /20% off/);
    assert.match(draft, /Product savings included ₹20,000/);
    assert.match(draft, /Total ₹72,000/);
    assert.doesNotMatch(draft, /Private gift note|Test Customer|9876543210|Example Street/);
    if (!verified) assert.match(draft, /catalogue enquiry only/);
    method.value = "transfer";
    find("#transfer").onchange();
    assert.equal(find("#delivery-details").disabled, false);
    assert.equal(find("#pay").hidden, !verified);
  }
});

test("Hosted checkout opens UPI with the server total and keeps the order pending", async () => {
  const root = require("node:fs").existsSync(__dirname + "/../js") ? ".." : "../dist/client";
  const scripts = ["products","payments","main"].map(s =>
    readFileSync(__dirname + "/" + root + "/js/" + s + ".js","utf8")
  ).join("\n").split("\nnavigation();")[0];
  const elements = new Map();
  function find(selector) {
    if (selector === ".draft") return null;
    if (!elements.has(selector)) elements.set(selector, {
      dataset:{}, classList:{toggle(){}}, querySelector:find, addEventListener(){},
      querySelectorAll(){return []}, focus(){}, scrollIntoView(){}
    });
    return elements.get(selector);
  }
  const form = find("#order");
  const method = ["online","cod","transfer","concierge"].map(id=>find("#"+id));
  form.elements = Object.assign([...method,find("#pay"),find("#ask-order")], {
    phone:{}, address:{}, method, consent:{}
  });
  const calls = [];
  const vm = require("node:vm");
  const ctx = vm.createContext({
    document:{body:{dataset:{page:"checkout"}},querySelector:find,addEventListener(){}},
    location:{protocol:"https:",search:""},URLSearchParams,crypto,
    FormData:class {constructor() {return Object.entries({
      customer:"Test Buyer",address:"Example Street",phone:"9876543210",method:method.value
    });}},
    fakeAPI:async(route,payload)=>{
      calls.push(route);
      if (route === "config") return {mode:"off",transfer:true,qr:true};
      assert.equal(route,"transfer");
      assert.equal(payload.expectedTotal,24299);
      return {now:2429900, delivery:0, reference:payload.reference, status:"pending",
        beneficiary:{upi:"Pos.123@example",qr:"iVBORw0KGgoExample",payee:"Example & Company",
        name:"Example Bank",branch:"Example",account:"000000012345",ifsc:"TEST0000001"}};
    }
  });
  vm.runInContext(scripts + `
    // Fixed fixture so future catalogue edits do not change this UPI test.
    Object.assign(productById(15), {originalPrice:29999,price:26999,discountPercent:10});
    cart = [{id:15,qty:1,colour:"Burgundy",size:"One size"}];
    promo = "ROYAL10";
    paymentAPI = fakeAPI;
    checkout();
  `,ctx);
  await new Promise(setImmediate);
  assert.equal(method.value,"transfer");
  assert.equal(find("#online-choice").hidden,true);
  assert.equal(find("#cod-choice").hidden,true);
  assert.equal(find("#pay").hidden,false);
  assert.match(find("#summary").innerHTML,/You save ₹5,700/);
  assert.match(find("#pay").textContent,/Continue to payment · ₹24,299/);
  await form.onsubmit({preventDefault(){},submitter:find("#pay")});
  assert.deepEqual(calls,["config","transfer"]);
  assert.match(form.innerHTML,/Awaiting bank confirmation/);
  assert.doesNotMatch(form.innerHTML,/Payment received|Test Buyer|Example Street|9876543210/);
  const target = form.innerHTML.match(/href="(upi:\/\/pay[^"]+)"/)[1];
  const args = new URL(target.replaceAll("&amp;","&")).searchParams;
  assert.deepEqual(Object.fromEntries(args),{pa:"Pos.123@example",pn:"Example & Company",cu:"INR",am:"24299.00"});
  assert.match(form.innerHTML,/data:image\/png;base64,iVBORw0KGgoExample/);
  const invoice = vm.runInContext('bankPanel({upi:"shop@example",qr:"iVBORw0KGgoExample",payee:"Demo"})',ctx);
  assert.doesNotMatch(invoice,/amp;am=/);
});
