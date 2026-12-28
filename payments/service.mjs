// Royal Ranch operations. Only server-side settings can enable paid providers.
const one=(db,sql,...args)=>db.prepare(sql).bind(...args).first();
const settings=(env,key)=>{try{return JSON.parse(env[key]||"null")||{};}catch{return {};}};
const liveRow=(db,reference)=>one(db,deskOrders+"SELECT * FROM ledger WHERE source IN ('online','transfer') AND reference=?",reference);
const closedSale=r=>r && ["Returned","Cancelled"].includes(r.stage);
async function auditService(db,kind,status){
  try{await writeDesk(db,"INSERT INTO royal_events(action,status) VALUES(?,?)",kind,status);}
  catch{console.error("Service audit unavailable");}
}
async function gatewayStatus(env,row,payment,kind){
  if(!row||row.mode!==activeMode(env)||!payment||payment.order_id!==row.order_id||
    !/^pay_[A-Za-z0-9]+$/.test(payment.id)||payment.currency!=="INR"||payment.amount!==row.now_paise||
    payment.status!==kind||!["captured","authorized","failed"].includes(kind))return false;
  if(kind==="captured" && !await recordCapture(env.DB,row,payment))return false;
  const db=env.DB;
  const result=await writeDesk(db,`INSERT OR IGNORE INTO royal_gateway_events(provider_id,reference,kind,amount)
    VALUES(?,?,?,?)`,payment.id+"/"+kind,row.reference,kind,payment.amount);
  if(row.mode==="live" && result.meta.changes){
    await auditService(db,"payment."+kind,200);
    if(kind==="authorized"&&!row.captured_at)await flagIssue(env,"pending","payments",row.reference);
    if(kind==="captured")await serviceEvent(env,row.reference,"Paid");
    if(kind==="failed"&&!row.captured_at)await serviceEvent(env,row.reference,"Payment failed");
  }
  return true;
}
async function reconcilePayment(env,d){
  if(!referenceOK(d.reference)||activeMode(env)==="off")return deskBad();
  const row=await one(env.DB,"SELECT * FROM royal_orders WHERE reference=? AND mode=?",d.reference,activeMode(env));
  if(!row?.order_id||!/^order_[A-Za-z0-9]+$/.test(row.order_id))return deskBad();
  if(row.captured_at)return json({state:"captured"});
  const list=await razorpay(env,"orders/"+row.order_id+"/payments");
  if(!Array.isArray(list.items))return reject(502);
  let state="pending";
  for(const p of list.items){
    if(!await gatewayStatus(env,row,p,p.status))return reject(409);
    if(p.status==="captured")return json({state:"captured"});
    if(p.status==="authorized"||state==="pending")state=p.status;
  }
  return json({state});
}
// Persist the claim before the POST. Ambiguous timeouts require provider review.
async function gatewayRefund(env,d){
  if(env.RR_REFUNDS!=="enabled"||activeMode(env)==="off"||!referenceOK(d.reference)||d.checked!==true)return reject(403);
  const db=env.DB;
  const row=await one(db,`SELECT r.* FROM royal_orders r JOIN royal_fulfilment f ON
    f.reference=r.reference AND f.source='online' WHERE r.reference=? AND r.mode=? AND
    r.captured_at IS NOT NULL AND f.stage IN ('Cancelled','Returned') AND r.delivery_paise=0
    AND NOT EXISTS (SELECT 1 FROM royal_refunds u WHERE u.source='online' AND u.reference=r.reference)`,d.reference,activeMode(env));
  if(!row||!/^pay_[a-z0-9]+$/i.test(row.payment_id))return reject(409);
  const payment=await razorpay(env,"payments/"+row.payment_id);
  if(payment.id!==row.payment_id||payment.status!=="captured"||payment.amount!==row.now_paise||
     payment.currency!=="INR"||payment.amount_refunded!==0||payment.order_id!==row.order_id)return reject(409);
  const claim=await writeDesk(db,"INSERT OR IGNORE INTO royal_refund_jobs(reference,payment,amount,state) VALUES(?,?,?,'Review')",row.reference,row.payment_id,row.now_paise);
  if(!claim.meta.changes)return deskError(409,"This refund already has a request. Reconcile with the provider.");
  try{
    const p=await razorpay(env,"payments/"+row.payment_id+"/refund",{amount:row.now_paise,speed:"normal",receipt:"RR"+row.reference.replaceAll("-","")});
    if(!await receiveRefund(env,p))throw Error();
    return json({state:p.status});
  }catch{await auditService(db,"refund.review",502);return deskError(502,"Verify the refund with Razorpay before taking any other action.");}
}
async function receiveRefund(env,p){
  if(!p||!/^rfnd_[A-Za-z0-9]+$/.test(p.id)||!/^pay_[A-Za-z0-9]+$/.test(p.payment_id)||
     p.currency!=="INR"||!["processed","pending","failed"].includes(p.status))return false;
  const db=env.DB;
  const job=await one(db,`SELECT j.* FROM royal_refund_jobs j JOIN royal_orders r ON r.reference=j.reference
    WHERE j.payment=? AND r.mode=? AND j.amount=?`,p.payment_id,activeMode(env),p.amount);
  if(!job||(job.provider&&job.provider!==p.id))return false;
  const state=({processed:"Completed",pending:"Initiated",failed:"Failed"})[p.status];
  if(job.state==="Completed"||job.state==="Failed"&&state==="Initiated")return true;
  await writeDesk(db,"UPDATE royal_refund_jobs SET provider=?,state=?,updated=unixepoch() WHERE reference=? AND state<>'Completed' AND (provider IS NULL OR provider=?)",p.id,state,job.reference,p.id);
  if(state!=="Failed"){
    await writeDesk(db,`INSERT INTO royal_refunds(source,reference,state,actor,provider_ref)
      VALUES('online',?,?,'gateway',?) ON CONFLICT(source,reference) DO UPDATE SET state=excluded.state,updated_at=unixepoch()
      WHERE royal_refunds.state='Initiated' AND royal_refunds.provider_ref=excluded.provider_ref`,job.reference,state,p.id);
    if(activeMode(env)==="live")await serviceEvent(env,job.reference,"Refund "+state.toLowerCase());
  }
  await auditService(db,"refund."+state,state==="Failed"?502:200);
  return true;
}

