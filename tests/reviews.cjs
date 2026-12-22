// No external services. The test database and fake owner exist for this process only.
const {test,after}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {DatabaseSync}=require("node:sqlite");
const code=require("../tools/payment-server.cjs");
const worker=import("data:text/javascript;base64,"+Buffer.from(code).toString("base64")).then(m=>m.default);
const db=new DatabaseSync(":memory:");
after(()=>db.close());
for (const tag of ["0000_orders","0001_transfers","0002_reviews"]) {
  db.exec(readFileSync(__dirname+"/../payments/"+tag+".sql","utf8"));
}
const env={REVIEW_OWNER_EMAIL:"owner@store.example",DB:{prepare(sql){
  const q=db.prepare(sql);
  return {bind(...v){return {first:()=>q.get(...v),all:()=>({results:q.all(...v)}),run:()=>({meta:q.run(...v)})}},
    all:()=>({results:q.all()})};
}}};
const owner={"oai-authenticated-user-id":"authorised","oai-authenticated-user-email":"OWNER@store.example"};
const origin="https://store.example";
async function api(route,data,extra={},settings=env){
  const res=await (await worker).fetch(new Request(origin+"/api/reviews/"+route,{
    method:data?"POST":"GET",headers:{Origin:origin,"Content-Type":"application/json",...extra},
    body:data ? JSON.stringify(data):undefined
  }),settings);
  assert.equal(res.headers.get("cache-control"),"no-store");
  return {status:res.status,...await res.json()};
}
const admin=(route,data)=>api("admin/"+route,data,owner);
const info=JSON.stringify({items:[{id:1,qty:1},{id:1,qty:2},{id:2,qty:1}],phone:"+91 98765 43210",customer:"Private buyer",address:"Private address"});
function transfer(){
  const reference=crypto.randomUUID();
  db.prepare("INSERT INTO royal_transfers(reference,total_paise,details) VALUES (?,?,?)").run(reference,100000,info);
  return reference;
}
const buyer={product:1,stars:2,comment:"Nice fabric but too long.",phone:"9876543210",consent:true};
const verify=(reference,product=1)=>admin("verify",{reference,product,confirmed:true});
const decide=(row,state)=>admin("decide",{id:row.id,revision:row.revision,state});
const queue=async state=>(await admin("list",{state})).reviews;

