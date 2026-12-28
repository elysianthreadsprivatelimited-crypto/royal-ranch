// Offline only. Each process gets its own database and synthetic identities.
const {test,after}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {DatabaseSync}=require("node:sqlite");
const vm=require("node:vm");
const db=new DatabaseSync(":memory:");
const read=f=>readFileSync(__dirname+"/../"+f,"utf8");
const browser=require("node:fs").existsSync(__dirname+"/../js/desk.js")?"":"dist/client/";
for(const {tag} of JSON.parse(read("payments/meta/_journal.json")).entries)db.exec(read("payments/"+tag+".sql"));
after(()=>db.close());
const script=require("../tools/payment-server.cjs");
const worker=import("data:text/javascript;base64,"+Buffer.from(script).toString("base64")).then(mod=>mod.default);
const env={REVIEW_OWNER_EMAIL:"owner@example.test",DB:{
  prepare(sql){
    const q=db.prepare(sql);
    function stmt(...args){return {first:()=>q.get(...args),all:()=>({results:q.all(...args)}),run:()=>({meta:q.run(...args)})};}
    return {...stmt(),bind:stmt};
  },batch:statements=>statements.map(s=>s.run())
}};
const origin="https://royal.example";
const who=(id,email)=>({"oai-authenticated-user-id":id,"oai-authenticated-user-email":email});
const owner=who("owner","owner@example.test"),a=who("a","north@example.test"),b=who("b","south@example.test");
async function request(name,body,actor=owner,source=origin) {
  const req=new Request(origin+"/api/store/"+name,{method:body?"POST":"GET",
    headers:{origin:source,"content-type":"application/json",...actor},body:body?JSON.stringify(body):undefined});
  const res=await (await worker).fetch(req,env);
  assert.equal(res.headers.get("cache-control"),"no-store");
  return {status:res.status,...await res.json()};
}
test("Anonymous sessions, unauthorised users and cross-origin writes cannot read or change business records",async()=>{
  assert.equal((await request("session",null,{})).status,401);
  assert.equal((await request("session",null,a)).status,403);
  assert.equal((await request("session")).role,"owner");
  for(const [route,body] of [["orders",{}],["order",{}],["overview"],["direct",{}],["advertising"],["partners"],["stock",{}],["cases"],["reply",{}],["fulfil",{}],["partner",{}]]){
    assert.equal((await request(route,body,{})).status,401);
    assert.equal((await request(route,body,a)).status,403);
    if(body)assert.equal((await request(route,body,owner,"https://different.example")).status,403);
  }
});
test("Anonymous activity is aggregated by India date and validated against the catalogue",async()=>{
  const events=[["visit",0],["page",0],["impression",112],["view",112],["view",112],["click",130],["bag",131]];
  assert.equal((await request("metrics",{events},{})).status,200);
  for(const ev of [[["visit",5]],[["page",1]],[["click",500]],[["personal",0]],Array(25).fill(["click",147])])
    assert.equal((await request("metrics",{events:ev},{})).status,400);
  const r=await request("overview?days=7");
  assert.equal(r.status,200);assert.equal(r.timeline.length,14);
  const last=r.timeline.at(-1);
  assert.deepEqual([last.page,last.visit,last.view,last.click,last.bag,last.impression],[1,1,2,1,1,1]);
  assert.equal(r.goods.find(x=>x.kind==="view"&&x.product===112).n,2);
  assert.equal((await request("overview?days=300")).status,400);
  assert.deepEqual(db.prepare("pragma table_info(royal_activity)").all().map(r=>r.name),["day","kind","product","n"]);
});
test("Partner approval, account binding, request isolation and revocation are enforced on the server",async()=>{
  const grant=active=>request("partner",{name:"North",email:"north@example.test",active});
  await grant(true);await request("partner",{name:"South",email:"south@example.test",active:true});
  assert.equal((await request("session",null,a)).role,"partner");
  assert.equal((await request("session",null,who("other","north@example.test"))).status,403);
  for(const r of ["overview","partners","advertising","cases"])assert.equal((await request(r,null,a)).status,403);
  for(const r of ["orders","reply","partner","stock","direct"])assert.equal((await request(r,{},a)).status,403);
  assert.equal((await request("case",{subject:"New stock",message:"Please share the range."},a)).ok,true);
  const item=(await request("cases")).rows[0];
  assert.equal((await request("reply",{id:item.id,reply:"Available now",state:"Closed"})).ok,true);
  assert.equal((await request("my-cases",null,a)).rows[0].reply,"Available now");
  assert.deepEqual((await request("my-cases",null,b)).rows,[]);
  await grant(false);
  assert.equal((await request("my-cases",null,a)).status,403);
  assert.equal((await request("case",{subject:"More",message:"x"},a)).status,403);
});
test("Direct orders, stock notes and ad records persist without charging, publishing prices or double-counting confirmations",async()=>{
  const id=crypto.randomUUID(), direct={reference:id,channel:"WhatsApp",product:147,qty:2,size:"One size",colour:"Tortoise",amount:19998,customer:"Example",phone:"",address:""};
  assert.equal((await request("direct",{...direct,size:"XL"})).status,400);
  assert.equal((await request("direct",direct)).ok,true);
  assert.equal((await request("direct",direct)).status,409);
  const target={source:"direct",reference:id};
  assert.equal((await request("order",target)).details.customer,"Example");
  const edit={...target,courier:"",tracking:"",note:"",stage:"Packing",confirm:false,revision:0};
  assert.equal((await request("fulfil",edit)).status,400);
  assert.equal((await request("overview")).timeline.at(-1).revenue,0);
  assert.equal((await request("fulfil",{...edit,confirm:true})).ok,true);
  assert.equal((await request("fulfil",{...edit,confirm:true})).status,409);
  assert.equal((await request("overview")).timeline.at(-1).revenue,1999800);
  assert.equal((await request("fulfil",{...edit,stage:"Returned",revision:1})).ok,true);
  const orders=await request("orders",{q:"Example",filter:"returns"});
  assert.equal(orders.rows.length,1);assert.ok(orders.rows[0].paid);
  assert.equal((await request("overview")).timeline.at(-1).revenue,0);
  assert.equal((await request("stock",{product:147,quantity:80,cost:null,target:15000})).ok,true);
  assert.equal((await request("overview")).stock[0].quantity,80);
  const ad={name:"Summer",channel:"Social",spend:200,clicks:25,sales:5000};
  assert.equal((await request("advertising",ad)).ok,true);
  assert.equal((await request("advertising")).rows[0].sales,5000);
});
test("Only live captures count automatically, transfer instructions remain pending and list results omit delivery addresses",async()=>{
  const details=JSON.stringify({customer:"Buyer",address:"Secret location",items:[]});
  db.prepare("INSERT INTO royal_transfers(reference,total_paise,details) VALUES(?,?,?)").run(crypto.randomUUID(),150000,details);
  for(const mode of ["test","live"])db.prepare(`INSERT INTO royal_orders(reference,mode,payment_id,captured_at,method,consent,total_paise,now_paise,delivery_paise,details)
    VALUES(?,?,?,unixepoch(),'online',0,400000,400000,0,?)`).run(crypto.randomUUID(),mode,"id-"+mode,details);
  const stats=await request("overview");
  assert.equal(stats.queue.pending,1);
  assert.equal(stats.timeline.at(-1).revenue,400000);
  const orders=await request("orders",{q:"Buyer",filter:""});
  assert.equal(orders.rows.length,2);assert.doesNotMatch(JSON.stringify(orders),/Secret location/);
});
test("Admin and partner views render with the same API responses used by the website",async()=>{
  const doc=read((browser?"templates/":"")+"admin.html");
  assert.match(doc,/noindex/);assert.match(doc,/signin-with-chatgpt/);
  const source=read(browser+"js/products.js")+"\n"+read(browser+"js/desk.js").replace("gateText();start();","window.ready=start();window.show=show;");
  for(const actor of [owner,b,{}]){
    const nodes={};
    const find=k=>nodes[k]??={value:"30",setAttribute(){},classList:{toggle(){}},querySelectorAll(){return []},close(){},replaceChildren(){this.innerHTML="";},addEventListener(){},isConnected:true};
    const document={querySelector:k=>{
      if(["#product-filter","#case","#partner","#advertising","#order-find","#direct"].includes(k)&&
        !(find("#desk-view").innerHTML||"").includes('id="'+k.slice(1)+'"'))return null;
      const el=find(k);
      if(k==="#order-find")el.elements={filter:{}};
      if(k==="#direct")el.elements={product:{value:"1"},size:{},colour:{},amount:{},qty:{value:"1"}};
      return el;
    }};
    const window={addEventListener(){}},location={hash:"#home",protocol:"https:"};
    const context={window,location,document,crypto,AbortSignal,fetch:async(path,opts)=>{
      const payload=await request(path.split("/api/store/")[1],opts.body?JSON.parse(opts.body):null,actor);
      return Response.json(payload,{status:payload.status});
    }};
    vm.runInNewContext(source,context);await window.ready;
    if(!actor["oai-authenticated-user-id"]){assert.equal(find("#desk-app").hidden,true);continue;}
    for(const key of ["home","operations","dispatch","alerts","listings","pricing","customers","orders","growth","payments","reports","fbm","support","advertising","mdirect","portal","search"]){
      location.hash="#"+key;await window.show();
      assert.equal(find("#desk-status").textContent,"",key);
      assert.ok(find("#desk-view").innerHTML.length>30);
      if(actor===b){assert.doesNotMatch(find("#desk-view").innerHTML,/Example|Confirmed sales|Stock|Partner directory/);assert.equal(find("#desk-title").textContent,"Partner portal");}
    }
  }
});
test("Browser batches anonymous first-visit, view, impression and click counts, respecting opt-out",async()=>{
  const main=read(browser+"js/main.js");
  const code=main.slice(main.indexOf("let countAction ="),main.indexOf("\nnavigation();"))+"\nstoreMeasurements();";
  const sent=[],listeners={},tile={dataset:{piece:112}},sessionStorage=new Map();
  sessionStorage.getItem=sessionStorage.get; sessionStorage.setItem=sessionStorage.set;
  const context={directFile:false,location:{protocol:"https:"},navigator:{},page:"product",params:new URLSearchParams(),
    $:()=>null,$$:key=>key==="[data-piece]"?[tile]:[],read:()=>false,byId:new Map([[112,{}]]),productById:id=>({id:+id}),
    window:{addEventListener:(k,fn)=>listeners[k]=fn,IntersectionObserver:true},
    document:{body:{dataset:{productId:"130"}},addEventListener:(k,fn)=>listeners[k]=fn},
    MutationObserver:class{},IntersectionObserver:class{
      constructor(cb){this.cb=cb;}disconnect(){}unobserve(){}observe(node){this.cb([.1,.8,1].map(r=>({target:node,intersectionRatio:r})));}},
    setTimeout(){},clearTimeout(){},sessionStorage,fetch:async(path,opts)=>{sent.push(...JSON.parse(opts.body).events);}
  };
  vm.runInNewContext(code,context);
  listeners.click({target:{closest:()=>({dataset:{buy:112}})}});
  assert.deepEqual(sent,[["visit",0],["page",0],["view",130],["impression",112],["click",112]]);
  sent.length=0;vm.runInNewContext(code,{...context});listeners.pagehide();
  assert.equal(sent.some(e=>e[0]==="visit"),false);
  sent.length=0;vm.runInNewContext(code,{...context,read:()=>true});listeners.pagehide();assert.equal(sent.length,0);
});