// Only an authenticated order lookup can initiate a return. No automatic credit or stock release.
const returnReasons=["Size or fit","Damaged on arrival","Wrong item","Changed my mind","Other"];
async function returnWindow(db,row){
  if(row.stage!=="Delivered"||!row.paid||row.refund)return false;
  return !!await one(db,`SELECT delivered FROM royal_deliveries WHERE source=? AND reference=?
    AND unixepoch() BETWEEN delivered AND delivered+604800`,row.source,row.reference);
}
async function requestReturn(env,row,reason){
  if(!returnReasons.includes(reason))return deskBad();
  if(row.stage==="Return requested")return json({ok:true});
  if(!await returnWindow(env.DB,row))return deskError(409,"Please contact customer care to check your return window.");
  const changed=await writeDesk(env.DB,`UPDATE royal_fulfilment SET stage='Return requested',updated_at=unixepoch(),revision=revision+1
    WHERE source=? AND reference=? AND stage='Delivered' AND revision=? AND EXISTS
    (SELECT 1 FROM royal_deliveries WHERE source=? AND reference=? AND delivered>=unixepoch()-604800)`,
    row.source,row.reference,row.revision,row.source,row.reference);
  if(!changed.meta.changes)return reject(409);
  await writeDesk(env.DB,"INSERT OR IGNORE INTO royal_return_requests(source,reference,reason) VALUES(?,?,?)",row.source,row.reference,reason);
  await auditService(env.DB,"customer.return",200);
  await serviceEvent(env,row.reference,"Return requested");
  return json({ok:true});
}


