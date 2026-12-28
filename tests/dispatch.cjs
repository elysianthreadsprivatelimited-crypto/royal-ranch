// Every call below uses a local in-memory database and synthetic providers.
const {test,after,beforeEach,afterEach}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync,writeFileSync}=require("node:fs");
const {DatabaseSync}=require("node:sqlite");
const read=f=>readFileSync(__dirname+"/../"+f,"utf8");
const src=require("../tools/payment-server.cjs")+"\nexport {serviceEvent,workQueue,safeLabel,deliveryChannels,issueCredit,deliveryResult,parcelAt,autoShip,flushDispatch,queueReceipt};";
const sdk=import("data:text/javascript;base64,"+Buffer.from(src).toString("base64"));
const orig=global.fetch,host="https://example.test",owner={"oai-authenticated-user-id":"owner","oai-authenticated-user-email":"owner@example.test"};
let db,env,app,ref,sku="TEST-01",details,profile,carrier;
const read1=sql=>db.prepare(sql).get();
function init(){
 db=new DatabaseSync(":memory:");
 for(const {tag} of JSON.parse(read("payments/meta/_journal.json")).entries)db.exec(read("payments/"+tag+".sql"));
 ref=crypto.randomUUID();
 env={REVIEW_OWNER_EMAIL:"owner@example.test",DB:{
   prepare(sql){
     const q=db.prepare(sql);
     function bind(...args){return {first:()=>q.get(...args),all:()=>({results:q.all(...args)}),run:()=>({meta:q.run(...args)})};}
     return {...bind(),bind};
   },batch:ss=>ss.map(s=>s.run())
 }};
 // Illustrative only. No sample HSN, price, rate or address is used by the store.
 profile={approved:true,registrationVerified:true,requiresIRN:false,requiresSignature:false,gstin:"20AAICE2786L1ZG",type:"domestic-b2c-inclusive",
  address:"Example office. Invalid for tax.",declaration:"TEST ONLY. Invalid for tax.",stateTax:"SGST",interstate:["07"],
  destinations:{"110001":{state:"Delhi",code:"07"}},skus:{[sku]:{rateBps:1234,hsn:"0000"}},creditNotesApproved:true,creditDeclaration:"TEST ONLY. Invalid credit.",creditThrough:{}};
 details={customer:"Test Buyer",phone:"9999999988",email:"buyer@example.test",city:"New Delhi",region:"Delhi",address:"Test street, New Delhi · 110001",items:[{name:"Test only",sku,qty:1,price:99,originalPrice:120}],discount:4};
 carrier={origin:"110001",location:"Demo",courier:42,maxPaise:8500,insuredLimitPaise:15000,readApproved:true,testPassed:true,walletApproved:true,autoBook:true,
  probeKg:1,packages:{[sku]:{length:10,breadth:8,height:3,weight:0.3}},labelHosts:["demo.s3.ap-south-1.amazonaws.com"]};
 db.prepare("INSERT INTO royal_transfers(reference,total_paise,details,created_at) VALUES(?,9500,?,unixepoch()-7200)").run(ref,JSON.stringify(details));
}
function configure(){
 env.RR_GST_PROFILE=JSON.stringify(profile);env.SHIPROCKET_TOKEN="fake";env.RR_SHIPROCKET=JSON.stringify(carrier);
}
function call(path,data,actor=owner){
 return app.default.fetch(new Request(host+"/api/"+path,{method:data?"POST":"GET",headers:{origin:host,"Content-Type":"application/json",...actor},
   body:data?JSON.stringify(data):undefined}),env);
}
const order=(base={})=>({reference:ref,source:"transfer",confirm:true,stage:"New",courier:"",tracking:"",note:"",revision:0,...base});
const paid=async()=>assert.equal((await call("store/fulfil",order())).status,200);
const parcel=()=>read1("SELECT * FROM royal_parcels");
const route=()=>Response.json({status:200,data:{available_courier_companies:[{courier_company_id:42,rate:60}]}});
function provider(){
 const counts={post:0,quote:0,track:0,status:"In Transit",shipment:883,throwPost:false,throwGet:false};
 global.fetch=async (u,o)=>{
   const url=new URL(u);
   if(url.host==="demo.s3.ap-south-1.amazonaws.com"){
     assert.ok(!o.headers?.Authorization);
     return new Response("%PDF-1.4 offline label",{headers:{"Content-Type":"application/pdf"}});
   }
   assert.equal(url.host,"apiv2.shiprocket.in");assert.equal(o.headers.Authorization,"Bearer fake");
   if(url.pathname.includes("serviceability")){
     counts.quote++;if(counts.throwGet)throw Error();
     assert.equal(url.searchParams.get("delivery_postcode"),"110001");return route();
   }
   if(url.pathname.endsWith("forward-shipment")){
     counts.post++;if(counts.throwPost)throw Error();
     const d=JSON.parse(o.body);
     assert.equal(d.order_id,ref);assert.equal(d.payment_method,"Prepaid");assert.equal(d.billing_address,"Test street, New Delhi");
     assert.equal(d.order_items[0].selling_price,95);assert.equal(d.sub_total,95);assert.equal(d.courier_id,42);
     return Response.json({status:1,payload:{shipment_id:883,awb_generated:1,awb_code:"ABCD1234",courier_name:"Example",courier_company_id:42,cod:0,
       pickup_generated:1,label_url:"https://demo.s3.ap-south-1.amazonaws.com/labels/test.pdf"}});
   }
   if(url.pathname.endsWith("/track/awb/ABCD1234")){
     counts.track++;
     const delivered_date=new Date(Date.now()+19800000-60000).toISOString().slice(0,19).replace("T"," ");
     return Response.json({tracking_data:{track_status:1,shipment_track:[{shipment_id:counts.shipment,awb_code:"ABCD1234",current_status:counts.status,delivered_date}]}});
   }
   throw Error("Unexpected call");
 };
 return counts;
}
beforeEach(async()=>{app=await sdk;init();global.fetch=()=>{throw Error("Network disabled");};});
afterEach(()=>{db.close();global.fetch=orig;});
test("Default operating mode never books, sends or issues invoices",async()=>{
 const c=provider();await paid();await app.workQueue(env);
 assert.equal(c.post,0);assert.equal(c.quote,0);assert.ok(!parcel());assert.ok(!read1("SELECT id FROM royal_tax_docs"));
 const r=await (await call("store/operations")).json();
 assert.equal(r.automation.shipping,false);assert.equal(r.automation.manual.length,1);assert.equal(r.automation.tax,false);
 for(const op of ["work-queue","credit-note","parcel-label","retry-parcel","sync-parcel"]){
   assert.equal((await call("store/"+op,{reference:ref},{})).status,401);
 }
});
test("Paid order produces one gated booking, downloadable owner label and matched scans",async()=>{
 configure();const c=provider();
 assert.equal((await app.deliveryResult(env,"110001")).prepaid,true);
 await paid();await app.serviceEvent(env,ref,"Paid");
 assert.equal(c.post,1);assert.equal(parcel().state,"Booked");assert.equal(parcel().pickup,"Requested");
 const label=await call("store/parcel-label",{reference:ref});assert.equal(label.status,200);assert.match(await label.text(),/^%PDF-/);
 assert.equal(app.safeLabel(carrier,"https://demo.s3.ap-south-1.amazonaws.com.evil.example/a.pdf"),null);
 const get=async()=>{db.exec("UPDATE royal_parcels SET next_try=0");return (await call("commerce/track",{reference:ref,phone:details.phone},{})).json();};
 let data=await get();assert.equal(data.stage,"Shipped");assert.equal(data.shipment.status,"In transit");assert.doesNotMatch(JSON.stringify(data),/label_url|amazonaws/);
 c.status="Delivered";c.shipment=884;assert.equal((await get()).stage,"Shipped");
 c.shipment=883;data=await get();assert.equal(data.stage,"Delivered");assert.equal(data.canReturn,true);
 assert.equal((await call("commerce/return",{reference:ref,phone:details.phone,reason:"Size or fit"},{})).status,200);
 assert.equal(read1("SELECT stage FROM royal_fulfilment").stage,"Return requested");
});
test("No wallet authority, no physical booking, no speculative stock release",async()=>{
 carrier.walletApproved=false;configure();const c=provider();await paid();assert.equal(c.post,0);
 carrier.walletApproved=true;configure();await app.autoShip(env,ref);assert.equal(c.post,1);
 for(const s of ["RTO INITIATED","RTO DELIVERED","CANCELLED","RETURN DELIVERED"]){
   c.status=s;db.exec("UPDATE royal_parcels SET next_try=0");await app.workQueue(env);
   assert.equal(read1("SELECT stage FROM royal_fulfilment").stage,"Packing");
   assert.ok(parcel().scan);assert.ok(!read1("SELECT * FROM royal_refunds"));
 }
});
test("Retry a safe quote only. Ambiguous wallet responses stay locked",async()=>{
 configure();const c=provider();c.throwGet=true;await paid();assert.equal(parcel().state,"Retry");
 c.throwGet=false;c.throwPost=true;db.exec("UPDATE royal_parcels SET next_try=0");
 await Promise.all([app.workQueue(env),app.workQueue(env)]);await app.autoShip(env,ref);
 assert.equal(c.post,1);assert.equal(parcel().state,"Review");
});
test("A courier quote above the approved ceiling stops before the wallet call",async()=>{
 carrier.maxPaise=1250;configure();const c=provider();await paid();assert.equal(c.post,0);assert.equal(parcel().state,"Review");
});
test("Tax approval, refund and owner review are independent and a credit is never issued twice",async()=>{
 carrier.walletApproved=false;configure();await paid();
 const inv=read1("SELECT * FROM royal_tax_docs"),snap=JSON.parse(inv.snapshot);
 assert.equal(snap.lines[0].base+snap.lines[0].igst,9500);assert.equal(snap.lines[0].cgst,0);
 const invoice="RR/"+inv.fiscal+"/0000001",note={invoice,reference:ref,confirm:true};
 assert.equal((await call("store/credit-note",note)).status,409);
 assert.equal((await call("store/fulfil",order({revision:1,confirm:false,stage:"Cancelled"}))).status,200);
 for(const state of ["Initiated","Completed"])assert.equal((await call("store/refund",{state,reference:ref,provider:"TEST123",checked:true,source:"transfer"})).status,200);
 assert.equal((await call("store/credit-note",note)).status,409);
 profile.creditThrough[inv.fiscal]="2099-01-01";configure();
 for(let i=0;i<2;i++)assert.equal((await (await call("store/credit-note",note)).json()).number,"CN/"+inv.fiscal+"/0000001");
 assert.equal(read1("SELECT count(*) AS n FROM royal_credit_notes").n,1);
 assert.equal((await call("commerce/credit",{reference:ref,phone:"9888888888"},{})).status,404);
 const pdf=await (await call("commerce/credit",{reference:ref,phone:details.phone},{})).text();
 assert.match(pdf,/CREDIT NOTE/);assert.ok(pdf.includes(invoice)&&pdf.includes("95.00"));if(process.env.RR_TEST_CREDIT)writeFileSync(process.env.RR_TEST_CREDIT,pdf);
});
test("Unverified registration and IRN requirements block automatic documents",async()=>{
 profile.registrationVerified=false;configure();await paid();assert.ok(!read1("SELECT * FROM royal_tax_docs"));
 profile.registrationVerified=true;profile.requiresIRN=true;configure();await app.serviceEvent(env,ref,"Paid");
 assert.ok(!read1("SELECT * FROM royal_tax_docs"));
});
test("Brevo and MSG91 use separate approvals and per-order opt-in, with no repeat sends",async()=>{
 const sent=[];
 const m={approved:true,freeOnly:true,email:{provider:"brevo",from:"shop@example.test",domainVerified:true,enabled:true},
   sms:{provider:"msg91",enabled:true,entityId:"1111111111111111111",header:"EXAMPL",templates:{Paid:"example"}}};
 env.BREVO_API_KEY="fake";env.MSG91_AUTH_KEY="fake";env.RR_MESSAGES=JSON.stringify(m);
 assert.deepEqual(app.deliveryChannels(env),["email"]);
 m.sms.dltApproved=true;env.RR_MESSAGES=JSON.stringify(m);
 global.fetch=async(u,o)=>{
   const data=JSON.parse(o.body);sent.push({u,data});
   if(u==="https://api.brevo.com/v3/smtp/email")return Response.json({messageId:"test"});
   return Response.json({type:"success",message:"example"});
 };
 await paid();assert.equal(sent.length,0);
 db.prepare("UPDATE royal_transfers SET details=?").run(JSON.stringify({...details,sms:true,notify:true}));
 await app.serviceEvent(env,ref,"Paid");await app.serviceEvent(env,ref,"Paid");
 assert.equal(sent.length,2);assert.equal(sent[0].data.to[0].email,details.email);
 assert.equal(sent[1].data.recipients[0].mobiles,"91"+details.phone);
 assert.equal(read1("SELECT count(*) n FROM royal_dispatch WHERE status='accepted'").n,2);
 const ack=()=>call("customer/receipt",{consent:true});await ack();await ack();
 assert.equal(sent.length,3);assert.equal(sent[2].data.to[0].email,owner["oai-authenticated-user-email"]);
 assert.ok(!read1("SELECT contact FROM royal_acknowledgements WHERE contact<>''"));
});