test("Customer identity is server-bound. Guest orders and admin notes stay private, and deletion unlinks only the caller.",async()=>{
  const shop={...env,ROYAL_RAZORPAY_LINK:"https://razorpay.me/@royalranchluxury",ROYAL_BANK:JSON.stringify({enabled:true,account:"1234567890",ifsc:"TEST0000001",payee:"Test",name:"Bank",branch:"City"})};
  const customer=async (actor,body,site=origin)=>{
    const res=await (await worker).fetch(new Request(origin+"/api/customer/"+(body?"delete":"orders"),{
      headers:{...actor,origin:site,"content-type":"application/json"},method:body?"POST":"GET",body:body?JSON.stringify(body):undefined}),shop);
    assert.equal(res.headers.get("cache-control"),"no-store");
    return [res.status,await res.json()];
  };
  let size=6;
  const buy=async actor=>{
    const reference=crypto.randomUUID();
    const response=await (await worker).fetch(new Request(origin+"/api/payments/hosted",{
      method:"POST",headers:{...actor,origin,"content-type":"application/json"},
      body:JSON.stringify({reference,customerKey:"fake",mode:"hosted",cart:[{id:40833393,qty:1,colour:"White / Red",size:String(size++)}],
        method:"online",promo:"ROYAL10",expectedTotal:32826,customer:"Example",phone:"9876543210",address:"Private address",pin:"110001",gift:false,note:""})
    }),shop);
    assert.equal(response.status,200);
    return reference;
  };
  const alice=who("alice","test@example.test"), other=who("someone","test@example.test");
  const ref=await buy(alice), second=await buy(other);
  await buy({});
  assert.equal((await customer({}))[0],401);
  db.prepare("INSERT INTO royal_fulfilment (source,reference,stage,note,confirmed_at,tracking) VALUES ('transfer',?,'Shipped','Secret message',12345,'ABC1')").run(ref);
  const [status,res]=await customer(alice);
  assert.equal(status,200);
  assert.deepEqual(res.orders.map(o=>[o.reference,o.paid,o.stage,o.tracking]),[[ref,1,"Shipped","ABC1"]]);
  assert.doesNotMatch(JSON.stringify(res),/Secret message|Private address|9876543210|customerKey|details/);
  assert.equal((await customer(alice,{confirm:"unlink"},"https://elsewhere.test"))[0],403);
  assert.equal((await customer(alice,{confirm:"no"}))[0],400);
  assert.equal((await customer(alice,{confirm:"unlink"}))[0],200);
  assert.deepEqual((await customer(alice))[1].orders,[]);
  assert.deepEqual((await customer(other))[1].orders.map(o=>[o.reference,o.paid]),[[second,0]]);
  assert.equal(JSON.parse(db.prepare("SELECT details FROM royal_transfers WHERE reference=?").get(ref).details).customerKey,undefined);
  assert.equal((await request("session",null,alice)).status,403);
});