// Domestic tax-inclusive sales. Business sales require separate order approval. Exact rates are supplied as
// basis points (1/100th of a percent) for each verified SKU. All math in paise.
function fiscalData(env,row){
  const t=settings(env,"RR_GST_PROFILE"), d=JSON.parse(row.details);
  if(!billingApproved(env)||!["domestic-b2c-inclusive","domestic-inclusive"].includes(t.type)||!row.paid||closedSale(row)||row.refund||
     !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(t.gstin||"")||
     !deskText(t.address,400,15)||!deskText(t.declaration,240,3)||!d.items?.length||!d.customer||!d.address)return;
  // The store cannot issue an e-invoice or apply a legal signature automatically.
  // Never infer a business customer's tax treatment from a typed GSTIN.
  if(t.requiresSignature===true||t.requiresIRN===true||d.shippingPaise||row.stage==="Return requested")return;
  const business=Boolean(d.buyerGstin||d.business);
  const approval=t.businessApprovals?.[row.reference];
  if(business&&(t.type!=="domestic-inclusive"||!validTaxNumber(d.buyerGstin)||!deskText(d.business,100,1)||
    !deskText(d.billing,620,8)||approval?.gstin!==d.buyerGstin||approval.name!==d.business||
    approval.totalPaise!==row.total_paise||approval.approved!==true||approval.requiresIRN!==false||
    approval.requiresSignature!==false||approval.regularDomestic!==true))return;
  const supply=t.destinations?.[d.address.match(/\b\d{6}$/)?.[0]];
  if(!supply||!/^\d{2}$/.test(supply.code)||!deskText(supply.state,50,2)||!Array.isArray(t.interstate))return;
  if(business&&(approval.placeOfSupply!==supply.code||supply.code!==d.buyerGstin.slice(0,2)))return;
  const local=supply.code===t.gstin.slice(0,2);
  if(!local&&!t.interstate.includes(supply.code))return;
  if(local&&t.stateTax!=="SGST")return;
  if(d.billing&&!business&&!d.billing.trim().endsWith(d.address.match(/\b\d{6}$/)[0]))return;
  const subtotal=d.items.reduce((a,v)=>a+v.price*v.qty*100,0);
  if(!Number.isSafeInteger(subtotal)||row.total_paise!==subtotal-(d.discount||0)*100)return;
  const allocated=d.items.every(it=>deskInt(it.couponPaise,Number.MAX_SAFE_INTEGER)&&it.couponPaise<=it.price*it.qty*100);
  if(allocated&&d.items.reduce((sum,item)=>sum+item.couponPaise,0)!==(d.discount||0)*100)return;
  // Older mixed baskets have no stored split. Request an allocation rather than
  // applying GST to an assumed share of a coupon across different rates.
  if(!allocated&&d.discount&&d.items.length>1)return;
  const lines=[];
  for(const it of d.items){
    const rule=t.skus?.[it.sku];
    const day=indiaDay(Date.now());
    if(rule?.effective&&(!shipmentDate(rule.effective)||rule.effective>day))return;
    if(rule?.through&&(!shipmentDate(rule.through)||rule.through<day))return;
    if(!rule||typeof rule.hsn!=="string"||!/^(\d{4}|\d{6}|\d{8})$/.test(rule.hsn)||!deskInt(rule.rateBps,10000)||!deskInt(it.qty,999,1)||
       !Number.isSafeInteger(it.originalPrice)||it.originalPrice<it.price)return;
    const amount=it.price*it.qty*100-(allocated?it.couponPaise:(d.discount||0)*100);
    if(!Number.isSafeInteger(amount)||amount<=0)return;
    const denom=10000n+BigInt(rule.rateBps);
    const base=Number((BigInt(amount)*10000n+denom/2n)/denom), tax=amount-base;
    const cgst=local?Math.floor(tax/2):0;
    lines.push({name:it.name,sku:it.sku,qty:it.qty,mrp:it.originalPrice*100,unit:it.price*100,hsn:rule.hsn,
      discount:it.originalPrice*it.qty*100-amount,base,rate:rule.rateBps/100,
      cgst,sgst:local?tax-cgst:0,igst:local?0:tax,amount});
  }
  const snapshot={gstin:t.gstin,cin:"U74101JH2024PTC022913",address:t.address,
    channel:row.source==="online"?"Razorpay":d.checkout==="hosted"?"Razorpay / merchant verified":"Manual payment / bank verified",shipping:0,
    ...(business?{customerGstin:d.buyerGstin,company:d.business}:{}),
    signatory:t.signatory||"",buyer:d.customer,bill:(d.billing||d.address).replaceAll(" · ",", "),
    ship:d.address.replaceAll(" · ",", "),supply:supply.code+" "+supply.state,local,lines,total:row.total_paise,declaration:t.declaration};
  // No replacement characters on a statutory document. Unsupported scripts require manual handling.
  if(/[^\x20-\x7E]/.test(JSON.stringify(snapshot)))return;
  return snapshot;
}
async function issueReviewedInvoice(env,d){
  if(!referenceOK(d.reference))return deskBad();
  const r=await liveRow(env.DB,d.reference);
  if(!r||!r.paid||closedSale(r)||r.refund||!fiscalData(env,r))
    return deskError(409,"Check the approved billing profile, product tax rules, place of supply and any accountant approval.");
  await issueInvoice(env,r);
  const doc=await one(env.DB,"SELECT fiscal,id FROM royal_tax_docs WHERE reference=?",d.reference);
  if(doc){
    try{await flushDispatch(env,d.reference);}catch{await flagIssue(env,"message","operations",d.reference);}
  }
  return doc?json({number:invoiceNumber(doc)}):deskError(409,"This order still needs review.");
}
async function issueInvoice(env,row){
  const t=fiscalData(env,row);if(!t)return;
  const day=indiaDay(Date.now()), fy=Number(day.slice(0,4))-(Number(day.slice(5,7))<4?1:0);
  const created=await writeDesk(env.DB,`INSERT INTO royal_tax_docs(reference,fiscal,snapshot)
    SELECT ?,?,? WHERE NOT EXISTS(SELECT 1 FROM royal_tax_docs WHERE reference=?) ON CONFLICT(reference) DO NOTHING`,
    row.reference,String(fy).slice(-2)+String(fy+1).slice(-2),JSON.stringify(t),row.reference);
  if(created.meta.changes){
    await auditService(env.DB,"invoice.created",200);
    try{await notifyForDocument(env,row,"Invoice issued");}catch{await flagIssue(env,"message","operations",row.reference);}
  }
}
const invoiceNumber=t=>"RR/"+t.fiscal+"/"+String(t.id).padStart(7,"0");
function taxPDF(t){
  const s=JSON.parse(t.snapshot), n=t.credit?creditNumber(t):invoiceNumber(t);
  const money=p=>(p/100).toFixed(2);
  const escape=v=>String(v).replace(/[^\x20-\x7e]/g," ").replace(/([\\()])/g,"\\$1");
  const pages=[];let buf="",y=0;
  function text(x,yy,line,font=10,bold=false){buf+=`BT /${bold?"B":"R"} ${font} Tf ${x} ${yy} Td (${escape(line)}) Tj ET\n`;}
  function start(){
    // Royal Ranch wing mark from images/royal-ranch-logo.svg as PDF vector paths.
    buf="q 0.64 0.45 0.18 rg 0.065 0 0 -0.065 38 822 cm 30.50 75.50 m 256.00 75.50 l 297.00 75.50 329.50 108.00 329.50 149.00 c 329.50 221.50 l 339.50 221.50 l 339.50 246.50 l 285.00 246.50 l 264.00 246.50 250.50 233.50 250.50 213.50 c 250.50 166.00 l 250.50 157.67 246.50 153.50 238.50 153.50 c 110.00 153.50 l 98.00 153.50 87.00 143.00 85.00 129.00 c 253.50 129.00 l 267.00 129.00 275.50 138.50 275.50 151.00 c 275.50 210.00 l 275.50 217.67 279.33 221.50 287.00 221.50 c 305.00 221.50 l 305.00 149.00 l 305.00 122.00 283.00 100.00 256.00 100.00 c 56.00 100.00 l 43.00 100.00 32.50 89.00 30.50 75.50 c h f* 142.00 183.00 m 219.00 183.00 l 220.33 183.00 221.00 183.67 221.00 185.00 c 221.00 212.00 l 221.00 247.00 249.00 276.00 285.50 276.00 c 285.50 301.00 l 236.00 301.00 196.50 261.00 196.50 212.00 c 196.50 207.50 l 168.00 207.50 l 155.00 207.50 145.00 197.00 142.00 183.00 c h f* 762.50 75.50 m 540.50 75.50 l 500.00 75.50 467.50 108.00 467.50 149.00 c 467.50 276.00 l 438.00 276.00 l 438.00 265.50 l 413.50 265.50 l 413.50 370.50 l 450.00 370.50 479.00 353.00 490.50 319.50 c 464.50 319.50 l 458.83 331.17 450.00 339.33 438.00 344.00 c 438.00 300.50 l 510.50 300.50 l 560.00 300.50 599.50 261.00 599.50 212.00 c 599.50 207.50 l 630.00 207.50 l 642.00 207.50 651.50 197.00 654.50 183.00 c 577.00 183.00 l 575.67 183.00 575.00 183.67 575.00 185.00 c 575.00 212.00 l 575.00 247.50 546.50 276.00 510.50 276.00 c 492.00 276.00 l 492.00 246.50 l 512.00 246.50 l 532.50 246.50 546.00 233.00 546.00 213.50 c 546.00 166.00 l 546.00 157.67 550.00 153.50 558.00 153.50 c 683.50 153.50 l 697.00 153.50 706.00 143.00 708.50 129.00 c 543.50 129.00 l 528.50 129.00 521.00 136.67 521.00 152.00 c 521.00 210.00 l 521.00 217.67 517.00 221.50 509.00 221.50 c 492.00 221.50 l 492.00 149.00 l 492.00 122.00 513.50 100.00 540.50 100.00 c 737.50 100.00 l 750.00 100.00 760.50 89.00 762.50 75.50 c h f* 359.00 76.00 m 363.00 75.67 368.67 75.50 376.00 75.50 c 411.00 75.50 438.00 102.00 438.00 137.50 c 438.00 221.50 l 448.50 221.50 l 448.50 246.50 l 383.50 246.50 l 383.50 276.00 l 394.50 276.00 l 394.50 300.50 l 329.00 300.50 l 332.50 321.00 341.00 336.00 359.00 344.00 c 359.00 319.50 l 383.50 319.50 l 383.50 370.50 l 338.00 370.50 304.50 336.50 304.50 293.50 c 304.50 265.50 l 329.00 265.50 l 329.00 276.00 l 359.00 276.00 l 359.00 76.00 l h 383.50 100.50 m 383.50 221.50 l 413.50 221.50 l 413.50 137.50 l 413.50 117.83 403.50 105.50 383.50 100.50 c h f* Q\n0.09 0.09 0.10 rg\n";y=731;
    text(99,799,"ROYAL RANCH",18,true);text(319,801,(t.credit?"CREDIT NOTE    ":"TAX INVOICE    ")+n,12,true);
    text(40,775,"Elysian Threads Private Limited",12,true);
    text(334,776,"Date "+indiaDay(t.issued*1000)+"    /    Page "+(pages.length+1));
    text(40,757,"GSTIN "+s.gstin+"    /    CIN "+(s.cin||"U74101JH2024PTC022913")+"    /    INR",9);
    buf+="0.64 0.45 0.18 RG 0.6 w 40 745 m 553 745 l S\n";
  }
  function room(h){if(y-h<42){pages.push(buf);start();}}
  function row(label,v){
    const parts=String(v).replace(/\s+/g," ").match(/.{1,46}/g)||[""];
    for(const [i,part] of parts.entries()){
      room(18);text(40,y,i?"":label,10,true);text(153,y,part,9);y-=15;
    }
  }
  start();y-=12;
  row("Registered office",s.address);row("Order",t.reference);row("Customer",s.buyer);
  if(s.company)row("Recipient",s.company);
  if(s.customerGstin)row("Customer GSTIN",s.customerGstin);
  row("Bill to",s.bill);row("Ship to",s.ship);row("Place of supply",s.supply);
  if(t.credit){
    row("Original invoice",s.original+" issued "+s.originalDate);
    row("Reason",s.creditReason+" / Full refund completed");
    row("Adjustment","Amounts below reduce the original values.");
  }else row("Payment", (s.channel||"Verified payment")+" / Paid");
  y-=10;
  for(const line of s.lines){
    room(145);
    row("Product",line.name);row("Stock code",line.sku);
    row("HSN "+line.hsn,"Quantity "+line.qty+" pcs"+"  x  MRP "+money(line.mrp)+"     Discount "+money(line.discount));
    row("Sale price / unit",money(line.unit??((line.amount+line.discount)/line.qty)));
    row("Taxable amount",money(line.base)+"     "+(s.local?
      "CGST "+line.rate/2+"% "+money(line.cgst)+"     SGST "+line.rate/2+"% "+money(line.sgst):
      "IGST "+line.rate+"% "+money(line.igst)));
    row("Line total",money(line.amount));y-=12;
  }
  room(190);
  const sum=key=>money(s.lines.reduce((a,l)=>a+l[key],0));
  row("Taxable total",sum("base"));row("Tax totals","CGST "+sum("cgst")+"   SGST "+sum("sgst")+"   IGST "+sum("igst"));
  row("Shipping",money(s.shipping||0));
  row("Total discount",sum("discount"));y-=6;text(40,y,(t.credit?"Credit total   INR ":"Invoice total   INR ")+money(s.total),14,true);y-=25;
  row("Declaration",s.declaration);
  if(s.signatory)row("Authorised by",s.signatory);
  pages.push(buf);
  const objects=["<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids ["+pages.map((_,i)=>(5+i*2)+" 0 R").join(" ")+"] /Count "+pages.length+" >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"];
  pages.forEach((stream,i)=>objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents "+(6+i*2)+" 0 R >>",
    "<< /Length "+stream.length+" >>\nstream\n"+stream+"endstream"));
  let pdf="%PDF-1.4\n",refs="0000000000 65535 f \n";
  objects.forEach((obj,i)=>{refs+=String(pdf.length).padStart(10,"0")+" 00000 n \n";pdf+=(i+1)+" 0 obj\n"+obj+"\nendobj\n";});
  return pdf+"xref\n0 "+(objects.length+1)+"\n"+refs+"trailer\n<< /Size "+(objects.length+1)+" /Root 1 0 R >>\nstartxref\n"+pdf.length+"\n%%EOF\n";
}


