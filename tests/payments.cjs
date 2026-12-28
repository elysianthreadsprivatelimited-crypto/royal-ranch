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
for(const tag of ["0003_store","0004_inventory_staff","0005_commerce","0006_restock","0007_operations","0008_service"])db.exec(readFileSync(require.resolve("../payments/"+tag+".sql"),"utf8"));
env.DB = {prepare(sql) {
  const statement = db.prepare(sql);
  return {bind(...args) {
    return {first:()=>statement.get(...args), run:()=>({meta:statement.run(...args)})};
  }};
}};
const line = {id:1, qty:1, colour:"Black", size:"S"};
const body = {cart:[line], promo:"", method:"online", consent:true, reference:crypto.randomUUID(),
  customer:"Example", phone:"9876543210", pin:"110001", address:"Sample address", gift:false, note:"", expectedTotal:50000, mode:"test"};
const signature = (value,secret) => createHmac("sha256",secret).update(value).digest("hex");
async function main() {
  const liveCode = source + "\nexport {products,canOrder,paymentPlan,bagTotals};";
  const actual = await import("data:text/javascript;base64," + Buffer.from(liveCode).toString("base64"));
  const code=liveCode+"\n// isolated fixture";
  const {default:worker,products,canOrder,paymentPlan,bagTotals} =
    await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
  async function call(route,payload,server=env,headers={}) {
    return worker.fetch(new Request(url+"/api/payments/"+route,{
      method:payload ? "POST" : "GET",headers:{"Content-Type":"application/json",Origin:url,...headers},
      body:payload ? JSON.stringify(payload) : undefined
    }),server);
  }
  let creations = 0;
  let payment = {id:"pay_Example",order_id:"order_Example",currency:"INR",amount:5000000,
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
  await test("Razorpay only at every order value",()=>{
    for(const amount of [1,49999,50000,50001,94499999]){
      assert.deepEqual(paymentPlan(amount,"online"),{now:amount*100,delivery:0});
      for(const method of ["cod","transfer","concierge"])assert.equal(paymentPlan(amount,method),null);
    }
  });
  await test("Off by default and when keys or origins do not match",async()=>{
    assert.equal((await (await call("config",null,{})).json()).mode,"off");
    assert.equal((await call("order",body,{...env,RAZORPAY_MODE:"live"})).status,503);
    assert.equal((await call("order",body,env,{Origin:"https://example.org"})).status,403);
    assert.equal((await call("order",body,{})).status,503);
    assert.equal((await call("order",body,{...env,RAZORPAY_WEBHOOK_SECRET:""})).status,503);
  });
  await test("All 242 catalogue styles have verified MRPs and a 30% combined savings cap",()=>{
    assert.equal(actual.products.length,242);
    for (const item of actual.products) {
      assert.ok(Number.isInteger(item.price) && item.originalPrice>=32999 && item.originalPrice<=99054999);
      assert.ok(item.originalPrice>item.price && item.discountPercent>=5 && item.discountPercent<=30);
      const minimum=item.couponFloor;
      assert.ok(minimum===Math.ceil(item.originalPrice*70/100) && minimum<=item.price);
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
  await test("Only approved photography can reserve stock and reveal the hosted URL",async()=>{
    const link="https://razorpay.me/@royalranchluxury";
    const server={DB:env.DB,ROYAL_RAZORPAY_LINK:link,ROYAL_BANK:"{}",ROYAL_UPI_ID:"fake@example"};
    assert.deepEqual(await (await call("config",null,server)).json(),{mode:"off",hostedLink:true});
    for(const other of [{...server,...env},{...server,ROYAL_RAZORPAY_LINK:link+"-fake"}]){
      assert.equal((await (await call("config",null,other)).json()).hostedLink,false);
      assert.equal((await call("hosted",body,other)).status,503);
    }
    assert.equal((await call("transfer",body,server)).status,404);
    assert.equal((await call("link",{key:"a".repeat(48)},server)).status,404);
    db.exec("SAVEPOINT storetest");
    try{
      let count=0;
      for(const p of actual.products){
        const cart=[{id:p.id,qty:1,size:p.sizes[0],colour:p.colours[0]}];
        const data={...body,cart,promo:"ROYAL10",mode:"hosted",reference:crypto.randomUUID(),expectedTotal:actual.bagTotals(cart,"ROYAL10",actual.products).total};
        const send=props=>call("hosted",{...data,...props},server);
        const lookup=()=>call("link",{key:data.reference},server);
        if(!p.photos){
          assert.equal((await send({})).status,400);
          assert.equal((await lookup()).status,404);
          continue;
        }
        count++;
        assert.equal(actual.canOrder(cart,[{...p,photoApproval:"unverified"}]),false);
        for(const bad of [{method:"cod"},{method:"transfer"},{mode:"live"},{expectedTotal:1}]){
          assert.equal((await send(bad)).status,400);
        }
        const res=await send({});
        assert.equal(res.status,200);
        const expected={now:data.expectedTotal*100,reference:data.reference,beneficiary:{paymentPage:link}};
        assert.deepEqual(await res.json(),{...expected,delivery:0,status:"pending"});
        assert.deepEqual(await (await send({})).json(),{...expected,delivery:0,status:"pending"});
        assert.equal((await send({reference:crypto.randomUUID()})).status,409);
        assert.deepEqual(await (await lookup()).json(),{...expected,kind:"order"});
        db.prepare("INSERT INTO royal_fulfilment(source,reference,stage,confirmed_at) VALUES ('transfer',?,'Packing',123)").run(data.reference);
        assert.equal((await lookup()).status,404);
        assert.equal((await send({})).status,409);
      }
      assert.equal(count,35);
      assert.equal(creations,0);
    }finally{db.exec("ROLLBACK TO storetest; RELEASE storetest");}
  });
  // Only modify the in-memory fixture. Never write to the published catalogue.
  products.splice(0,products.length,{id:1,price:50000,photos:["images/a.webp","images/b.webp"],detailImage:"images/a.webp",photoApproval:"Black",stock:[[5]],verified:true,availability:"InStock",sizes:["S"],colours:["Black"]},
    {id:2,price:1000,verified:false,availability:"InStock",sizes:["S"],colours:["Black"]});
  await test("A concierge enquiry cannot create a charge or COD advance",async()=>{
    assert.equal(paymentPlan(50000,"concierge"),null);
    assert.equal((await call("order",{...body,method:"concierge"})).status,400);
    assert.equal(creations,0);
  });
  await test("Reject untrusted checkout fields, disabled COD and unverified variants",async()=>{
    for (const changes of [{cart:[line,{...line,id:2}]},{cart:[{...line,qty:0}]},{cart:[{...line,qty:1.2}]},
      {cart:[{...line,qty:6}],expectedTotal:300000},{cart:[{...line,size:"XL"}]},{method:"cod"},
      {method:"transfer"},{promo:"FREE"},{expectedTotal:100},{method:"other"},{pin:"000000"},{pin:""},{phone:"x"},{mode:"live"}]) {
      assert.equal((await call("order",{...body,...changes})).status,400);
    }
    products[0].availability="OutOfStock";
    assert.equal((await call("order",body)).status,400);
    products[0].availability="InStock";
    assert.equal(creations,0);
  });
  await test("Retry after dismissal reuses a server-priced online order",async()=>{
    const order = await (await call("order",{...body,amount:1})).json();
    assert.equal(order.now,5000000);
    assert.equal(order.delivery,0);
    assert.equal(order.keyId,env.RAZORPAY_KEY_ID);
    assert.equal(order.orderId,"order_Example");
    assert.ok(!JSON.stringify(order).includes(env.RAZORPAY_KEY_SECRET));
    assert.deepEqual(await (await call("order",body)).json(),order);
    assert.equal((await call("order",{...body,customer:"changed"})).status,409);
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
    assert.equal(confirmed.delivery,0);
    assert.equal((await call("order",body)).status,409);
  });
  products[0].price=50001;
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
test("Checkout uses only Razorpay", () => {
  const root = require("node:fs").existsSync(__dirname + "/../checkout.html") ? ".." : "../templates";
  const page = readFileSync(__dirname + "/" + root + "/checkout.html", "utf8");
  assert.match(page,/name="method" value="online"/);
  assert.doesNotMatch(page,/value="(cod|transfer|concierge)"/);
});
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
      const item = products.find(p=>p.photos);
      item.verified = verified;
      item.availability = "InStock";
      Object.assign(item, {couponFloor:0,price:80000,originalPrice:100000,discountPercent:20});
      cart = [{id:item.id,qty:1,size:item.sizes[0],colour:item.colours[0]}];
      promo = "ROYAL10";
      gift = true;
      giftNote = "Private gift note";
      paymentAPI = async route => { calls.push(route); return {mode:"off",hostedLink:true}; };
      checkout();
    `, context);
    find("#ask-order").onclick();
    await new Promise(setImmediate);
    assert.equal(find("#delivery-details").disabled,!verified);
    assert.equal(find("#pay").hidden,!verified);

    assert.deepEqual(calls, verified ? ["config"] : []);
    assert.equal(opened.length, 1);
    assert.equal(opened[0].origin, "https://wa.me");
    assert.match(opened[0].pathname, /^\/91[6-9]\d{9}$/);
    const draft = opened[0].searchParams.get("text");
    assert.match(draft, /selection/);
    assert.match(draft, /RR-/);
    assert.match(draft, /ROYAL10/);
    assert.match(draft, /20% off/);
    assert.match(draft, /Product savings included ₹20,000/);
    assert.match(draft, /Total ₹72,000/);
    assert.doesNotMatch(draft, /Private gift note|Test Customer|9876543210|Example Street/);
  }
});
test("Hosted checkout opens Razorpay with the server total and keeps the order pending", async () => {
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
      customer:"Test Buyer",address:"Example Street",phone:"9876543210",method:'online'
    });}},
    fakeAPI:async(route,payload)=>{
      calls.push(route);
      if (route === "config") return {mode:"off",hostedLink:true};
      assert.equal(route,"hosted");
      assert.equal(payload.mode,"hosted");
      return {now:2429900,delivery:0,reference:payload.reference,status:"pending",beneficiary:{paymentPage:"https://razorpay.me/@royalranchluxury"}};
    }
  });
  vm.runInContext(scripts + `
    const item=products.find(p=>p.photos);
    Object.assign(item,{couponFloor:0,originalPrice:29999,price:26999,discountPercent:10});
    cart=[{id:item.id,qty:1,colour:item.colours[0],size:item.sizes[0]}];
    promo="ROYAL10";paymentAPI=fakeAPI;checkout();
  `,ctx);
  await new Promise(setImmediate);
  assert.equal(find("#pay").hidden,false);
  assert.match(find("#pay").textContent,/Get payment link · ₹24,299/);
  await form.onsubmit({preventDefault(){},submitter:find("#pay")});
  assert.deepEqual(calls,["config","hosted"]);
  assert.match(form.innerHTML,/Awaiting payment verification/);
  assert.ok(form.innerHTML.includes('href="https://razorpay.me/@royalranchluxury"'));
  assert.doesNotMatch(form.innerHTML,/upi:|Payment received|Test Buyer|Example Street|9876543210/);
});