test("Mobile bag handoff validates merchandise, ignores client prices, requires confirmation, and preserves a previous bag on cancel",async()=>{
  const products=require("../"+browser+"js/products.js").products;
  for(const tamper of ["","bad size","unknown","duplicate","invalid","cancel"]) {
    const line={id:40833393,size:"6",colour:"White / Red",qty:1,price:2};
    if(tamper==="bad size")line.size="fake";
    if(tamper==="unknown")line.id=products.length+1;
    if(tamper==="invalid")line.qty=-1;
    const payload={lines:tamper==="duplicate"?[line,line]:[line],offer:true};
    const state={cart:[{id:6}]},nodes={};
    const $=id=>nodes[id]??={};
    const location={hash:"#bag="+encodeURIComponent(JSON.stringify(payload)),replace:s=>location.at=s};
    const context={products,$,directFile:true,location,window:{addEventListener:()=>{}},sessionStorage:{removeItem(){},setItem(){}},history:{replaceState(){}},
      money:String,escapeHTML:String,itemImage:p=>p.image,productById:id=>products.find(p=>p.id===id),save:(k,v)=>state[k]=v,read:k=>state[k],loadCart:()=>state.cart,confirm:()=>tamper!=="cancel"};
    vm.runInNewContext(read(browser+"js/products.js")+"\n"+read(browser+"js/payments.js")+"\n"+read(browser+"js/account.js"),context);
    assert.equal(state.cart[0].id,6);
    if(tamper===""||tamper==="cancel"){
      assert.match($("#app-selection").innerHTML,/32826/);
      $("#app-confirm").onclick();
      if(tamper==="cancel"){assert.equal(state.cart[0].id,6);continue;}
      assert.equal(state.cart[0].price,undefined);
      assert.equal(state.cart[0].id,40833393);
      assert.equal(state.promo,"ROYAL10");
      assert.equal(location.at,"checkout.html");
    }else assert.equal(nodes["#app-confirm"],undefined);
  }
});

test("Staff inventory is read-only, bound to an approved identity and revocable",async()=>{
  const member=who("rr-staff","associate@example.test");
  const entry={email:"associate@example.test",name:"Associate",active:true};
  assert.equal((await request("stockroom",null,{})).status,401);
  assert.equal((await request("stockroom",null,member)).status,403);
  assert.equal((await request("staff",entry)).status,200);
  assert.equal((await request("session",null,member)).role,"staff");
  assert.ok(Array.isArray((await request("stockroom",null,member)).reserved));
  assert.equal((await request("stockroom",null,who("other",entry.email))).status,403);
  for(const [path,data] of [["staff"],["staff",entry],["orders",{}],["partners"],["overview"],["stock",{}],["cases"]]){
    assert.equal((await request(path,data,member)).status,403);
  }
  assert.equal((await request("staff",{...entry,active:false})).status,200);
  assert.equal((await request("stockroom",null,member)).status,403);
});

async function commerceTest(path,body,actor={},originHeader=origin){
  const request=new Request(origin+"/api/commerce/"+path,{method:body?"POST":"GET",
    headers:{Origin:originHeader,"content-type":"application/json",...actor},body:body?JSON.stringify(body):undefined});
  const res=await (await worker).fetch(request,env);
  assert.equal(res.headers.get("cache-control"),"no-store");
  return {status:res.status,data:await res.json()};
}
test("Newsletter requires consent, same origin and one record per address",async()=>{
  const signup={email:"Somebody@example.test",consent:true};
  assert.equal((await commerceTest("subscribe",{...signup,consent:false})).status,400);
  assert.equal((await commerceTest("subscribe",signup,{},"https://other.example")).status,403);
  for(let i=0;i<2;i++)assert.equal((await commerceTest("subscribe",signup)).status,200);
  assert.equal(db.prepare("select count(*) n from royal_subscriptions").get().n,1);
  assert.equal((await request("permissions",null,{})).status,401);
  assert.equal((await request("unsubscribe",{email:signup.email})).status,200);
  assert.equal(db.prepare("select count(*) n from royal_subscriptions").get().n,0);
});
test("Only the customer can access a saved delivery address, and clearing removes it",async()=>{
  const address={customer:"Example",address:"Sample address",pin:"110001",phone:"9876543210"};
  assert.equal((await commerceTest("address",address)).status,401);
  assert.equal((await commerceTest("address",{...address,pin:"100000"},a)).status,400);
  assert.equal((await commerceTest("address",address,a)).status,200);
  assert.deepEqual((await commerceTest("address",null,a)).data.address,address);
  assert.equal((await commerceTest("address",null,b)).data.address,null);
  assert.equal((await commerceTest("address",{remove:true},a)).status,200);
  assert.equal((await commerceTest("address",null,a)).data.address,null);
});
test("Guest status requires reference and phone and never includes private delivery fields",async()=>{
  const reference=crypto.randomUUID(), phone="9822222222";
  db.prepare("INSERT INTO royal_transfers (reference,total_paise,details) VALUES (?,?,?)")
    .run(reference,2500000,JSON.stringify({customer:"Private",address:"Private",phone,items:[{id:1,qty:1,name:"Example item",price:25000,opening:1}],discount:0}));
  assert.equal((await commerceTest("track",{reference},a)).status,404);
  assert.equal((await commerceTest("track",{reference,phone:"9822222221"})).status,404);
  const r=await commerceTest("track",{reference,phone:"+91 "+phone});
  assert.equal(r.status,200);
  assert.equal(r.data.total,2500000);
  assert.equal(r.data.paid,false);
  assert.doesNotMatch(JSON.stringify(r.data),/Private|opening|9822222222/);
  assert.equal((await commerceTest("bestsellers")).status,200);
});
test("Only the owner can edit or export revisions. Drafts are never published directly",async()=>{
  const draft={title:"Approved price proposal",rows:[{code:"RR-001",discount:10}]};
  assert.equal((await request("draft",draft,b)).status,403);
  assert.equal((await request("draft",{...draft,rows:[{code:"RR-001",discount:90}]})).status,400);
  assert.equal((await request("draft",draft)).status,200);
  assert.equal((await request("studio")).rows[0].n,1);
  assert.deepEqual(await request("revision",{id:1}),{status:200,...draft});
  assert.ok((await request("audit")).rows.length>=2);
  assert.equal((await request("audit",null,b)).status,403);
});


test("Promotion windows, scope, authorisation and cancellation",async()=>{
  const event={begins:Date.now()-5000,ends:Date.now()+60000,scope:"RR-1",title:"Winter Sale",theme:"gold",rate:9};
  assert.equal((await request("calendar",event,b)).status,403);
  for(const change of [{scope:"Unknown"},{ends:1},{rate:11},{rate:0},{title:"<script>"}])
    assert.equal((await request("calendar",{...event,...change})).status,400);
  assert.equal((await request("calendar",{...event,begins:Date.now()+30000})).status,200);
  assert.equal((await commerceTest("event")).data.sale,null);
  assert.equal((await request("calendar",event)).status,200);
  const current=(await commerceTest("event")).data.sale;
  assert.equal(current.rate,9);
  assert.equal((await request("calendar",{cancel:current.id})).status,200);
  assert.equal((await commerceTest("event")).data.sale,null);
  const totals=vm.runInNewContext(read(browser+"js/products.js")+"\n"+read(browser+"js/payments.js")+"\nbagTotals");
  const sample=[{id:1,price:900,originalPrice:1000,category:"Men"},{id:2,price:700,originalPrice:1000,category:"Women"}];
  const bag=sample.map(p=>({id:p.id,qty:1}));
  assert.equal(totals(bag,"",sample,event).discount,81);
  assert.equal(totals(bag,"ROYAL10",sample,event).discount,90);
  assert.equal(totals(bag,"",sample,{...event,scope:"Women"}).discount,0);
  assert.equal(totals(bag,"",sample,{...event,scope:"Men"}).discount,81);
});
test("Repeated subscription submissions are limited without retaining client IPs",async()=>{
  const actor={"cf-connecting-ip":"192.0.2.1"};
  for(let n=1;n<=6;n++)assert.equal((await commerceTest("subscribe",{consent:true,email:"sample@example.test"},actor)).status,n===6?429:200);
  assert.doesNotMatch(JSON.stringify(db.prepare("SELECT * FROM royal_limits").all()),/192\.0\.2\.1/);
});