// An explicit, independently approved no-charge sending route is required per channel.
// No message bodies, customer phone numbers or tokens in the activity dashboard.
function readyChannels(env){return deliveryChannels(env);}
const notices={
  "Account connected":"You signed in to Royal Ranch with your verified account.",
  "Support received":"We received your request. Keep your private access code safe and use the support page to check progress.",
  "Invoice issued":"Your GST invoice is available.", "Credit note issued":"Your credit note is available.",
  "Order placed":"Your order request was received. We will check the payment.",
  Paid:"Payment confirmed.", "Payment failed":"The payment attempt failed. Check the status before retrying.",
  Packing:"We are preparing your order.",Shipped:"Your order has shipped.","Out for delivery":"Your order is out for delivery.",
  Delivered:"Your order was delivered.",Cancelled:"Your order was cancelled.",
  "Return requested":"Your return request was received.", Returned:"Your return was recorded.",
  "Refund initiated":"Your refund was initiated.","Refund completed":"Your refund was completed."
};
function channelApproved(d,channel){
  return channel==="email"?d.notify===true&&d.email:channel==="sms"?d.sms===true:d.whatsapp===true;
}
async function serviceEvent(env,reference,event){
  // A delivery failure must never roll back or duplicate a payment.
  try{
    const db=env.DB;
    let row=await liveRow(db,reference);
    if(!row&&event==="Payment failed")row=await one(db,"SELECT reference,details,total_paise FROM royal_orders WHERE reference=? AND mode='live' AND captured_at IS NULL",reference);
    if(!row||!Object.hasOwn(notices,event)||event==="Payment failed"&&row.paid)return;
    if(event==="Paid"||event==="Cancelled"){
      try{await writeDesk(db,"UPDATE royal_incidents SET resolved=unixepoch() WHERE reference=? AND kind IN ('pending','failed') AND resolved IS NULL",reference);}catch{await auditService(db,"alerts.review",503);}
    }
    if(event==="Payment failed")await flagIssue(env,"failed","payments",reference);
    if(event==="Return requested")await flagIssue(env,"returns","tracking",reference);
    if(event==="Refund initiated")await flagIssue(env,"refund","payments",reference);
    if(event==="Paid"&&settings(env,"RR_GST_PROFILE").approved===true){
      try{
        await issueInvoice(env,row);
        if(!await one(db,"SELECT id FROM royal_tax_docs WHERE reference=?",reference))await flagIssue(env,"invoice","payments",reference);
      }catch{await flagIssue(env,"invoice","payments",reference);await auditService(db,"invoice.review",503);}
    }
    if(event==="Paid"&&canBook(shipSettings(env))){
      try{await autoShip(env,reference);}catch{await flagIssue(env,"shipping","fulfilment",reference);}
    }
    const d=JSON.parse(row.details);
    for(const channel of readyChannels(env)){
      if(!channelApproved(d,channel))continue;
      await writeDesk(db,"INSERT OR IGNORE INTO royal_dispatch(reference,event,channel) VALUES(?,?,?)",reference,event,channel);
    }
    if(readyChannels(env).length)await flushDispatch(env,reference);
  }catch{await auditService(env.DB,"service.review",503);}
}
async function sendNotice(env,job,row,d){
  const cfg=settings(env,"RR_MESSAGES")[job.channel];
  const recipient="+91"+String(d.phone||"").replace(/\D/g,"").slice(-10);
  const variables=[job.reference,notices[job.event],(row.total_paise/100).toFixed(2),
    row.courier&&row.tracking?row.courier+" "+row.tracking:"Check order status"];
  const options={method:"POST",redirect:"error",signal:AbortSignal.timeout(6500)};
  let url;
  if(job.channel==="email"){
    const receipt=["Account connected","Support received"].includes(job.event);
    const body=receipt?[variables[1],...(job.event==="Support received"?[job.reference,"https://royalranchluxury.shop/support"]:["https://royalranchluxury.shop/account"])]:
      [variables[1],"Royal Ranch · "+job.reference,"Total INR "+variables[2],variables[3],"https://royalranchluxury.shop/tracking"];
    const mail={from:cfg.from,to:[d.email],subject:"Royal Ranch | "+job.event,
      text:body.concat("Marketed by Elysian Threads Private Limited","GSTIN 20AAICE2786L1ZG · CIN U74101JH2024PTC022913").join("\n")};
    if(["Invoice issued","Credit note issued"].includes(job.event)){
      const credit=job.event==="Credit note issued";
      const doc=await one(env.DB,"SELECT * FROM "+(credit?"royal_credit_notes":"royal_tax_docs")+" WHERE reference=?",job.reference);
      if(!doc)return {status:"review"};
      // Private PDFs are available after order authentication. Only attach a
      // document when the signed-in account and the email destination matched.
      if(d.verifiedMail===true)mail.attachments=[{filename:"Royal-Ranch-"+(credit?"credit-":"invoice-")+doc.id+".pdf",content:btoa(taxPDF({...doc,credit}))}];
    }
    return transactionalMail(env,job,cfg,mail,options);
  }else{
    const template=cfg.templates?.[job.event];
    if(!template)return {status:"review"};
    if(job.channel==="sms"&&cfg.provider==="msg91")return flowSMS(env,options,recipient,template,variables);
    if(job.channel==="whatsapp"){
      if(!/^v\d+\.\d+$/.test(cfg.version))return {status:"review"};
      url="https://graph.facebook.com/"+cfg.version+"/"+cfg.phoneId+"/messages";
      options.headers={Authorization:"Bearer "+env.WHATSAPP_TOKEN,"Content-Type":"application/json"};
      options.body=JSON.stringify({messaging_product:"whatsapp",to:recipient.slice(1),type:"template",
        template:{name:template,language:{code:cfg.language||"en"},components:[{type:"body",parameters:variables.map(text=>({type:"text",text}))}]}});
    }else{
      const sid=env.TWILIO_ACCOUNT_SID;if(!/^AC[a-f0-9]{32}$/i.test(sid))return {status:"review"};
      url="https://api.twilio.com/2010-04-01/Accounts/"+sid+"/Messages.json";
      options.headers={Authorization:"Basic "+btoa(sid+":"+env.TWILIO_AUTH_TOKEN),"Content-Type":"application/x-www-form-urlencoded"};
      options.body=new URLSearchParams({To:recipient,MessagingServiceSid:cfg.service,ContentSid:template,
        ContentVariables:JSON.stringify(Object.fromEntries(variables.map((v,i)=>[String(i+1),v])))});
    }
  }
  const res=await fetch(url,options);
  if(res.status===429||job.channel==="email"&&res.status>=500)return {status:"queued"};
  if(!res.ok)return {status:"review"};
  const data=await res.json(),id=data.messages?.[0]?.id||data.sid||data.id;
  return id?{status:"accepted",id}:{status:"review"};
}
async function flushDispatch(env,ref=""){
  const db=env.DB;
  const jobs=await staffRows(db,`SELECT * FROM royal_dispatch WHERE status='queued' AND next_try<=unixepoch()
    AND (?='' OR reference=?) ORDER BY id LIMIT 4`,ref,ref);
  for(const job of jobs){
    if(!readyChannels(env).includes(job.channel))continue;
    const lock=await writeDesk(db,`UPDATE royal_dispatch SET status='sending',attempts=attempts+1,updated=unixepoch()
      WHERE id=? AND status='queued' AND attempts=?`,job.id,job.attempts);
    if(!lock.meta.changes)continue;
    let status="review",id=null;
    try{
      let row;
      if(["Account connected","Support received"].includes(job.event)){
        const ack=await one(db,"SELECT contact FROM royal_acknowledgements WHERE reference=? AND kind=? AND created_at>=unixepoch()-86400",job.reference,job.event);
        if(ack)row={total_paise:0,details:JSON.stringify({email:ack.contact,notify:true})};
      }else row=await liveRow(db,job.reference)||await one(db,"SELECT details,total_paise FROM royal_orders WHERE mode='live' AND captured_at IS NULL AND reference=?",job.reference);
      const d=JSON.parse(row.details);
      if(channelApproved(d,job.channel)&&!(job.event==="Payment failed"&&row.paid)&&
         !(closedSale(row)&&["Order placed","Packing","Shipped","Out for delivery","Paid"].includes(job.event))){
        ({status,id=null}=await sendNotice(env,job,row,d));
      }
    }catch{/* an ambiguous provider response is held for reconciliation */}
    if(status==="queued"&&job.attempts>=2)status="review";
    await writeDesk(db,"UPDATE royal_dispatch SET status=?,provider_id=?,updated=unixepoch(),next_try=unixepoch()+? WHERE id=?",status,id,60*4**job.attempts,job.id);
    if(status==="review")await flagIssue(env,"message","operations",job.reference);
    if(status!=="queued"&&["Account connected","Support received"].includes(job.event))
      await writeDesk(db,"UPDATE royal_acknowledgements SET contact='' WHERE reference=?",job.reference);
    await auditService(db,"message."+job.channel+"."+status,status==="accepted"?202:503);
  }
  return json({ok:true});
}