test("Every owner operation requires a trusted sign-in and the allowlisted account",async()=>{
  for(const name of ["list","order","verify","decide","preview"]){
    const path="admin/"+name;
    assert.equal((await api(path,{...owner})).status,401);
    assert.equal((await api(path,{},{"oai-authenticated-user-email":env.REVIEW_OWNER_EMAIL})).status,401);
    assert.equal((await api(path,{}, {...owner,"oai-authenticated-user-email":"elsewhere@store.example"})).status,403);
    assert.equal((await api(path,{},owner,{DB:env.DB})).status,403);
    assert.equal((await api(path,{}, {...owner,Origin:"https://other.example"})).status,403);
    assert.equal((await api(path)).status,404);
  }
  assert.equal((await api("submit",buyer,{Origin:"https://wrong.example"})).status,403);
  assert.equal((await api("submit",{comment:"x".repeat(9000)})).status,413);
});
test("Random owner preview stays within bounds and never creates reviews",async()=>{
  const draws=new Set();
  for(let i=0;i<40;i++){
    const r=await admin("preview",{});
    assert.ok(r.simulated);
    assert.ok(r.rated>=60&&r.rated<=80);
    assert.ok(r.counted>=50&&r.counted<=80);
    assert.equal(new Set(r.samples.map(x=>x.id)).size,r.rated);
    assert.equal(r.samples.filter(x=>x.demoCount!==null).length,r.counted);
    assert.ok(r.samples.every(x=>x.demoStars>=3&&x.demoStars<=5&&
      (x.demoCount===null||Number.isInteger(x.demoCount)&&x.demoCount>=16&&x.demoCount<=28)));
    draws.add(JSON.stringify(r.samples));
  }
  assert.ok(draws.size>1);
  assert.equal(db.prepare("SELECT count(*) AS n FROM royal_reviews").get().n,0);
  assert.deepEqual((await api("summary")).ratings,[]);
});
test("Pending transfers cannot submit. Owner verification is per order and purchased product",async()=>{
  const reference=transfer();
  const data={...buyer,reference};
  assert.equal((await api("submit",data)).status,422);
  const order=await admin("order",{reference});
  assert.equal(order.items.length,2);
  assert.equal(order.items[0].qty,3);
  assert.equal(order.lastFour,"3210");
  assert.doesNotMatch(JSON.stringify(order),/Private buyer|98765|Private address/);
  assert.equal((await admin("verify",{reference,product:1})).status,400);
  assert.equal((await verify(reference,3)).status,400);
  assert.equal((await verify(crypto.randomUUID())).status,404);
  assert.equal((await verify(reference)).items[0].state,"eligible");
  for(const change of [{phone:"9123456789"},{reference:crypto.randomUUID()},{product:2},{product:3},{phone:9876543210}]){
    assert.equal((await api("submit",{...data,...change})).status,422);
  }
  for(const change of [{stars:0},{stars:6},{stars:1.5},{stars:"5"},{comment:"   "},{comment:"x".repeat(1001)},
    {comment:reference},{comment:"My number is 98765 43210"},{consent:false},{consent:"true"}]){
    assert.equal((await api("submit",{...data,...change})).status,400);
  }
  const submissions=await Promise.all([api("submit",{...data,state:"approved",approved:true}),api("submit",data)]);
  assert.deepEqual(submissions.map(x=>x.status).sort(),[201,409]);
  assert.equal((await verify(reference)).items[0].state,"pending");
  assert.equal((await queue("pending")).length,1);
  assert.deepEqual((await api("list?product=1")).reviews,[]);
  assert.deepEqual((await api("summary")).ratings,[]);
  assert.equal((await api("submit",{...data,stars:5})).status,409);
});
test("Only owner approval counts. Hiding, restoring and stale decisions preserve the original comment",async()=>{
  const row=(await queue("pending"))[0];
  assert.equal((await decide(row,"approved")).status,200);
  assert.equal((await decide(row,"hidden")).status,409);
  assert.deepEqual((await api("list?product=1")).reviews,[{stars:2,comment:buyer.comment}]);
  assert.deepEqual((await api("summary")).ratings,[{product_id:1,count:1,average:2}]);
  const reference=transfer();
  await verify(reference);
  assert.equal((await api("submit",{...buyer,reference,stars:5})).status,201);
  assert.equal((await api("summary")).ratings[0].average,2);
  await decide((await queue("pending"))[0],"approved");
  assert.deepEqual((await api("summary")).ratings,[{product_id:1,count:2,average:3.5}]);
  const second=(await queue("approved"))[0];
  assert.equal((await decide(second,"hidden")).status,200);
  assert.deepEqual((await api("summary")).ratings,[{product_id:1,count:1,average:2}]);
  assert.equal((await decide((await queue("hidden"))[0],"approved")).status,200);
  assert.equal((await api("summary")).ratings[0].average,3.5);
});
test("Only live, captured Razorpay orders permit merchant verification",async()=>{
  for(const [mode,paid] of [["test",true],["live",false],["live",true]]){
    const ref=crypto.randomUUID();
    db.prepare(`INSERT INTO royal_orders(reference,mode,method,consent,total_paise,now_paise,delivery_paise,details,payment_id,captured_at)
      VALUES (?,?,'online',0,100000,100000,0,?,?,?)`).run(ref,mode,info,paid?crypto.randomUUID():null,paid?10:null);
    const ok=mode==="live"&&paid;
    assert.equal((await verify(ref)).status,ok?200:404);
    if(ok) assert.equal((await api("submit",{...buyer,reference:ref,stars:1})).state,"pending");
  }
});
test("Published pagination carries no purchase details. Only accepted product IDs work.",async()=>{
  for(let n=0;n<7;n++){
    const reference=transfer();
    await verify(reference,2);
    await api("submit",{...buyer,reference,product:2,comment:"Review number "+n});
    const pending=(await queue("pending")).find(x=>x.product_id===2);
    await decide(pending,"approved");
  }
  const first=await api("list?product=2");
  assert.equal(first.reviews.length,5);
  const rest=await api("list?product=2&before="+first.next);
  assert.equal(rest.reviews.length,2);
  assert.equal(rest.next,null);
  assert.equal(new Set([...first.reviews,...rest.reviews].map(x=>x.comment)).size,7);
  assert.doesNotMatch(JSON.stringify(first),/ref|phone|source|buyer|@|moderated|submitted|suffix/i);
  assert.equal((await api("list?product=3&before=oops")).status,400);
  assert.equal((await api("list?product=5000")).status,404);
});