test("Only a sold-out SKU can have a consented stock request. Access is owner-only.",async()=>{
  const sku="RR-002-01-01",payload={email:"new@example.test",sku,consent:true};
  const visit=(p=payload)=>commerceTest("restock",p);
  assert.equal((await visit({...payload,sku:"RR-000-01-01"})).status,400);
  assert.equal((await visit()).status,409);
  db.prepare("insert into royal_transfers(reference,total_paise,details) values(?,?,?)").run("stock-alert-test",3000,JSON.stringify({items:[{sku,qty:5}]}));
  assert.equal((await visit({...payload,consent:false})).status,400);
  assert.equal((await commerceTest("restock",payload,{},"https://unknown.example")).status,403);
  for(let i=0;i<2;i++)assert.equal((await visit()).status,200);
  assert.equal((await request("permissions",null,b)).status,403);
  const {alerts}=await request("permissions");
  assert.equal(alerts.length,1);assert.equal(alerts[0].held,5);
  db.exec("DELETE FROM royal_transfers WHERE reference='stock-alert-test'");
  assert.equal((await request("permissions")).alerts[0].held,0);
  const data={id:alerts[0].id};
  assert.equal((await request("clear-alert",data,{})).status,401);
  assert.equal((await request("clear-alert",data)).status,200);
  assert.deepEqual((await request("permissions")).alerts,[]);
});
test("Trending returns only recent aggregate product view rankings",async()=>{
  db.prepare("insert into royal_activity(day,kind,product,n) values(?,?,?,?)").run("2010-01-02","view",123,999);
  await request("metrics",{events:[["view",60],["view",60],["view",60],["impression",69]]},{});
  const r=await commerceTest("trending");
  assert.equal(r.status,200);assert.deepEqual(Object.keys(r.data),["ids"]);
  assert.ok(r.data.ids.includes(60));assert.ok(!r.data.ids.includes(123));
});

test("Owner recounts propagate to inventory, feed and order guard. No duplicate or stale edits",async()=>{
  const originCheck=await commerceTest("availability");
  const sku="RR-40832644-01-01",n=originCheck.data.inventory[sku];
  assert.ok(n>0);
  const payload={sku,id:40832644,count:0,checked:true,expected:n,version:0,reason:"Physical count"};
  const update=(props,user)=>request("recount",{...payload,...props},user);
  assert.equal((await update({},{})).status,401);
  assert.equal((await update({},b)).status,403);
  assert.equal((await update({checked:false})).status,400);
  assert.equal((await update({count:-1})).status,400);
  assert.equal((await update({expected:n+1})).status,409);
  assert.equal((await update({})).status,200);
  assert.equal((await update({})).status,409);
  const state=async()=> (await commerceTest("availability")).data.inventory[sku];
  assert.equal(await state(),0);
  const variant=async()=>await (await worker).fetch(new Request(origin+"/api/payments/inventory?id=40832644"),env);
  assert.equal((await (await variant()).json()).stock[sku],0);
  const feed=await (await (await worker).fetch(new Request(origin+"/catalogue.xml"),env)).text();
  assert.ok(feed.split(sku)[1]!==undefined);
  assert.ok(feed.split("<item>").find(item=>item.includes(sku)).includes("out_of_stock"));
  const stock=(await request("stockroom")).reserved.find(row=>row.sku===sku);
  assert.equal((await update({expected:0,count:n,version:stock.version})).status,200);
  assert.equal(await state(),n);
  assert.equal((await update({})).status,409);
  assert.equal((await request("alerts",null,{})).status,401);
  assert.equal((await request("alerts",null,b)).status,403);
  assert.equal((await request("alerts")).history[0].after_count,n);
});
test("Refund tracking requires a verified payment and a terminal order, with private provider reference",async()=>{
 const reference=crypto.randomUUID(),phone="9111111111";
 db.prepare("INSERT INTO royal_transfers (reference,total_paise,details) VALUES (?,?,?)").run(reference,10000,JSON.stringify({phone,items:[]}));
 const refund={source:"transfer",reference,provider:"rfnd_01",checked:true,state:"Initiated"};
 assert.equal((await request("refund",refund,b)).status,403);
 assert.equal((await request("refund",refund)).status,400);
 db.prepare("INSERT INTO royal_fulfilment (source,reference,stage,confirmed_at) VALUES ('transfer',?,'Cancelled',unixepoch())").run(reference);
 const done={...refund,state:"Completed"};
 assert.equal((await request("refund",done)).status,409);
 assert.equal((await request("refund",refund)).status,200);
 assert.equal((await request("refund",{...done,provider:"wrong_ref"})).status,409);
 assert.equal((await request("refund",done)).status,200);
 assert.equal((await request("refund",refund)).status,409);
 const tracking=(await commerceTest("track",{reference,phone})).data;
 assert.equal(tracking.refund,"Completed");assert.ok(!JSON.stringify(tracking).includes("rfnd_01"));
});