// The publisher snapshot is a dated import. Store measurements come from D1.
async function importCampaign(db,d){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d.day)||d.day>indiaDay(Date.now()))return deskBad();
  const data={day:d.day};
  for(const key of ["photos","videos","photoPosts","videoPosts","scheduled","failed","impressions","remaining"]){
    if(!deskInt(d[key],1000000000)&&!(key==="impressions"&&d[key]===null))return deskBad();
    data[key]=d[key];
  }
  await writeDesk(db,"INSERT INTO royal_campaign_runs(day,snapshot) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET snapshot=excluded.snapshot,updated=unixepoch()",data.day,JSON.stringify(data));
  return json({ok:true});
}
async function operations(env){
  const db=env.DB,day=indiaDay(Date.now());
  const [metrics,sales,tax,events,delivery,pending,last,payment,refund,docs,requests]=await Promise.all([
    staffRows(db,"SELECT kind,sum(n) n FROM royal_activity WHERE day=? GROUP BY kind",day),
    one(db,deskOrders+`SELECT count(*) orders,count(CASE WHEN paid IS NOT NULL AND stage NOT IN ('Cancelled','Returned') THEN 1 END) confirmed,
      coalesce(sum(CASE WHEN paid IS NOT NULL AND stage NOT IN ('Cancelled','Returned') THEN total_paise ELSE 0 END),0) revenue
      FROM ledger WHERE date(created_at,'unixepoch','+330 minutes')=?`,day),
    one(db,"SELECT count(*) n FROM royal_tax_docs"),
    staffRows(db,"SELECT action,status,created_at FROM royal_events WHERE status>=400 ORDER BY id DESC LIMIT 8"),
    staffRows(db,"SELECT channel,status,count(*) n FROM royal_dispatch GROUP BY 1,2"),
    staffRows(db,`SELECT reference,created_at FROM royal_orders WHERE captured_at IS NULL AND order_id IS NOT NULL AND mode=?
      ORDER BY created_at DESC LIMIT 12`,activeMode(env)),
    one(db,"SELECT snapshot FROM royal_campaign_runs ORDER BY day DESC LIMIT 1"),
    staffRows(db,"SELECT kind,count(*) n FROM royal_gateway_events WHERE date(created_at,'unixepoch','+330 minutes')=? GROUP BY kind",day),
    one(db,"SELECT count(*) n FROM royal_refund_jobs WHERE state IN ('Review','Failed')"),
    staffRows(db,"SELECT id,fiscal,issued,reference FROM royal_tax_docs ORDER BY id DESC LIMIT 25"),
    staffRows(db,deskOrders+`SELECT reference,created_at,
      json_extract(details,'$.buyerGstin') IS NOT NULL AS business
      FROM ledger WHERE source IN ('transfer','online') AND paid IS NOT NULL
      AND stage NOT IN ('Cancelled','Returned') AND refund IS NULL
      AND json_extract(details,'$.invoiceRequested')=1
      AND NOT EXISTS(SELECT 1 FROM royal_tax_docs t WHERE t.reference=ledger.reference)
      ORDER BY created_at ASC LIMIT 50`)]);
  const snapshot=last?JSON.parse(last.snapshot):settings(env,"RR_CAMPAIGN_SUMMARY");
  return json({automation:await controlRoom(env),invoiceRequests:requests,documents:docs.map(d=>({number:invoiceNumber(d),issued:d.issued,reference:d.reference})),logistics:env.RR_LOGISTICS==="approved-free"&&(!!env.DELHIVERY_TOKEN||!!env.RR_QUOTE_TOKEN),day,metrics,sales,tax:tax.n,taxReady:billingApproved(env),
    events,delivery,pending,payment,channels:readyChannels(env),refund:refund.n,
    snapshot:snapshot.day?snapshot:null,gateway:activeMode(env),hosted:!!transferSettings(env),bank:false});
}


