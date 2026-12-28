// Private fulfilment adapters. No live writes without separate merchant approval.
// Serviceability is read-only. A booking may debit a carrier wallet.
const shippingBase="https://apiv2.shiprocket.in/v1/external/";
const parcelAt=(db,ref)=>one(db,"SELECT * FROM royal_parcels WHERE reference=?",ref);
function shipSettings(env){
  const c=settings(env,"RR_SHIPROCKET");
  if(!env.SHIPROCKET_TOKEN||!c.origin||c.readApproved!==true||!validPin(c.origin)||!deskInt(c.courier,100000,1))return null;
  return c;
}
function canBook(c){
  return !!c&&c.autoBook===true&&c.walletApproved===true&&c.testPassed===true&&
    deskText(c.location,80,1)&&deskInt(c.maxPaise,10000000,1)&&deskInt(c.insuredLimitPaise,200000000,1);
}
async function shippingCall(env,path,payload){
  const r=await fetch(shippingBase+path,{method:payload?"POST":"GET",
    headers:{Authorization:"Bearer "+env.SHIPROCKET_TOKEN,Accept:"application/json","Content-Type":"application/json"},
    ...(payload?{body:JSON.stringify(payload)}:{}),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(5500)});
  if(!r.ok)throw Error("Courier request unavailable");
  return r.json();
}
async function shippingRoute(env,c,pin,p){
  const q=new URLSearchParams({pickup_postcode:c.origin,delivery_postcode:pin,weight:String(p.weight),cod:"0"});
  for(const k of ["length","breadth","height","declared_value"])if(p[k])q.set(k,String(p[k]));
  const res=await shippingCall(env,"courier/serviceability/?"+q);
  const list=res.data?.available_courier_companies;
  if(res.status!==200||!Array.isArray(list))throw Error("No confirmed route response");
  return list.find(x=>Number(x.courier_company_id)===c.courier&&Number(x.blocked||0)===0&&
    !x.block_reason&&Number.isFinite(+x.rate)&&+x.rate>0)||null;
}
// Use only verified packaging and invoice data. Decline split consignments,
// different billing addresses and unapproved carriers rather than guessing.
function bookingData(row,doc,c){
  if(!row?.paid||row.refund||row.tracking||row.courier||!["New","Packing"].includes(row.stage)||!doc)return;
  const d=JSON.parse(row.details),s=JSON.parse(doc.snapshot);
  if(d.billing||d.business||d.gift||!d.email||s.total!==row.total_paise||s.total>c.insuredLimitPaise||s.lines.length!==1||s.lines[0].qty!==1)return;
  const item=s.lines[0],parcel=c.packages?.[item.sku];
  if(!parcel||!["weight","length","breadth","height"].every(k=>Number.isFinite(parcel[k])&&parcel[k]>0&&parcel[k]<=300))return;
  const pin=d.address.match(/\b\d{6}$/)?.[0],place=postalPlace(pin);
  if(!pin)return;
  const names=d.customer.trim().split(/\s+/),phone=d.phone.replace(/\D/g,"").slice(-10);
  if(!place?.city||names.length<2||!d.city||place.city.toLowerCase()!==d.city.toLowerCase()||
    place.state.toLowerCase()!==d.region?.toLowerCase()||!d.address.endsWith(" · "+pin)||d.address.length>196||
    !/^[6-9]\d{9}$/.test(phone)||item.amount!==s.total)return;
  return {order_id:row.reference,order_date:indiaDay(row.created_at*1000),pickup_location:c.location,
    billing_customer_name:names.shift(),billing_last_name:names.join(" "),billing_address:d.address.slice(0,-9),
    billing_pincode:pin,billing_city:place.city,billing_state:place.state,billing_country:"India",
    billing_phone:phone,billing_email:d.email,shipping_is_billing:true,payment_method:"Prepaid",courier_id:c.courier,
    order_items:[{sku:item.sku,name:item.name,units:1,selling_price:item.amount/100,hsn:item.hsn}],
    sub_total:s.total/100,weight:parcel.weight,length:parcel.length,height:parcel.height,breadth:parcel.breadth};
}
function safeLabel(c,value){
  try{
    const u=new URL(value);
    return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&/\.pdf$/i.test(u.pathname)&&
      Array.isArray(c.labelHosts)&&c.labelHosts.includes(u.hostname)&&
      /^[a-z0-9-]+(\.[a-z0-9-]+)*\.(amazonaws\.com|shiprocket\.in)$/.test(u.hostname)?u.href:null;
  }catch{return null;}
}
async function markParcel(env,reference,state,delay=0){
  await writeDesk(env.DB,"UPDATE royal_parcels SET state=?,updated=unixepoch(),next_try=unixepoch()+? WHERE reference=? AND state IN ('Checking','Booking')",state,delay,reference);
  if(state==="Review")await flagIssue(env,"shipping","fulfilment",reference);
}
async function autoShip(env,reference){
  const c=shipSettings(env),db=env.DB;
  if(!canBook(c)||!referenceOK(reference))return;
  const row=await liveRow(db,reference);
  if(!row?.paid||closedSale(row)||row.refund||row.tracking||!["New","Packing"].includes(row.stage))return;
  const doc=await one(db,"SELECT * FROM royal_tax_docs WHERE reference=?",reference);
  const payload=bookingData(row,doc,c);
  const lock=await writeDesk(db,`INSERT INTO royal_parcels(reference,state,attempts) VALUES(?,'Checking',1)
    ON CONFLICT(reference) DO UPDATE SET state='Checking',attempts=attempts+1,updated=unixepoch()
    WHERE state='Retry' AND attempts<3 AND next_try<=unixepoch()`,reference);
  if(!lock.meta.changes)return;
  if(!payload)return markParcel(env,reference,"Review");
  let quote;
  try{quote=await shippingRoute(env,c,payload.billing_pincode,{...payload,declared_value:payload.sub_total});}
  catch{
    const p=await parcelAt(db,reference);
    return markParcel(env,reference,p.attempts>=3?"Review":"Retry",60*4**(p.attempts-1));
  }
  if(!quote||Math.ceil(Number(quote.rate)*100)>c.maxPaise)return markParcel(env,reference,"Review");
  const latest=await liveRow(db,reference);
  if(latest?.revision!==row.revision||!bookingData(latest,doc,c))return markParcel(env,reference,"Review");
  // Once the POST begins even a timeout may mean success. Never replay it.
  const claimed=await writeDesk(db,"UPDATE royal_parcels SET state='Booking',updated=unixepoch() WHERE reference=? AND state='Checking'",reference);
  if(!claimed.meta.changes)return;
  try{
    const result=await shippingCall(env,"shipments/create/forward-shipment",payload),p=result.payload;
    if(result.status!==1||p.awb_generated!==1||!p.shipment_id||!/^\d+$/.test(String(p.shipment_id))||
       !/^[A-Za-z0-9-]{4,50}$/.test(String(p.awb_code||""))||!deskText(p.courier_name,60,2)||
       Number(p.courier_company_id)!==c.courier||Number(p.cod)!==0)throw Error("Check booking");
    const awb=String(p.awb_code),label=safeLabel(c,p.label_url);
    const pickup=p.pickup_generated===1?"Requested":"Check pickup";
    await writeDesk(db,`UPDATE royal_parcels SET shipment=?,awb=?,carrier=?,pickup=?,label=?,updated=unixepoch()
      WHERE reference=? AND state='Booking'`,String(p.shipment_id),awb,p.courier_name,pickup,label,reference);
    const done=await writeDesk(db,`INSERT INTO royal_fulfilment(source,reference,stage,courier,tracking)
      VALUES(?,?,'Packing',?,?) ON CONFLICT(source,reference) DO UPDATE SET stage='Packing',courier=excluded.courier,
      tracking=excluded.tracking,revision=revision+1,updated_at=unixepoch() WHERE revision=? AND stage IN ('New','Packing')
      AND coalesce(tracking,'')=''`,row.source,reference,p.courier_name,awb,row.revision);
    if(!done.meta.changes)throw Error("Concurrent update");
    await markParcel(env,reference,"Booked");
    if(!label||pickup==="Check pickup")await flagIssue(env,"shipping","fulfilment",reference);
    if(row.stage==="New")await serviceEvent(env,reference,"Packing");
  }catch{await markParcel(env,reference,"Review");}
}
async function getLabel(env,d){
  const p=referenceOK(d.reference)&&await parcelAt(env.DB,d.reference),c=shipSettings(env);
  const target=p&&c&&p.state==="Booked"&&safeLabel(c,p.label);
  if(!target)return deskError(409,"Check the shipment and label in the carrier dashboard.");
  const r=await fetch(target,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(5000)});
  if(!r.ok||!r.headers.get("content-type")?.startsWith("application/pdf")||Number(r.headers.get("content-length"))>5000000)return reject(502);
  const bytes=new Uint8Array(await r.arrayBuffer());
  if(bytes.length>5000000||new TextDecoder().decode(bytes.slice(0,5))!=="%PDF-")return reject(502);
  return new Response(bytes,{headers:{"Content-Type":"application/pdf","Content-Disposition":"attachment; filename=Parcel-"+p.awb+".pdf","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}

// Match both shipment ID and AWB. Carrier cancellations, RTO and returns
// are parcel events. They never release inventory or authorize a refund.
async function parcelScan(env,row){
  if(!row?.paid||!row.tracking||!shipSettings(env))return null;
  const db=env.DB,p=await parcelAt(db,row.reference);
  if(!p||p.state!=="Booked"||p.awb!==row.tracking||p.carrier!==row.courier)return null;
  const cached=()=>p.scan&&Date.now()-p.checked*1000<900000?
    {carrier:p.carrier,checkedAt:p.checked*1000,status:p.scan,eta:null}:null;
  if(p.next_try*1000>Date.now())return cached();
  const lease=await writeDesk(db,"UPDATE royal_parcels SET next_try=unixepoch()+120 WHERE reference=? AND state='Booked' AND next_try<=unixepoch()",row.reference);
  if(!lease.meta.changes)return cached();
  try{
    const {tracking_data:r}=await shippingCall(env,"courier/track/awb/"+encodeURIComponent(p.awb));
    if(r?.track_status===0)return null;
    const item=r?.shipment_track?.find(it=>it.awb_code===p.awb&&String(it.shipment_id)===p.shipment);
    if(r?.track_status!==1||!item)throw Error("Tracking mismatch");
    const stageMap=new Map([["PICKED UP","Shipped"],["SHIPPED","Shipped"],["IN TRANSIT","In transit"],
      ["OUT FOR DELIVERY","Out for delivery"],["DELIVERED","Delivered"],["UNDELIVERED","Delivery attempted"],
      ["CANCELED","Shipment cancelled"],["CANCELLED","Shipment cancelled"],["RTO INITIATED","Returning to sender"],
      ["RTO IN TRANSIT","Returning to sender"],["RTO DELIVERED","Returned to sender"],
      ["RETURN INITIATED","Return started"],["RETURN PICKED UP","Return picked up"],["RETURN DELIVERED","Return delivered"]]);
    const status=stageMap.get(String(item.current_status).trim().replace(/[_-]/g," ").toUpperCase());
    if(!status)return null;
    const stage=status==="In transit"?"Shipped":status,scanTime=Date.now();
    let delivered=null;
    if(status==="Delivered"){
      const raw=item.delivered_date;
      if(!/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(raw))throw Error("Missing delivery date");
      delivered=Date.parse(raw.replace(" ","T")+"+05:30")/1000;
      if(!Number.isInteger(delivered)||delivered<row.created_at||delivered>scanTime/1000)throw Error("Delivery time");
    }
    const progress=["Packing","Shipped","Out for delivery","Delivered"];
    if(progress.includes(stage)&&progress.includes(row.stage)&&progress.indexOf(stage)>progress.indexOf(row.stage)){
      const changed=await writeDesk(db,`UPDATE royal_fulfilment SET stage=?,revision=revision+1,updated_at=unixepoch()
        WHERE source=? AND reference=? AND tracking=? AND revision=? AND stage=?`,stage,row.source,row.reference,p.awb,row.revision,row.stage);
      if(!changed.meta.changes)return null;
      row.stage=stage;
      if(delivered)await writeDesk(db,"INSERT OR IGNORE INTO royal_deliveries(source,reference,delivered) VALUES(?,?,?)",row.source,row.reference,delivered);
      await serviceEvent(env,row.reference,stage);
    }
    if(!progress.includes(stage)&&p.scan!==status)await flagIssue(env,"shipping","fulfilment",row.reference);
    await writeDesk(db,"UPDATE royal_parcels SET scan=?,checked=unixepoch(),updated=unixepoch(),next_try=unixepoch()+? WHERE reference=?",status,delivered?3600:180,row.reference);
    return {carrier:p.carrier,checkedAt:scanTime,status,eta:null};
  }catch{await flagIssue(env,"shipping","fulfilment",row.reference);return null;}
}

// Reuse the original inclusive amounts, place of supply and tax split. A
// completed refund is distinct from legal approval to reduce output tax.
const creditNumber=t=>"CN/"+t.fiscal+"/"+String(t.id).padStart(7,"0");
function billingApproved(env){
  const t=settings(env,"RR_GST_PROFILE");
  return t.approved===true&&t.registrationVerified===true&&t.gstin==="20AAICE2786L1ZG"&&
    t.requiresIRN===false&&t.requiresSignature===false&&deskText(t.address,400,15)&&
    deskText(t.declaration,240,3)&&t.stateTax==="SGST"&&Array.isArray(t.interstate)&&
    ["domestic-b2c-inclusive","domestic-inclusive"].includes(t.type)&&!!t.destinations&&!!t.skus;
}
async function issueCredit(env,d){
  const t=settings(env,"RR_GST_PROFILE");
  if(!referenceOK(d.reference)||d.confirm!==true||!billingApproved(env)||t.creditNotesApproved!==true)
    return deskError(409,"Check registration, the credit note policy and tax approval first.");
  const db=env.DB,row=await liveRow(db,d.reference),invoice=await one(db,"SELECT * FROM royal_tax_docs WHERE reference=?",d.reference);
  if(!row?.paid||!closedSale(row)||row.refund!=="Completed"||!invoice||invoiceNumber(invoice)!==d.invoice)
    return deskError(409,"A returned or cancelled order, full refund and matching invoice are required.");
  const s=JSON.parse(invoice.snapshot),day=indiaDay(Date.now());
  if(s.gstin!==t.gstin||s.total!==row.total_paise||s.customerGstin||!deskText(t.creditDeclaration,240,4)||
     /[^\x20-\x7E]/.test(t.creditDeclaration)||!shipmentDate(t.creditThrough?.[invoice.fiscal])||t.creditThrough[invoice.fiscal]<day)
    return deskError(409,"Check the original tax details, approved reporting period and IRN obligations.");
  const fy=Number(day.slice(0,4))-(Number(day.slice(5,7))<4?1:0),number=invoiceNumber(invoice);
  const snapshot=JSON.stringify({...s,declaration:t.creditDeclaration,original:number,originalDate:indiaDay(invoice.issued*1000),creditReason:row.stage});
  const res=await writeDesk(db,`INSERT INTO royal_credit_notes(reference,fiscal,original,reason,snapshot)
    SELECT ?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM royal_credit_notes WHERE reference=?) ON CONFLICT(reference) DO NOTHING`,
    row.reference,String(fy).slice(-2)+String(fy+1).slice(-2),number,row.stage,snapshot,row.reference);
  if(res.meta.changes)await serviceEvent(env,row.reference,"Credit note issued");
  const note=await one(db,"SELECT id,fiscal FROM royal_credit_notes WHERE reference=?",row.reference);
  return json({number:creditNumber(note)});
}
function downloadDoc(doc,credit){
  return new Response(taxPDF({...doc,credit}),{headers:{"Content-Type":"application/pdf","Content-Disposition":"attachment; filename=Royal-Ranch-"+(credit?"credit-":"invoice-")+doc.id+".pdf","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
async function workQueue(env){
  const db=env.DB;
  // Only retry reads that never reached the booking POST. A crashed booking
  // goes to review. A missing response must never create another consignment.
  await writeDesk(db,"UPDATE royal_parcels SET state='Review' WHERE state IN ('Booking','Checking') AND updated<unixepoch()-300");
  await writeDesk(db,"UPDATE royal_dispatch SET status='review' WHERE status='sending' AND updated<unixepoch()-300");
  await writeDesk(db,"UPDATE royal_acknowledgements SET contact='' WHERE created_at<unixepoch()-86400 AND contact<>''");
  const queue=await staffRows(db,"SELECT reference,state FROM royal_parcels WHERE state IN ('Booked','Retry') AND next_try<=unixepoch() ORDER BY next_try LIMIT ?",2);
  if(shipSettings(env))for(const job of queue){
    if(job.state==="Retry"&&canBook(shipSettings(env)))await autoShip(env,job.reference);
    else if(job.state==="Booked")await parcelScan(env,await liveRow(db,job.reference));
    await writeDesk(db,"UPDATE royal_parcels SET next_try=unixepoch()+300 WHERE reference=? AND next_try<=unixepoch()",job.reference);
  }
  if(readyChannels(env).length)await flushDispatch(env);
  return json({ok:true});
}
async function maintenance(env){
  const minute=Math.floor(Date.now()/60000);
  const claim=await writeDesk(env.DB,`INSERT INTO royal_limits(bucket,requests,expires) VALUES('desk-queue',1,?)
    ON CONFLICT(bucket) DO UPDATE SET expires=excluded.expires WHERE royal_limits.expires<=?`,minute+2,minute);
  if(claim.meta.changes)await workQueue(env);
}
async function controlRoom(env){
  const db=env.DB,c=shipSettings(env),t=settings(env,"RR_GST_PROFILE"),m=settings(env,"RR_MESSAGES");
  const [parcels,credits,eligible,manual,failures,delivery]=await Promise.all([
    staffRows(db,"SELECT reference,state,attempts,awb,carrier,pickup,label IS NOT NULL AS printable,scan,checked,updated FROM royal_parcels ORDER BY state='Review' DESC,updated DESC LIMIT ?",80),
    staffRows(db,"SELECT reference,fiscal,id,original,issued FROM royal_credit_notes ORDER BY id DESC LIMIT ?",50),
    staffRows(db,deskOrders+`SELECT l.reference,t.fiscal,t.id,l.stage FROM ledger l JOIN royal_tax_docs t ON t.reference=l.reference
      WHERE l.source IN ('transfer','online') AND l.refund='Completed' AND l.stage IN ('Cancelled','Returned')
      AND NOT EXISTS(SELECT 1 FROM royal_credit_notes c WHERE c.reference=l.reference) LIMIT ?`,50),
    staffRows(db,deskOrders+`SELECT reference,stage,paid,source FROM ledger WHERE source!='direct' AND paid IS NOT NULL AND stage IN ('New','Packing') AND coalesce(tracking,'')='' ORDER BY paid LIMIT ?`,80),
    staffRows(db,"SELECT id,reference,event,channel,status,updated,attempts,next_try FROM royal_dispatch WHERE status!='accepted' ORDER BY status='review' DESC,updated DESC LIMIT ?",60),
    staffRows(db,"SELECT channel,status,count(*) n FROM royal_dispatch GROUP BY channel,status LIMIT ?",20)
  ]);
  const channels=readyChannels(env);
  return {parcels,manual,failures,delivery,credits:credits.map(x=>({...x,number:creditNumber(x)})),
    eligible:eligible.map(x=>({...x,number:invoiceNumber(x)})),
    shipping:canBook(c),readable:!!c,configured:!!c||env.RR_LOGISTICS==="approved-free"&&!!env.DELHIVERY_TOKEN,
    tax:billingApproved(env),credit:billingApproved(env)&&t.creditNotesApproved===true,
    rules:billingApproved(env)?products.flatMap(p=>inventoryFor(p)).filter(x=>Object.hasOwn(t.skus,x.sku)).length:0,
    email:channels.includes("email")?(m.email.provider==="brevo"?"Brevo":"Resend"):"",
    sms:channels.includes("sms")?(m.sms.provider==="msg91"?"MSG91":"Twilio"):""};
}

// With no external credentials, checkout and ticket receipts still work.
// Only a signed-in, verified destination may receive a separate acknowledgement.
async function queueReceipt(env,request,ref,kind){
  const contact=request.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  if(!readyChannels(env).includes("email")||!contact||!/^[\w.+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(contact)||
    !request.headers.get("oai-authenticated-user-id"))return;
  const db=env.DB;
  await writeDesk(db,"INSERT OR IGNORE INTO royal_acknowledgements(reference,kind,contact) VALUES(?,?,?)",ref,kind,contact);
  await writeDesk(db,"INSERT OR IGNORE INTO royal_dispatch(reference,event,channel) VALUES(?,?,'email')",ref,kind);
  await flushDispatch(env,ref);
}
function deliveryChannels(env){
  const m=settings(env,"RR_MESSAGES"),e=m.email||{},s=m.sms||{};
  if(m.approved!==true||m.freeOnly!==true)return [];
  const email=e.enabled===true&&/^[\w.+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(e.from)&&
    (e.provider==="brevo"?env.BREVO_API_KEY&&e.domainVerified===true:(!e.provider||e.provider==="resend")&&env.RESEND_API_KEY);
  const sms=s.enabled===true&&s.dltApproved===true&&/^\d{10,25}$/.test(s.entityId||"")&&
    /^[a-zA-Z0-9]{6}$/.test(s.header||"")&&Object.keys(s.templates||{}).length&&
    (s.provider==="msg91"?env.MSG91_AUTH_KEY:s.provider==="twilio"&&s.service&&env.TWILIO_ACCOUNT_SID&&env.TWILIO_AUTH_TOKEN);
  return [email&&"email",sms&&"sms",m.whatsapp?.enabled===true&&/^\d+$/.test(m.whatsapp.phoneId)&&env.WHATSAPP_TOKEN&&"whatsapp"].filter(Boolean);
}
async function transactionalMail(env,job,cfg,mail,options){
  const id="rr-"+job.id+"-"+job.reference;
  let response;
  if(cfg.provider==="brevo"){
    const body={sender:{email:cfg.from,name:"Royal Ranch"},to:[{email:mail.to[0]}],subject:mail.subject,
      textContent:mail.text,headers:{idempotencyKey:id}};
    if(mail.attachments)body.attachment=mail.attachments.map(f=>({name:f.filename,content:f.content}));
    response=await fetch("https://api.brevo.com/v3/smtp/email",{...options,
      headers:{"api-key":env.BREVO_API_KEY,"Content-Type":"application/json"},body:JSON.stringify(body)});
  }else{
    response=await fetch("https://api.resend.com/emails",{...options,
      headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":id},body:JSON.stringify(mail)});
  }
  if(response.status===429||cfg.provider!=="brevo"&&response.status>=500)return {status:"queued"};
  if(!response.ok)return {status:"review"};
  const data=await response.json(),provider=cfg.provider==="brevo"?data.messageId:data.id;
  return typeof provider==="string"&&provider.length>0?{status:"accepted",id:provider}:{status:"review"};
}
async function flowSMS(env,options,recipient,template,variables){
  if(!/^[a-zA-Z0-9_-]{6,80}$/.test(template))return {status:"review"};
  const r=await fetch("https://control.msg91.com/api/v5/flow/",{...options,
    headers:{authkey:env.MSG91_AUTH_KEY,"Content-Type":"application/json"},
    body:JSON.stringify({template_id:template,short_url:"0",recipients:[{mobiles:recipient.slice(1),
      var1:variables[0],var2:variables[1],var3:variables[2],var4:variables[3]}]})});
  if(r.status===429)return {status:"queued"};
  if(r.ok){
    const a=await r.json();
    if(a.type==="success"&&typeof a.message==="string"&&a.message)return {status:"accepted",id:a.message};
  }
  return {status:"review"};
}
async function notifyForDocument(env,row,event){
  if(!readyChannels(env).length)return;
  const details=JSON.parse(row.details);
  for(const ch of readyChannels(env)){
    if(!channelApproved(details,ch))continue;
    await writeDesk(env.DB,"INSERT OR IGNORE INTO royal_dispatch(reference,event,channel) VALUES(?,?,?)",row.reference,event,ch);
  }
}