test("Operations totals and dated campaign snapshots are private and owner-only",async()=>{
  const report={day:"2026-01-01",photos:44,videos:6,photoPosts:6,videoPosts:4,scheduled:0,failed:1,impressions:329,remaining:0};
  assert.equal((await request("operations",null,{})).status,401);
  assert.equal((await request("campaign-report",report,b)).status,403);
  assert.equal((await request("campaign-report",{...report,photos:-1})).status,400);
  assert.equal((await request("campaign-report",report)).status,200);
  assert.deepEqual((await request("operations")).snapshot,report);
});
test("Self-service unsubscribe never discloses subscriber state",async()=>{
  const signup={email:"private@example.test",consent:true};
  await commerceTest("subscribe",signup);
  for(let i=0;i<2;i++)assert.deepEqual((await commerceTest("unsubscribe",signup)).data,{ok:true});
  assert.equal(db.prepare("SELECT count(*) n FROM royal_subscriptions WHERE email=?").get(signup.email).n,0);
});
test("Only the correct buyer can request a delivered order return, once, within seven days",async()=>{
  const reference=crypto.randomUUID(),phone="9988776655";
  db.prepare("INSERT INTO royal_transfers(reference,total_paise,details) VALUES(?,?,?)").run(reference,4500,JSON.stringify({phone,items:[]}));
  const details={source:"transfer",reference,confirm:true,stage:"Delivered",revision:0,courier:"",note:"",tracking:""};
  const data={reference,phone,reason:"Wrong item"};
  assert.equal((await commerceTest("return",data)).status,409);
  assert.equal((await request("fulfil",details)).ok,true);
  assert.equal((await commerceTest("track",data)).data.canReturn,true);
  assert.equal((await commerceTest("return",{...data,phone:"9988776656"})).status,404);
  assert.equal((await commerceTest("invoice",data)).status,404);
  db.prepare("UPDATE royal_deliveries SET delivered=unixepoch()-604801 WHERE reference=?").run(reference);
  assert.equal((await commerceTest("return",data)).status,409);
  db.prepare("UPDATE royal_deliveries SET delivered=unixepoch() WHERE reference=?").run(reference);
  for(let i=0;i<2;i++)assert.equal((await commerceTest("return",data)).status,200);
  assert.equal((await commerceTest("track",data)).data.stage,"Return requested");
  assert.equal((await request("order",details)).returnReason,"Wrong item");
  assert.equal(db.prepare("SELECT count(*) n FROM royal_return_requests WHERE reference=?").get(reference).n,1);
});
test("Tax documents block missing data, conserve paise, stay private and render once per paid sale",async()=>{
  const source=script.replaceAll("20AAICE2786L1ZG","00AAAAA0000A1Z0")+"\nexport {issueInvoice,taxPDF,fiscalData,serviceEvent,flushDispatch,gatewayStatus};";
  const svc=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
  const reference=crypto.randomUUID(),phone="9777777777";
  const details={customer:"TEST ONLY",address:"Illustrative address 110001",phone,items:[{id:1,sku:"example",qty:2,name:"Test product",originalPrice:75,price:60,couponPaise:800},{id:2,sku:"example",qty:1,name:"Second test",originalPrice:50,price:40,couponPaise:300}],discount:11};
  const row={reference,paid:1,total_paise:14900,details:JSON.stringify(details)};
  db.prepare("INSERT INTO royal_transfers (reference,total_paise,details) VALUES(?,?,?)").run(reference,row.total_paise,row.details);
  db.prepare("INSERT INTO royal_fulfilment(source,reference,confirmed_at) VALUES('transfer',?,unixepoch())").run(reference);
  assert.equal(svc.fiscalData(env,row),undefined);
  // This synthetic calculation fixture is isolated from production and is never issued as a sale.
  const t={approved:true,registrationVerified:true,requiresIRN:false,requiresSignature:false,type:"domestic-b2c-inclusive",gstin:"00AAAAA0000A1Z0",address:"Invalid sample for test only",stateTax:"SGST",interstate:["01"],declaration:"Test only. Invalid for tax purposes.",destinations:{"110001":{code:"00",state:"Sample"}},skus:{example:{hsn:"0000",rateBps:1234}}};
  const demo={...env,RR_GST_PROFILE:JSON.stringify(t)};
  const snap=svc.fiscalData(demo,row);
  assert.equal(snap.lines.reduce((a,l)=>a+l.base+l.cgst+l.sgst+l.igst,0),row.total_paise);
  assert.ok(snap.lines[0].cgst>0&&snap.lines[0].igst===0);
  t.destinations["110001"].code="01";
  assert.ok(svc.fiscalData({...env,RR_GST_PROFILE:JSON.stringify(t)},row).lines[0].igst>0);
  for(let i=0;i<2;i++)await svc.issueInvoice(demo,row);
  assert.equal(db.prepare("SELECT count(*) n FROM royal_tax_docs WHERE reference=?").get(reference).n,1);
  assert.equal((await commerceTest("invoice",{reference,phone:"9777777778"})).status,404);
  const result=await (await worker).fetch(new Request(origin+"/api/commerce/invoice",{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({reference,phone})}),env);
  assert.equal(result.headers.get("Content-Type"),"application/pdf");
  const bytes=await result.text();
  assert.ok(bytes.startsWith("%PDF-1.4")&&bytes.includes("149.00")&&bytes.endsWith("%%EOF\n"));
  if(process.env.TEST_PDF)require("node:fs").writeFileSync(process.env.TEST_PDF,bytes);
  const buyer={...details,invoiceRequested:true,buyerGstin:"20AAICE2786L1ZG",business:"Illustrative recipient",billing:"Test billing address, 110001"};
  const b2b={...row,details:JSON.stringify(buyer)};
  assert.equal(svc.fiscalData(demo,b2b),undefined);
  t.type="domestic-inclusive";t.destinations["110001"].code="20";t.interstate=["20"];
  t.businessApprovals={[reference]:{approved:true,regularDomestic:true,placeOfSupply:"20",gstin:buyer.buyerGstin,name:buyer.business,
    totalPaise:b2b.total_paise,requiresIRN:false,requiresSignature:false}};
  const profile=()=>({...env,RR_GST_PROFILE:JSON.stringify(t)});
  const document=svc.fiscalData(profile(),b2b);
  assert.equal(document.customerGstin,buyer.buyerGstin);
  const pdf=svc.taxPDF({reference,issued:1734500000,id:2,fiscal:"2425",snapshot:JSON.stringify(document)});
  for(const text of ["Illustrative recipient","Customer GSTIN",buyer.buyerGstin,"Test billing address","IGST"])assert.ok(pdf.includes(text));
  t.businessApprovals[reference].requiresIRN=true;
  assert.equal(svc.fiscalData(profile(),b2b),undefined);
});
test("Message opt-in, retry on throttling and provider acceptance are distinct, never charged",async()=>{
  const sdk=await import("data:text/javascript;base64,"+Buffer.from(script+"\nexport {serviceEvent,flushDispatch};").toString("base64"));
  const reference=crypto.randomUUID(), mock={...env,RR_MESSAGES:JSON.stringify({approved:true,freeOnly:true,email:{enabled:true,from:"test@example.test"}}),RESEND_API_KEY:"simulation"};
  const data={email:"test@example.test",phone:"9666666666",items:[]};
  db.prepare("INSERT INTO royal_transfers(reference,total_paise,details) VALUES(?,?,?)").run(reference,4500,JSON.stringify(data));
  let n=0;
  const old=global.fetch;
  try{
    global.fetch=async(u,opts)=>{n++;assert.equal(u,"https://api.resend.com/emails");return n===1?Response.json({},{status:429}):Response.json({id:"local"});};
    await sdk.serviceEvent(mock,reference,"Order placed");assert.equal(n,0);
    db.prepare("UPDATE royal_transfers SET details=? WHERE reference=?").run(JSON.stringify({...data,notify:true}),reference);
    await sdk.serviceEvent(mock,reference,"Order placed");assert.equal(n,1);
    db.exec("UPDATE royal_dispatch SET next_try=unixepoch()");
    await sdk.flushDispatch(mock);await sdk.serviceEvent(mock,reference,"Order placed");
    assert.equal(n,2);assert.equal(db.prepare("SELECT status FROM royal_dispatch WHERE reference=?").get(reference).status,"accepted");
  }finally{global.fetch=old;}
});
test("Signed failed, pending and captured events are idempotent. Full refund requires owner and cannot repeat",async()=>{
  const old=global.fetch,reference=crypto.randomUUID();
  const testEnv={...env,RAZORPAY_MODE:"test",RAZORPAY_KEY_ID:"rzp_test_dummy",RAZORPAY_KEY_SECRET:crypto.randomUUID(),RAZORPAY_WEBHOOK_SECRET:crypto.randomUUID(),RR_REFUNDS:"enabled"};
  const w=await worker;
  const p={amount:123400,amount_refunded:0,currency:"INR",order_id:"order_1xyz",id:"pay_1xyz",status:"captured",captured:true};
  db.prepare("INSERT INTO royal_orders (reference,mode,order_id,method,consent,total_paise,now_paise,delivery_paise,details) VALUES(?,'test',?,'online',0,?,?,0,'{}')").run(reference,p.order_id,p.amount,p.amount);
  const payment=async status=>{
    const body=JSON.stringify({event:"payment."+status,payload:{payment:{entity:{...p,status,captured:status==="captured"}}}});
    const sig=require("node:crypto").createHmac("sha256",testEnv.RAZORPAY_WEBHOOK_SECRET).update(body).digest("hex");
    return w.fetch(new Request(origin+"/api/payments/webhook",{method:"POST",headers:{"X-Razorpay-Signature":sig},body}),testEnv);
  };
  for(const state of ["failed","authorized","authorized"]){
    assert.equal((await payment(state)).status,200);
    assert.equal(db.prepare("SELECT captured_at FROM royal_orders WHERE reference=?").get(reference).captured_at,null);
  }
  const call=(name,actor=owner)=>w.fetch(new Request(origin+"/api/store/"+name,{method:"POST",headers:{origin,...actor,"Content-Type":"application/json"},body:JSON.stringify({reference,checked:true})}),testEnv);
  let charges=0;
  try{
    global.fetch=async u=>{
      if(u.endsWith("/payments"))return Response.json({items:[p]});
      if(!u.endsWith("/refund"))return Response.json(p);
      charges++;return Response.json({id:"rfnd_local",payment_id:p.id,currency:"INR",amount:p.amount,status:"processed"});
    };
    assert.equal((await (await call("reconcile")).json()).state,"captured");
    assert.equal((await payment("captured")).status,200);
    assert.equal((await call("gateway-refund")).status,409);
    db.prepare("INSERT INTO royal_fulfilment(source,reference,stage) VALUES('online',?,'Cancelled')").run(reference);
    assert.equal((await call("gateway-refund",{})).status,401);
    assert.equal((await call("gateway-refund")).status,200);
    assert.equal((await call("gateway-refund")).status,409);assert.equal(charges,1);
  }finally{global.fetch=old;}
});