// PIN directory and a separately authorised courier check. No customer details
// go to lookup providers. Delhivery pin-code service does not promise a date.
function postalPlace(pin){
  if(!validPin(pin))return null;
  const [states,places,directory,locationNames]=postalDirectory,[key,city,district]=directory[pin]||[];
  if(!Number.isInteger(key))return null;
  const area=places[Math.floor(key/100)].replace(/ H\.O\.?$/,"").replace(/^Kolkatta$/,"Kolkata").replace(/^Bangalore$/,"Bengaluru");
  return {pin,area,city:locationNames[city]||null,district:locationNames[district]||null,state:states[key%100],country:"India"};
}
// Only providers covered by Royal Ranch's agreements. Credentials live in hosting.
const carrierNames=["Delhivery","Safexpress","VRL Logistics","DTDC"];
function carrierName(input){
  const key=String(input||"").toLowerCase().replace(/[^a-z]/g,"");
  return carrierNames.find(v=>v.toLowerCase().replace(/ /g,"")===key)||(key==="vrl"?"VRL Logistics":null);
}
function shipmentDate(d){
  return typeof d==="string"&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
}
// Quote API amounts are in whole rupees. A positive quote requires manual review.
function chooseRoute(q,pin){
  if(q.pin!==pin||q.currency!=="INR"||!Number.isFinite(q.validUntil)||q.validUntil<=Date.now())return null;
  if(!Array.isArray(q.options))return q;
  const seen=new Set(),choices=[];
  for(const v of q.options){
    if(!v||!carrierNames.includes(v.carrier)||seen.has(v.carrier)||v.pin&&v.pin!==pin||
       v.currency&&v.currency!=="INR"||v.validUntil!==undefined&&!(Number.isFinite(v.validUntil)&&v.validUntil>Date.now()))continue;
    seen.add(v.carrier);
    if(v.prepaid===true&&v.standard===true&&v.remoteRestricted===false&&Number.isSafeInteger(v.charge)&&v.charge>=0&&v.charge<=100000)choices.push(v);
  }
  // Prioritise the lowest confirmed rate. Break ties with the earliest valid date.
  const due=v=>shipmentDate(v.eta)&&v.eta>=indiaDay(Date.now())?v.eta:"9999-12-31";
  const option=choices.sort((a,b)=>a.charge-b.charge||due(a).localeCompare(due(b)))[0];
  if(option)return {...option,pin,currency:"INR",validUntil:q.validUntil};
  if(seen.size===carrierNames.length&&q.options.length===seen.size&&q.options.every(o=>o.prepaid===false))
    return {pin,currency:"INR",validUntil:q.validUntil,prepaid:false,standard:false};
  return null;
}
// Called only after the private order check. Never send customer details to a carrier.
async function shipmentUpdate(env,row){
  const carrier=carrierName(row.courier),awb=String(row.tracking||"").trim();
  if(!carrier||!row.paid||!["Packing","Shipped","Out for delivery"].includes(row.stage)||
    !/^[A-Za-z0-9][A-Za-z0-9/-]{3,49}$/.test(awb)||env.RR_TRACKING!=="approved")return null;
  try{
    const endpoint=new URL(env.RR_SHIPMENT_URL);
    if(!env.RR_SHIPMENT_TOKEN||endpoint.protocol!=="https:"||endpoint.username||endpoint.password)return null;
    const r=await fetch(endpoint,{method:"POST",headers:{Authorization:"Bearer "+env.RR_SHIPMENT_TOKEN,
      "Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({carrier,awb}),
      redirect:"error",cache:"no-store",signal:AbortSignal.timeout(4500)});
    if(!r.ok)return null;
    const t=await r.json(),now=Date.now();
    if(t.carrier!==carrier||t.awb!==awb||!Number.isFinite(t.checkedAt)||t.checkedAt>now+30000||now-t.checkedAt>900000||
       !["Picked up","In transit","Shipped","Out for delivery","Delivered","Delivery attempted","Delayed","Returning to sender"].includes(t.status))return null;
    const eta=t.status!=="Delivered"&&shipmentDate(t.eta)&&t.eta>=indiaDay(now)?t.eta:null;
    return {carrier,status:t.status,checkedAt:t.checkedAt,eta};
  }catch{return null;}
}
// Keep authoritative fulfilment, payment and return decisions on the store desk.
// Relay only confirmed progress, using the existing per-event notification deduplication.
async function orderShipment(env,row){
  const synced=await parcelScan(env,row);if(synced)return synced;
  const update=await shipmentUpdate(env,row);
  if(!update)return null;
  const stage=({"Picked up":"Shipped","In transit":"Shipped",Shipped:"Shipped","Out for delivery":"Out for delivery"})[update.status];
  if(stage&&workStages.indexOf(stage)>workStages.indexOf(row.stage)){
    try{
      const saved=await writeDesk(env.DB,`UPDATE royal_fulfilment SET stage=?,revision=revision+1,updated_at=unixepoch()
        WHERE reference=? AND source=? AND revision=? AND tracking=? AND courier=? AND stage=?`,stage,row.reference,row.source,row.revision,row.tracking,row.courier,row.stage);
      if(!saved.meta.changes)return null;
      row.stage=stage;
      await serviceEvent(env,row.reference,stage);
    }catch{return null;}
  }
  return update;
}


async function deliveryResult(env,pin){
  if(typeof pin!=="string"||!/^[1-9]\d{5}$/.test(pin))return null;
  const place=postalPlace(pin);if(!place)return null;
  const info={...place,cod:false,standard:null,remote:null,prepaid:null,pickup:null,express:null,eta:null,dispatch:null,days:null,charge:null,source:"directory"};
  const c=shipSettings(env);
  if(c&&Number.isFinite(c.probeKg)&&c.probeKg>0){
    try{
      const courier=await shippingRoute(env,c,pin,{weight:c.probeKg});
      info.source="Shiprocket";info.prepaid=info.standard=!!courier;
      return info;
    }catch{await flagIssue(env,"shipping","commerce");}
  }
  if(env.RR_LOGISTICS!=="approved-free")return info;
  try{
    if(env.DELHIVERY_TOKEN){
      const res=await fetch("https://track.delhivery.com/c/api/pin-codes/json/?filter_codes="+pin,{
        headers:{Authorization:"Token "+env.DELHIVERY_TOKEN,Accept:"application/json"},redirect:"error",signal:AbortSignal.timeout(4000)});
      if(res.ok){
        const items=(await res.json()).delivery_codes;
        const data=items?.map(r=>r.postal_code).find(r=>String(r.pin)===pin);
        if(data){
          const yesNo=v=>v==="Y"?true:v==="N"?false:null;
          info.prepaid=yesNo(data.pre_paid);info.standard=info.prepaid;
          info.pickup=yesNo(data.pickup);info.source="Delhivery";
        }
      }
    }
    // Optional merchant-owned, carrier-backed PIN estimates for standard parcels.
    if(env.RR_QUOTE_URL&&env.RR_QUOTE_TOKEN){
      const url=new URL(env.RR_QUOTE_URL);
      if(url.protocol!=="https:"||url.username||url.password)return info;
      url.searchParams.set("pin",pin);
      const r=await fetch(url,{headers:{Authorization:"Bearer "+env.RR_QUOTE_TOKEN},redirect:"error",signal:AbortSignal.timeout(4000)});
      if(!r.ok){await flagIssue(env,"quote","commerce");return info;}
      const q=chooseRoute(await r.json(),pin),today=indiaDay(Date.now());
      if(!q){await flagIssue(env,"quote","commerce");return info;}
      if(q.pin===pin&&q.currency==="INR"&&q.validUntil>Date.now()&&typeof q.prepaid==="boolean"){
        info.prepaid=q.prepaid;info.source=carrierNames.includes(q.carrier)?q.carrier:"Courier";
        info.standard=typeof q.standard==="boolean"?q.standard:null;
        info.remote=typeof q.remoteRestricted==="boolean"?q.remoteRestricted:null;
        for(const k of ["express","pickup"])if(typeof q[k]==="boolean")info[k]=q[k];
        if(q.prepaid&&info.standard!==false&&info.remote!==true&&shipmentDate(q.dispatch)&&shipmentDate(q.eta)&&q.dispatch>=today&&q.eta>=q.dispatch){
          info.dispatch=q.dispatch;info.eta=q.eta;info.days=(Date.parse(q.eta)-Date.parse(today))/86400000;
        }
        if(q.prepaid&&info.standard!==false&&info.remote!==true&&Number.isSafeInteger(q.charge)&&q.charge>=0&&q.charge<=100000)info.charge=q.charge;
      }
    }
  }catch{await flagIssue(env,"shipping","commerce");}
  return info;
}
