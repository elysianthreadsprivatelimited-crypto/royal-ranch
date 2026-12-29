// Only the hosted server runs this file. It uses the published catalogue and
// payment rules prepended by tools/payment-server.cjs. No secret goes to the browser.
const apiPath = "/api/payments/";
const json = (data, status = 200) => Response.json(data, {
  status, headers: {"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}
});
const reject = (status = 400) => json({error:"Payment request unavailable"}, status);
const referenceOK = value => typeof value === "string" &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
const encode = value => new TextEncoder().encode(value);

function activeMode(env) {
  const mode = env.RAZORPAY_MODE;
  if (!["test","live"].includes(mode) || !env.DB || !env.RAZORPAY_KEY_SECRET ||
      !env.RAZORPAY_WEBHOOK_SECRET || !env.RAZORPAY_KEY_ID?.startsWith("rzp_" + mode + "_")) return "off";
  return mode;
}
async function razorpay(env, route, payload) {
  const authorization = btoa(env.RAZORPAY_KEY_ID + ":" + env.RAZORPAY_KEY_SECRET);
  const result = await fetch("https://api.razorpay.com/v1/" + route, {
    method:payload ? "POST" : "GET", redirect:"error",
    headers:{"Authorization":"Basic " + authorization, "Content-Type":"application/json"},
    body:payload ? JSON.stringify(payload) : undefined, signal:AbortSignal.timeout(12000)
  });
  if (!result.ok) throw Error("Razorpay unavailable");
  return result.json();
}
async function signatureOK(secret, raw, hex) {
  if (!secret || typeof hex !== "string" || !/^[a-f0-9]{64}$/i.test(hex)) return false;
  const bytes = Uint8Array.from(hex.match(/../g), pair => parseInt(pair, 16));
  const key = await crypto.subtle.importKey("raw", encode(secret),
    {name:"HMAC",hash:"SHA-256"}, false, ["verify"]);
  return crypto.subtle.verify("HMAC", key, bytes, raw);
}
function orderResponse(env, row) {
  if (!row.order_id || row.captured_at) return reject(409);
  return json({keyId:env.RAZORPAY_KEY_ID, reference:row.reference, orderId:row.order_id,
    mode:row.mode, now:row.now_paise, delivery:row.delivery_paise});
}

// A hosted Razorpay page is an independent payment channel. Neither the
// account number nor any legacy QR can be returned by the checkout API.
function transferSettings(env) {
  return env.DB && activeMode(env)==="off" && env.RAZORPAY_MODE!=="test" &&
    env.ROYAL_RAZORPAY_LINK==="https://razorpay.me/@royalranchluxury"
    ? {paymentPage:env.ROYAL_RAZORPAY_LINK} : null;
}

// Check the whole basket and reserve it in one SQLite write. Concurrent orders
// cannot both reserve the last unit. Never trust quantities supplied as stock.
const stockGuard = `NOT EXISTS (
  SELECT 1 FROM json_each(?, '$.items') desired
  LEFT JOIN royal_allocated reserved ON reserved.sku=json_extract(desired.value,'$.sku')
  WHERE json_extract(desired.value,'$.qty') + coalesce(reserved.units,0)
        > json_extract(desired.value,'$.opening')
)`;

// A retry must follow the same payment rules as reopening a saved link.
function pendingTransfer(db,key) {
  return db.prepare(`SELECT t.reference,t.total_paise,t.details FROM royal_transfers t
    WHERE t.reference=? AND NOT EXISTS (
      SELECT 1 FROM royal_fulfilment f WHERE f.source='transfer' AND f.reference=t.reference
        AND (f.stage IN ('Cancelled','Returned') OR f.confirmed_at IS NOT NULL)
    )`).bind(key).first();
}
async function transferRequest(env, reference, total, details) {
  const beneficiary = transferSettings(env);
  if (!beneficiary) return reject(503);
  const amount = total * 100;
  const inserted = await env.DB.prepare(`INSERT INTO royal_transfers
    (reference,total_paise,details) SELECT ?,?,? WHERE ${stockGuard}
    ON CONFLICT(reference) DO NOTHING`)
    .bind(reference,amount,details,details).run();
  if (!inserted.meta.changes) {
    const row = await pendingTransfer(env.DB,reference);
    if (!row || row.total_paise !== amount || row.details !== details) return reject(409);
  }
  if(inserted.meta.changes){
    await flagIssue(env,"pending","payments",reference);
    if(readyChannels(env).length)await serviceEvent(env,reference,"Order placed");
  }
  return json({reference, now:amount, delivery:0, status:"pending", beneficiary});
}

// Use only trusted catalogue prices. The client total is a stale-price check.
async function createOrder(env, data, mode, transfer = false, customerKey, accountEmail) {
  const {cart, promo, method, reference, customer, phone, address, gift, note} = data;
  if (method!=="online" || transfer!==(mode==="hosted")) return reject();
  if(!Array.isArray(cart)||cart.length>200)return reject();
  const catalogue=await buyerOrderCatalogue(env.DB,cart);
  const validText = (s,min,max) => typeof s === "string" && s.trim().length >= min && s.length <= max;
  if (!referenceOK(reference) || mode !== data.mode || !canOrder(cart,catalogue) ||
      typeof promo !== "string" || (promo && !Object.hasOwn(COUPONS,promo)) ||
      !validText(customer,1,90) || !validPin(data.pin) || !validText(address,8,480) || !validText(phone,10,20) ||
      !/^(?:91|0)?[6-9]\d{9}$/.test(phone.replace(/[\s()+-]/g,"")) ||
      typeof gift !== "boolean" || !validText(note,0,180)) return reject();
  if(env.RR_LOGISTICS==="approved-free"){
    const quote=await deliveryResult(env,data.pin.trim());
    // Never collect an unconfirmed charge. India checkout currently supports free delivery only.
    if(quote?.prepaid!==true||quote.remote===true||quote.standard===false||quote.charge>0)
      return deskError(409,"Please confirm courier coverage and charges with customer care.");
  }
  const variants = new Set(cart.map(p => JSON.stringify([p.id,p.colour,p.size])));
  if (variants.size !== cart.length) return reject();
  if(data.email!==undefined && (!validText(data.email,5,150)||!/^[\w.+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(data.email)))return reject();
  if([data.sms,data.whatsapp].some(v=>v!==undefined&&v!==true))return reject();
  if(data.notify!==undefined && (!data.email||data.notify!==true))return reject();
  if(data.city!==undefined&&!validText(data.city,1,80)||data.region!==undefined&&!validText(data.region,1,65))return reject();
  if(data.billing!==undefined&&!validText(data.billing,8,620))return reject();
  if(data.invoiceRequested!==undefined&&data.invoiceRequested!==true)return reject();
  if(data.buyerGstin!==undefined||data.business!==undefined){
    if(!data.invoiceRequested||!validTaxNumber(data.buyerGstin)||!validText(data.business,1,100))return reject();
  }
  const event=await activeEvent(env.DB);
  const allocations=[];
  const {subtotal, productSavings, discount, total} = bagTotals(cart, promo, catalogue,event,allocations);
  const plan = paymentPlan(total, method);
  if (!plan || total !== data.expectedTotal) return reject();
  const items = cart.map(({id, colour, size, qty},index) => {
    const item=catalogue.find(p=>p.id===id);
    const {name,price,originalPrice,discountPercent}=item;
    const option=selectionOf(item,colour,size);
    return {id,name,price,originalPrice,discountPercent,colour,size,qty,...(discount?{couponPaise:allocations[index]}:{}),sku:option.sku,opening:option.units};
  });
  const details = JSON.stringify({items,...(transfer?{checkout:"hosted"}:{}),subtotal,productSavings,discount,promo,billing:data.billing,city:data.city,region:data.region,
    verifiedMail:customerKey&&data.email&&data.email.toLowerCase()===accountEmail?true:undefined,invoiceRequested:data.invoiceRequested,buyerGstin:data.buyerGstin,business:data.business,email:data.email,notify:data.notify,sms:data.sms,whatsapp:data.whatsapp,event:event?.id,customer,phone,address:address.trim()+" · "+data.pin.trim(),gift,note:gift ? note : "",customerKey});
  if (transfer) return transferRequest(env,reference,total,details);
  const db = env.DB;
  // Reserve the reference before contacting Razorpay. Concurrent retries use one order.
  const inserted = await db.prepare(`INSERT INTO royal_orders
    (reference,mode,method,consent,total_paise,now_paise,delivery_paise,details)
    SELECT ?,?,?,?,?,?,?,? WHERE ?='test' OR ${stockGuard}
    ON CONFLICT(reference) DO NOTHING`)
    .bind(reference,mode,method,0,total*100,plan.now,plan.delivery,details,mode,details).run();
  if (!inserted.meta.changes) {
    const row = await db.prepare("SELECT * FROM royal_orders WHERE reference=?").bind(reference).first();
    if (!row || (mode==="live" && row.created_at*1000 < Date.now()-15*60000) ||
        row.mode !== mode || row.method !== method || row.details !== details ||
        row.now_paise !== plan.now || row.delivery_paise !== plan.delivery) return reject(409);
    return orderResponse(env,row);
  }
  const receipt = "RR" + reference.replaceAll("-","");
  const order = await razorpay(env,"orders",{
    amount:plan.now, currency:"INR", receipt, partial_payment:false,
    notes:{method, total_paise:String(total*100), delivery_paise:String(plan.delivery)}
  });
  if (!/^order_[A-Za-z0-9]+$/.test(order.id) || order.amount !== plan.now ||
      order.receipt !== receipt || order.currency !== "INR" || order.status !== "created") return reject(502);
  await db.prepare("UPDATE royal_orders SET order_id=? WHERE reference=?").bind(order.id,reference).run();
  return orderResponse(env,{mode,reference,order_id:order.id,now_paise:plan.now,delivery_paise:plan.delivery});
}

// Both a signed webhook and the browser's signed response can arrive first.
// Replays for the same payment are harmless. A second payment cannot replace it.
async function recordCapture(db,row,payment,signature = null) {
  if (!row.order_id || payment.order_id !== row.order_id || payment.currency !== "INR" ||
      payment.amount !== row.now_paise || !/^pay_[A-Za-z0-9]+$/.test(payment.id) ||
      payment.status !== "captured" || payment.captured !== true || payment.amount_refunded > 0) return false;
  const result = await db.prepare(`UPDATE royal_orders SET payment_id=?, captured_at=COALESCE(captured_at,unixepoch()),
    checkout_signature=COALESCE(checkout_signature,?) WHERE reference=? AND (payment_id IS NULL OR payment_id=?)`)
    .bind(payment.id,signature,row.reference,payment.id).run();
  return result.meta.changes === 1;
}
async function verifyCheckout(env,data) {
  const {reference,razorpay_payment_id:id,razorpay_order_id:orderId,razorpay_signature:signature} = data;
  if (!referenceOK(reference) || typeof id !== "string" || !/^pay_[A-Za-z0-9]+$/.test(id)) return reject();
  const row = await env.DB.prepare("SELECT * FROM royal_orders WHERE reference=?").bind(reference).first();
  if (!row?.order_id || row.order_id !== orderId || row.mode !== activeMode(env) ||
      !(await signatureOK(env.RAZORPAY_KEY_SECRET,encode(row.order_id + "|" + id),signature))) return reject(403);
  const payment = await razorpay(env,"payments/" + id);
  if (payment.id !== id || !(await recordCapture(env.DB,row,payment,signature))) return reject(409);
  if(row.mode==="live")await serviceEvent(env,row.reference,"Paid");
  return json({captured:true,reference,mode:row.mode,now:row.now_paise,delivery:row.delivery_paise});
}
async function webhook(env,request,raw) {
  if (!(await signatureOK(env.RAZORPAY_WEBHOOK_SECRET,raw,request.headers.get("X-Razorpay-Signature")))) return reject(403);
  const event = JSON.parse(new TextDecoder().decode(raw));
  if(["refund.processed","refund.failed","refund.created"].includes(event.event)){
    const r=event.payload?.refund?.entity;
    if(!r||r.status!==({"refund.processed":"processed","refund.failed":"failed","refund.created":"pending"})[event.event])return reject();
    if(!await receiveRefund(env,r))await auditService(env.DB,"refund.unmatched",409);
    return json({received:true});
  }
  if (!["payment.captured","payment.authorized","payment.failed"].includes(event.event)) return json({received:true});
  const payment = event.payload?.payment?.entity;
  if (!payment?.order_id) return reject();
  const row = await env.DB.prepare("SELECT * FROM royal_orders WHERE order_id=?").bind(payment.order_id).first();
  if (!row)return reject(409);
  if (!(await gatewayStatus(env,row,payment,event.event.split(".")[1]))) return reject(409);
  return json({received:true});
}

// Only the digest of the boutique's shareable invoice link is stored on the server.
// An order link uses the random reference issued for a pending hosted request.
// Neither route returns the customer's name, address, phone, items or gift notes.
async function paymentLink(env, data) {
  const beneficiary = transferSettings(env);
  const key = data.key;
  if (!beneficiary || typeof key !== "string") return reject(404);
  if (!referenceOK(key)) return reject(404);
  const row = await pendingTransfer(env.DB,key);
  if (!row || !Number.isSafeInteger(row.total_paise) || row.total_paise <= 0) return reject(404);
  const record=JSON.parse(row.details);
  const catalogue=await buyerOrderCatalogue(env.DB,record.items);
  if(record.checkout!=="hosted"||!record.items?.length||!record.items.every(item=>purchasePhoto(catalogue.find(p=>p.id===item.id))))return reject(409);
  return json({kind:"order",reference:row.reference,now:row.total_paise,beneficiary});
}

async function payments(request,env,url) {
  const route = url.pathname.slice(apiPath.length);
  const mode = activeMode(env);
  if (route === "inventory" && request.method === "GET") {
    const id=Number(url.searchParams.get("id")), p=byId.get(id)||(await lookupBuyerStyles(env.DB,[id]))[0];
    if(!p || !p.verified || !env.DB) return reject(404);
    const items=inventoryFor(p);
    const held=await staffRows(env.DB,"SELECT sku,units FROM royal_allocated WHERE sku LIKE ?",items[0].sku.split("-").slice(0,2).join("-")+"-%");
    const reserved=new Map(held.map(r=>[r.sku,r.units]));
    return json({stock:Object.fromEntries(items.map(v=>[v.sku,Math.max(0,v.units-(reserved.get(v.sku)||0))]))});
  }
  if (route === "config" && request.method === "GET") {
    const channels=readyChannels(env);
    return json({mode,hostedLink:!!transferSettings(env),...(channels.length?{channels}:{})});
  }
  if (request.method !== "POST" || !["order","hosted","verify","webhook","link"].includes(route)) return reject(404);
  if (route !== "webhook" && (request.headers.get("Origin") !== url.origin ||
      request.headers.get("Content-Type")?.split(";")[0] !== "application/json")) return reject(403);
  if (route === "hosted" && !transferSettings(env)) return reject(503);
  if (route === "webhook" && (!env.DB || !env.RAZORPAY_WEBHOOK_SECRET)) return reject(503);
  if ((route === "order" || route === "verify") && mode === "off") return reject(503);
  if (Number(request.headers.get("content-length")) > 65536) return reject(413);
  const raw = await request.arrayBuffer();
  if (raw.byteLength > 65536) return reject(413);
  if (route === "webhook") return webhook(env,request,raw);
  let data;
  try { data = JSON.parse(new TextDecoder().decode(raw)); } catch { return reject(); }
  if (!data || typeof data !== "object") return reject();
  if (route === "link") return paymentLink(env,data);
  const accountEmail=request.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  if (route === "hosted") return createOrder(env,data,"hosted",true,await customerKey(request),accountEmail);
  return route === "order" ? createOrder(env,data,mode,false,await customerKey(request),accountEmail) : verifyCheckout(env,data);
}

// RSS for free catalogue listings. Only advertise variants with matching
// approved photographs. Read aggregate stock reservations, never order details.
async function merchantFeed(env,request){
  const held = await staffRows(env.DB,"SELECT sku, units FROM royal_allocated WHERE units>?",0);
  const reserved = new Map(held.map(row=>[row.sku,row.units]));
  const xml=value=>String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const entries=[];
  for(const p of products){
    if(!purchasePhoto(p))continue;
    for(const size of p.sizes){
      const v=selectionOf(p,p.colours[0],size);
      const available=p.availability==="InStock" && v.units>(reserved.get(v.sku)||0);
      const department=shoeDepartment(p);
      const gender=department==="Women"?"female":department==="Men"?"male":null;
      const fields={
        id:v.sku,item_group_id:"RR-"+p.id,title:p.name+" · "+v.colour+" · "+size,
        description:p.description,link:productInfo(p).url+"?sku="+v.sku,image_link:storeURL+(p.detailImage||p.image),
        brand:"Royal Ranch",product_type:p.category+" > "+styleGroup(p)+" > "+p.collection,
        color:v.colour,size,condition:"new",availability:available?"in_stock":"out_of_stock",
        price:(p.originalPrice||p.price)+".00 INR",...(p.originalPrice?{sale_price:p.price+".00 INR"}:{}),
        age_group:p.category==="Kids"?"kids": "adult",...(gender?{gender}:{}),
        ...(p.category==="Footwear"?{size_system:"UK"}:{})
      };
      const extra=(p.photos||[]).filter(f=>f!==(p.detailImage||p.image)).slice(0,10)
        .map(f=>"<g:additional_image_link>"+xml(storeURL+f)+"</g:additional_image_link>").join("");
      entries.push("<item>"+Object.entries(fields).map(([k,value])=>"<g:"+k+">"+xml(value)+"</g:"+k+">").join("")+extra+"</item>");
    }
  }
  const rss='<?xml version="1.0" encoding="UTF-8"?>\n<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0"><channel><title>Royal Ranch India</title><link>'+storeURL+'</link><description>Photographed styles available for online ordering in India.</description>\n'+entries.join("\n")+'\n</channel></rss>';
  return new Response(request.method==="HEAD"?null:rss,{headers:{"Content-Type":"application/rss+xml; charset=utf-8","Cache-Control":"public, max-age=300","X-Content-Type-Options":"nosniff"}});
}


// Reconcile public product HTML with the same reservation ledger as the feed.
// This is important for crawlers and link previews which never execute JavaScript.
const publicStyles=new Map(products.filter(p=>p.verified).map(p=>["/"+productInfo(p).path,p]));
async function stockPage(request,env,url){
  const pages=typeof hostedTemplates==="undefined"?null:hostedTemplates;
  const key=url.pathname.replace(/\/index\.html$/,"/").replace(/\.html$/,"");
  const plain=key.replace(/\/$/,"")||"/";
  const route=publicStyles.has(key+"/")?key+"/":pages&&Object.hasOwn(pages,plain)?plain:key;
  // Bookmarked links should share the same photo, metadata and availability
  // as their permanent page, including with JavaScript disabled.
  if(route==="/product"&&["GET","HEAD"].includes(request.method)){
    const id=url.searchParams.get("id");
    const sku=url.searchParams.get("sku");
    const code=id===null?sku?.match(/^RR-(\d+)-\d\d-\d\d$/)?.[1]:id.match(/^(?:RR-)?(\d+)$/i)?.[1];
    const old=byId.get(Number(code));
    if(old?.verified&&(id!==null||inventoryFor(old).some(x=>x.sku===sku))){
      const target=new URL("/"+productInfo(old).path,url);
      target.search=url.search;
      target.searchParams.delete("id");
      return Response.redirect(target.href,308);
    }
  }
  const shell=pages&&Object.hasOwn(pages,route)?pages[route]:null;
  const p=publicStyles.get(route);
  if(shell){
    if(!["HEAD","GET"].includes(request.method))return reject(405);
    if(route!==url.pathname){
      const redirect=new URL(url);
      redirect.pathname=route;
      return Response.redirect(redirect.href,308);
    }
    if(!p||request.method==="HEAD"){
      const sensitive=p||/^\/(admin|account|cart|checkout|tracking|review-admin|pay|grievance)$/.test(route);
      return new Response(request.method==="HEAD"?null:shell,
        {headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":sensitive?"no-store":"public, max-age=0, must-revalidate"}});
    }
  }else if(!p||!env.DB||request.method!=="GET")return env.ASSETS.fetch(request);
  const response=shell?new Response(shell,{headers:{"Content-Type":"text/html; charset=utf-8"}}):await env.ASSETS.fetch(request);
  if(response.status!==200||!response.headers.get("content-type")?.includes("text/html"))return response;
  if(!purchasePhoto(p))return new Response(response.body,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});
  const variants=inventoryFor(p);
  let stock=null;
  try{
    const stem=variants[0].sku.split("-").slice(0,2).join("-")+"-%";
    const held=await staffRows(env.DB,"SELECT sku,units FROM royal_allocated WHERE sku LIKE ?",stem);
    const reserved=new Map(held.map(r=>[r.sku,r.units]));
    stock=p.availability==="InStock"&&variants.some(v=>v.units>(reserved.get(v.sku)||0));
  }catch{/* Don't announce an unverified availability status. */}
  const headers=new Headers(response.headers);
  for(const key of ["content-length","content-encoding","etag","last-modified"])headers.delete(key);
  headers.set("Cache-Control","no-store");
  const availability=stock===null?"Check size availability":stock?"In stock":"Out of stock";
  let html=(await response.text()).replace(/<small class="sample-note">[^<]*<\/small>/,`<small class="sample-note">${availability}</small>`)
    .replace(/(<script id="product-schema" type="application\/ld\+json">)([\s\S]*?)(<\/script>)/,(_,open,raw,close)=>{
      const data=JSON.parse(raw);
      if(data.offers){
        if(stock===null)delete data.offers.availability;
        else data.offers.availability="https://schema.org/"+(stock?"InStock":"OutOfStock");
      }
      return open+"\n"+JSON.stringify(data,null,2).replaceAll("<","\\u003c")+"\n  "+close;
    });
  if(!stock)html=html.replace('>Buy now</a>',stock===false?'>Request a size alert</a>':'>Check availability</a>');
  else html=html.replace('>Request a size alert</a>','>Buy now</a>');
  return new Response(html,{status:200,headers});
}


export default {
  async fetch(request,env,ctx) {
    let response;
    try{response=await serveRoyal(request,env);}catch{response=reject(503);}
    // Optional background maintenance is driven by real visits. No external
    // requests or database writes here when providers are disabled.
    if(ctx?.waitUntil&&request.method==="GET"&&response.ok&&env.DB&&
       ["/","/account","/tracking","/admin","/api/commerce/availability"].includes(new URL(request.url).pathname)&&
       (shipSettings(env)||readyChannels(env).length)){
      ctx.waitUntil(maintenance(env).catch(()=>auditService(env.DB,"queue.review",503)));
    }
    if(response.status>=400){
      const log=observeResponse(env,new URL(request.url).pathname,response.status).catch(()=>{});
      if(ctx?.waitUntil)ctx.waitUntil(log);else await log;
    }
    const headers=new Headers(response.headers);
    headers.set("X-Content-Type-Options","nosniff");
    headers.set("Referrer-Policy","strict-origin-when-cross-origin");
    headers.set("Permissions-Policy","geolocation=(), camera=()");
    headers.set("Content-Security-Policy","base-uri 'self'; object-src 'none'; script-src-attr 'none'; frame-ancestors 'self'");
    headers.set("X-Frame-Options","SAMEORIGIN");
    headers.set("Strict-Transport-Security","max-age=86400");
    const pathname=new URL(request.url).pathname;
    if(/^\/(support|grievance|account|admin|cart|checkout|pay|tracking|review-admin)(?:\.html)?\/?$/.test(pathname)){
      headers.set("Referrer-Policy","no-referrer");
      headers.set("X-Frame-Options","SAMEORIGIN");
      headers.set("Content-Security-Policy","base-uri 'self'; object-src 'none'; script-src-attr 'none'; frame-ancestors 'self'"+
        ((/^\/(support|grievance)/.test(pathname))?"; script-src 'self'; form-action 'self'; connect-src 'self'":""));
    }
    if(/^\/(support|grievance)(?:\.html)?\/?$/.test(pathname))headers.set("Cache-Control","no-store");
    if(/^\/(account|admin|checkout|cart|tracking|pay|review-admin)(?:\.html)?\/?$/.test(pathname)){
      headers.set("Cache-Control","no-store");
      headers.set("X-Robots-Tag","noindex, nofollow");
    }
    if(pathname.startsWith("/api/")){
      headers.set("Cache-Control","no-store");
      if(response.status>=500&&env.DB){
        const task=auditService(env.DB,"service."+pathname.split("/")[2].replace(/[^a-z]/gi,"").slice(0,20),response.status);
        if(ctx?.waitUntil)ctx.waitUntil(task);else await task;
      }
    }
    return new Response(response.body,{headers,status:response.status,statusText:response.statusText});
  }
};
async function serveRoyal(request,env) {
    const url = new URL(request.url);
    if(request.method==="POST"&&url.pathname.startsWith("/api/")){
      try{if(await limitRequests(request,env.DB,url))return deskError(429,"Please wait a minute before trying again.");}
      catch{return reject(503);}
    }
    if(url.pathname==="/api/health"&&request.method==="GET"){
      try{
        const probe=await one(env.DB,"SELECT 1 AS ok, MAX(id) AS newest FROM royal_incidents");
        if(probe?.ok!==1)return json({available:false},503);
        return json({available:true});
      }catch{return json({available:false},503);}
    }
    if(url.pathname==="/api/catalogue"){
      if(request.method!=="GET")return reject(405);
      try{return await buyerList(env.DB,url.searchParams);}catch{return reject(503);}
    }
    if(url.pathname==="/api/report")return reportIssue(request,env,url);
    if(url.pathname==="/catalogue.xml" && ["GET","HEAD"].includes(request.method)){
      try {return await merchantFeed(env,request);}
      catch { return reject(503); }
    }
    if(url.pathname.startsWith("/api/grievance/")){
      try{return await grievanceRequest(request,env,url);}
      catch{return deskError(503,"Complaint service unavailable. Please retry or use the contact details on this page.");}
    }
    if(url.pathname.startsWith("/api/commerce/")){
      try{return await commerce(request,env,url);}catch{return reject(503);}
    }
    if (url.pathname.startsWith("/api/customer/")) {
      try { return await customerAccount(request,env,url); }
      catch { return json({error:"Account service unavailable."},503); }
    }
    if (url.pathname.startsWith("/api/store/")) {
      try { return await storeDesk(request,env,url); }
      catch { return json({error:"Store service unavailable. Please retry."},503); }
    }
    if (url.pathname.startsWith("/api/reviews/")) {
      try { return await reviewsAPI(request,env,url); }
      catch { return json({error:"Review service unavailable"},503); }
    }
    if (!url.pathname.startsWith(apiPath)) return stockPage(request,env,url);
    // Keep customer data and upstream errors out of public responses and logs.
    try { return await payments(request,env,url); }
    catch { return reject(502); }
  }