test("PINs verify place separately from real prepaid, pickup and ETA eligibility",async()=>{
  for(const pin of ["100000","001234","1e5000","11000"])assert.equal((await commerceTest("delivery",{pin})).status,400);
  const r=(await commerceTest("delivery",{pin:"110001"})).data;
  assert.equal(r.area,"New Delhi");assert.equal(r.prepaid,null);assert.equal(r.cod,false);assert.equal(r.eta,null);
  const api=await import("data:text/javascript;base64,"+Buffer.from(script+"\nexport {postalPlace,listedPins,deliveryResult};").toString("base64"));
  assert.equal(api.listedPins.size,19238);
  for(const pin of api.listedPins)assert.ok(api.postalPlace(pin)?.state&&api.postalPlace(pin).area,pin);
  const old=global.fetch;
  const demo={RR_LOGISTICS:"approved-free",DELHIVERY_TOKEN:"local"};
  try{
    global.fetch=async()=>Response.json({delivery_codes:[{postal_code:{pin:110001,pre_paid:"Y",pickup:"N"}}]});
    const result=await api.deliveryResult(demo,"110001");
    assert.equal(result.prepaid,true);assert.equal(result.pickup,false);assert.equal(result.eta,null);
    assert.equal((await api.deliveryResult(demo,"400001")).prepaid,null);
    global.fetch=async()=>{throw Error("offline")};
    assert.equal((await api.deliveryResult(demo,"110001")).prepaid,null);
  }finally{global.fetch=old;}
});

test("Address book keeps existing deliveries, isolates accounts and detects concurrent edits",async()=>{
  const owner=who("address-owner","buyer@example.test");
  const other=who("address-other","buyer@example.test");
  const service=await import("data:text/javascript;base64,"+Buffer.from(script+"\nexport {customerKey};").toString("base64"));
  const key=await service.customerKey(new Request(origin,{headers:owner}));
  const address={customer:"Buyer",address:"Previous address",phone:"9777777777",pin:"828110"};
  db.prepare("INSERT INTO royal_addresses(customer_key,delivery) VALUES(?,?)").run(key,JSON.stringify(address));
  const read=async()=> (await commerceTest("address",null,owner)).data;
  const change=async d=>(await commerceTest("address",d,owner)).status;
  const legacy=await read();assert.deepEqual(legacy.address,address);
  const second={...address,address:"New delivery address",pin:"400001"};
  assert.equal(await change(second),200);assert.equal(await change(second),200);
  assert.equal((await commerceTest("address",null,other)).data.addresses.length,0);
  const result=await read();
  assert.equal(result.addresses.length,2);
  const id=result.addresses[1].id;
  assert.equal(await change({revision:result.revision,primary:true,id}),200);
  assert.deepEqual((await read()).address,second);
  assert.equal(await change({revision:result.revision,remove:true,id}),409);
  assert.equal(await change({id,...second,customer:"Updated"}),200);
  assert.equal((await read()).address.customer,"Updated");
  assert.equal(await change({id,remove:true}),200);
  assert.deepEqual((await read()).address,address);
  assert.equal((await commerceTest("address",second,owner,"https://elsewhere.test")).status,403);
  for(let i=1;i<8;i++)assert.equal(await change({...second,address:"Another address "+i}),200);
  assert.equal(await change(second),409);
  assert.equal((await read()).addresses.length,8);
});
test("GST request, company name and GSTIN follow validation without changing GST-inclusive totals",async()=>{
 const t=await import("data:text/javascript;base64,"+Buffer.from(script+"\nexport {validTaxNumber};").toString("base64"));
 assert.ok(t.validTaxNumber("20AAICE2786L1ZG"));assert.ok(!t.validTaxNumber("20AAICE2786L1ZH"));
 const shop={...env,ROYAL_RAZORPAY_LINK:"https://razorpay.me/@royalranchluxury",ROYAL_BANK:JSON.stringify({enabled:true,account:"1234567890",ifsc:"TEST0000001",payee:"Test",name:"Bank",branch:"City"})};
 const ref=crypto.randomUUID();
 const data={reference:ref,mode:"hosted",cart:[{id:40839993,qty:1,colour:byProduct().colours[0],size:byProduct().sizes[0]}],
   method:"online",promo:"",expectedTotal:byProduct().price,customer:"Sample",phone:"9777777777",address:"Test address",pin:"828110",gift:false,note:"",
   invoiceRequested:true,business:"Test only",buyerGstin:"20AAICE2786L1ZG"};
 function byProduct(){return require("../"+(browser||"")+"js/products.js").products.find(p=>p.id===40839993);}
 async function send(extra){return (await worker).fetch(new Request(origin+"/api/payments/hosted",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({...data,...extra})}),shop);}
 for(const payload of [{buyerGstin:"invalid"},{invoiceRequested:false},{business:""},{expectedTotal:1}])assert.equal((await send(payload)).status,400);
 assert.equal((await send({})).status,200);
 const sale=db.prepare("SELECT * FROM royal_transfers WHERE reference=?").get(ref);
  assert.equal(sale.total_paise,byProduct().price*100);
  assert.ok(!(await request("operations")).invoiceRequests.some(row=>row.reference===ref));
 assert.equal(JSON.parse(sale.details).buyerGstin,data.buyerGstin);
 assert.equal((await send({})).status,200);
  assert.equal(db.prepare("SELECT count(*) n FROM royal_transfers WHERE reference=?").get(ref).n,1);
  db.prepare("INSERT INTO royal_fulfilment (source,reference,stage,confirmed_at) VALUES ('transfer',?,'Packing',unixepoch())").run(ref);
  const queue=(await request("operations")).invoiceRequests;
  assert.ok(queue.some(row=>row.reference===ref&&row.business===1));
  assert.ok(!JSON.stringify(queue).includes(data.buyerGstin));
  assert.equal((await request("issue-invoice",{reference:ref},a)).status,403);
  assert.equal((await request("issue-invoice",{reference:ref})).status,409);
});
test("Multi-state PIN and carrier replies keep remote and unserviceable areas distinct",async()=>{
 const api=await import("data:text/javascript;base64,"+Buffer.from(script+"\nexport {deliveryResult};").toString("base64"));
 for(const [pin,state] of Object.entries({"828110":"Jharkhand","400001":"Maharashtra","560001":"Karnataka","194101":"Ladakh","600001":"Tamil Nadu","700001":"West Bengal","682001":"Kerala","110001":"Delhi"})){
   const q=await api.deliveryResult({},pin);assert.equal(q.state,state);assert.equal(q.prepaid,null);assert.equal(q.eta,null);
 }
 const demo={RR_LOGISTICS:"approved-free",RR_QUOTE_TOKEN:"local",RR_QUOTE_URL:"https://example.test/quote"};
 const old=global.fetch;
 try{
   const quote={pin:"828110",currency:"INR",validUntil:Date.now()+300000,prepaid:true,standard:true,express:false,pickup:true,remoteRestricted:false,charge:0,dispatch:"2098-01-01",eta:"2098-01-03"};
   global.fetch=async()=>Response.json(quote);
   const yes=await api.deliveryResult(demo,quote.pin);assert.equal(yes.standard,true);assert.equal(yes.eta,quote.eta);assert.equal(yes.charge,0);
   quote.remoteRestricted=true;
   const restricted=await api.deliveryResult(demo,quote.pin);assert.equal(restricted.eta,null);assert.equal(restricted.charge,null);
   Object.assign(quote,{prepaid:false,standard:false,remoteRestricted:true});
   const no=await api.deliveryResult(demo,quote.pin);assert.equal(no.prepaid,false);assert.equal(no.eta,null);assert.equal(no.remote,true);
   quote.validUntil=1;
   assert.equal((await api.deliveryResult(demo,quote.pin)).source,"directory");
 }finally{global.fetch=old;}
});

