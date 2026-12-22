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
  const doc=read(browser+"admin.html");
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
    for(const key of ["home","listings","pricing","customers","orders","growth","payments","reports","fbm","support","advertising","mdirect","portal","search"]){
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