test("Grievances have a private receipt, restricted evidence and an owner response history",async()=>{
 const storage=new Map();
 const site={...env,BUCKET:{
   put:async(k,v)=>storage.set(k,v),get:async k=>({body:storage.get(k)}),delete:async k=>storage.delete(k)
 }};
 const code=crypto.randomUUID().replaceAll("-","");
 const image=readFileSync(__dirname+"/../"+browser+"images/touch-icon.png");
 const send=(file,source=origin,other={})=>{
   const form=new FormData();
   const d={code,customer:"Example User",mobile:"+91 9444444444",email:"user@example.test",order:"RR-1",
     category:"Delivery",description:"Where is this package?",consent:"yes",...other};
   for(const k in d)form.set(k,d[k]);
   if(file)form.set("evidence",file,"review.png");
   return worker.then(w=>w.fetch(new Request(origin+"/api/grievance/submit",{method:"POST",body:form,headers:{"origin":source,"X-Royal-Care":"1"}}),site));
 };
 const track=(reference,code)=>worker.then(w=>w.fetch(new Request(origin+"/api/grievance/track",{method:"POST",
   body:JSON.stringify({reference,code}),headers:{origin,"X-Royal-Care":"1","Content-Type":"application/json"}}),site));
 assert.equal((await send(null,"https://other.example")).status,403);
 for(const patch of [{customer:""},{email:"wrong"},{description:""},{mobile:"123"},{category:"?"},{consent:"no"},{order:"<img>"},{code:"abc"}])
   assert.equal((await send(null,origin,patch)).status,400);
 assert.equal((await send(new Blob(["No"],{type:"image/png"}))).status,400);
 assert.equal((await send(new Blob([new Uint8Array(2150000)],{type:"image/jpeg"}))).status,413);
 const made=await send(new Blob([image],{type:"image/png"}));
 assert.equal(made.status,201);assert.equal(made.headers.get("cache-control"),"no-store");
 const receipt=await made.json(),{reference}=receipt;
 assert.match(reference,/^RR-G-[A-F0-9]{12}$/);
 assert.equal(receipt.acknowledgement-receipt.submitted,172800);
 assert.equal(storage.size,1);
 assert.equal((await (await send()).json()).reference,reference);
 assert.notEqual(db.prepare("SELECT tracker FROM royal_grievances WHERE reference=?").get(reference).tracker,code);
 assert.equal((await track(reference,"b".repeat(32))).status,404);
 for(const path of ["grievances","grievance","respond","evidence"]){
   assert.equal((await request(path,{reference},{})).status,401);
   assert.equal((await request(path,{reference},a)).status,403);
 }
 assert.equal((await request("grievances",{offset:0})).rows[0].reference,reference);
 assert.equal((await request("grievance",{reference})).evidence,true);
 const file=await (await worker).fetch(new Request(origin+"/api/store/evidence",{method:"POST",body:JSON.stringify({reference}),
   headers:{origin,"content-type":"application/json",...owner}}),site);
 assert.equal(file.status,200);assert.match(file.headers.get("content-disposition"),/^attachment/);
 assert.deepEqual(Buffer.from(await file.arrayBuffer()),image);
 const reply={reference,state:"Acknowledged",revision:0,response:"Received, we will check."};
 assert.equal((await request("respond",reply)).ok,true);
 assert.equal((await request("respond",reply)).status,409);
 assert.equal((await request("respond",{...reply,revision:1,response:"Delivered.",state:"Resolved"})).ok,true);
 const record=await (await track(reference,code)).json();
 assert.equal(record.state,"Resolved");assert.equal(record.history.length,2);
 assert.doesNotMatch(JSON.stringify(record),/9444444444|example.test|Where is|review.png|evidence|tracker|Example User/);
 const without=await send(null,origin,{code:crypto.randomUUID().replaceAll("-",""),order:""});
 assert.equal(without.status,201);assert.equal(storage.size,1);
});
test("GeoNames separates the city, district, state and country and leaves ambiguous districts editable",async()=>{
  const readPlace=async pin=>(await commerceTest("delivery",{pin})).data;
  const kochi=await readPlace("682001");
  assert.deepEqual([kochi.city,kochi.district,kochi.state,kochi.country],["Kochi","Ernakulam","Kerala","India"]);
  const delhi=await readPlace("110001");assert.equal(delhi.city,"New Delhi");assert.ok(delhi.district.includes("Central Delhi"));
  const dhanbad=await readPlace("828110");assert.equal(dhanbad.city,"Dhanbad");assert.equal(dhanbad.district,"Dhanbad");
  assert.equal((await readPlace("194101")).state,"Ladakh");
});

test("Only matched prepaid quotes allow selection, and a stale quote never sets an ETA or fee",async()=>{
  const api=await import("data:text/javascript;base64,"+Buffer.from(script+"\nexport {deliveryResult,chooseRoute,shipmentUpdate};").toString("base64"));
  const old=global.fetch;
  const pin="110001", validUntil=Date.now()+60000;
  const q={pin,validUntil,currency:"INR",options:["Delhivery","Safexpress","VRL Logistics","DTDC"].map((carrier,i)=>({
    carrier,standard:true,prepaid:true,remoteRestricted:i===0,charge:[0,50,25,25][i],dispatch:"2098-01-01",eta:"2098-01-0"+(9-i)
  }))};
  assert.equal(api.chooseRoute(q,pin).carrier,"DTDC");
  assert.equal(api.chooseRoute({...q,currency:"USD"},pin),null);
  assert.equal(api.chooseRoute({...q,validUntil:0},pin),null);
  assert.equal(api.chooseRoute(q,"400001"),null);
  const config={RR_LOGISTICS:"approved-free",RR_QUOTE_TOKEN:"mock",RR_QUOTE_URL:"https://example.test/quote"};
  try{
    global.fetch=async()=>Response.json(q);
    const yes=await api.deliveryResult(config,pin);assert.equal(yes.source,"DTDC");assert.equal(yes.charge,25);assert.equal(yes.eta,"2098-01-06");
    q.options.forEach(v=>v.prepaid=false);
    assert.equal((await api.deliveryResult(config,pin)).prepaid,false);
    q.options.pop();
    assert.equal((await api.deliveryResult(config,pin)).prepaid,null);
    q.validUntil=1;
    assert.equal((await api.deliveryResult(config,pin)).eta,null);
  }finally{global.fetch=old;}
});
test("Only authenticated, recent AWB data is eligible for courier display",async()=>{
  const api=await import("data:text/javascript;base64,"+Buffer.from(script+"\nexport {shipmentUpdate};").toString("base64"));
  const row={stage:"Shipped",paid:1,tracking:"T12345",courier:"VRL"};
  const cfg={RR_TRACKING:"approved",RR_SHIPMENT_URL:"https://example.test/track",RR_SHIPMENT_TOKEN:"mock"};
  const reply={carrier:"VRL Logistics",awb:"T12345",status:"In transit",checkedAt:Date.now(),eta:"2098-01-01"};
  const old=global.fetch;let calls=0;
  try{
    global.fetch=async(_,options)=>{
      calls++;assert.deepEqual(JSON.parse(options.body),{carrier:"VRL Logistics",awb:"T12345"});return Response.json(reply);
    };
    assert.equal(await api.shipmentUpdate({},row),null);
    assert.equal(await api.shipmentUpdate(cfg,{...row,paid:null}),null);
    assert.equal(calls,0);
    assert.equal((await api.shipmentUpdate(cfg,row)).eta,"2098-01-01");
    reply.awb="OTHER";assert.equal(await api.shipmentUpdate(cfg,row),null);
    reply.awb=row.tracking;reply.checkedAt=0;assert.equal(await api.shipmentUpdate(cfg,row),null);
    reply.checkedAt=Date.now();reply.status="Delivered";assert.equal((await api.shipmentUpdate(cfg,row)).eta,null);
    reply.status="Untrusted";assert.equal(await api.shipmentUpdate(cfg,row),null);
    global.fetch=async()=>{throw Error("Unavailable");};
    assert.equal(await api.shipmentUpdate(cfg,row),null);
  }finally{global.fetch=old;}
});

test("Incident inbox limits browser input, groups repeats, escalates and permits owner resolution only",async()=>{
  const send=(payload,caller=origin)=>worker.then(w=>w.fetch(new Request(origin+"/api/report",{
    method:"POST",body:JSON.stringify(payload),headers:{Origin:caller,"X-Store-Report":"1","Content-Type":"application/json"}}),env));
  const input={kind:"checkout",area:"product",product:1};
  assert.equal((await send({...input,email:"test@example.test"})).status,400);
  assert.equal((await send({...input,kind:"failed"})).status,400);
  assert.equal((await send({...input,product:99999999})).status,400);
  assert.equal((await send(input,"https://other.example")).status,403);
  for(let n=0;n<2;n++)assert.equal((await send(input)).status,202);
  const list=()=>request("alerts").then(x=>x.incidents.items.filter(i=>i.kind==="checkout"&&i.source==="browser"&&i.product===1));
  const open=await list();assert.equal(open.length,1);
  assert.equal(open[0].hits,2);
  const id=open[0].id;
  db.prepare("UPDATE royal_incidents SET opened=unixepoch()-901 WHERE id=?").run(id);
  assert.equal((await list())[0].priority,"Escalated");
  assert.equal((await request("resolve-incident",{id,hits:2},{})).status,401);
  assert.equal((await request("resolve-incident",{id,hits:1})).status,409);
  assert.equal((await request("resolve-incident",{id,hits:2})).status,200);
  assert.equal((await list()).length,0);
  const res=await (await worker).fetch(new Request(origin+"/api/health"),env);
  assert.equal(res.status,200);assert.deepEqual(await res.json(),{available:true});
});
test("Support enquiries issue one private ticket and a redacted owner alert even on retry",async()=>{
  const code=crypto.randomUUID().replaceAll("-","");
  async function submit(){
    const form=new FormData();
    const fields={customer:"Example Test",email:"demo@example.test",mobile:"9234567890",code,category:"Product enquiry",description:"Test the product enquiry flow",consent:"yes"};
    for(const k in fields)form.set(k,fields[k]);
    const res=await (await worker).fetch(new Request(origin+"/api/grievance/submit",{method:"POST",body:form,headers:{origin,"X-Royal-Care":"1"}}),env);
    return res.json();
  }
  const a=await submit(),b=await submit();
  assert.match(a.reference,/^RR-G-[A-F0-9]{12}$/);assert.equal(a.reference,b.reference);
  const reports=(await request("alerts")).incidents.items.filter(i=>i.reference===a.reference);
  assert.equal(reports.length,1);assert.equal(reports[0].kind,"enquiry");assert.equal(reports[0].hits,1);
  assert.doesNotMatch(JSON.stringify(reports),/9234567890|example.test|Test the product/i);
  assert.equal(JSON.stringify(reports).includes(code),false);
});

test("Browser reports never include delivery fields or a full page address",async()=>{
 const events=[];
 const source=read(browser+"js/main.js");
 const fragment=source.slice(source.indexOf("const reportedIssues="),source.indexOf("async function showPin"));
 const context={page:"product",document:{body:{dataset:{productId:"1"}}},location:{protocol:"https:",href:"https://example.test/private#secret"},directFile:false,
  productById:id=>({id:Number(id)}),fetch:async(url,o)=>{events.push({url,body:JSON.parse(o.body)});return {status:202};}};
 vm.runInNewContext(fragment+';reportShoppingIssue("image");reportShoppingIssue("image");',context);
 assert.deepEqual(events,[{url:"/api/report",body:{kind:"image",area:"product",product:1}}]);
});
test("The support form selects only trusted ticket topics and existing products",()=>{
 const form={elements:{category:{},description:{}}};
 const ctx={document:{body:{dataset:{page:"support"}},getElementById:id=>id==="complaint-form"?form:{}},
  window:{addEventListener(){}},location:{search:"?topic=product&item=1"},URLSearchParams,productById:id=>id===1?{name:"Example style"}:null};
 vm.runInNewContext(read(browser+"js/grievance.js"),ctx);
 assert.equal(form.elements.category.value,"Product enquiry");
 assert.equal(form.elements.description.value,"RR-1 · Example style\n");
});
