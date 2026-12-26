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

// Public configuration tells the checkout which options exist, never where to pay.
// Keep the account and any original QR in private hosting settings.
function transferSettings(env) {
  if (!env.DB || !env.ROYAL_BANK || env.RAZORPAY_MODE === "test") return null;
  let bank;
  try { bank = JSON.parse(env.ROYAL_BANK); } catch { return null; }
  if (bank?.enabled !== true || !/^[0-9]{9,18}$/.test(bank.account) ||
      typeof bank.account !== "string" || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(bank.ifsc) ||
      ![bank.payee,bank.name,bank.branch].every(v => typeof v === "string" && v.trim())) return null;
  const {payee, name, branch, account, ifsc} = bank;
  const result = {payee, name, branch, account, ifsc};
  // Configure the UPI address and its checked, reusable QR together on the server.
  const upi = env.ROYAL_UPI_ID || bank.upi;
  if (typeof upi === "string" && /^[\w.-]+@[a-zA-Z0-9]+$/.test(upi) &&
      /^iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(env.ROYAL_QR_PNG || "")) {
    result.upi = upi;
    result.qr = env.ROYAL_QR_PNG;
  }
  return result;
}

// Check the whole basket and reserve it in one SQLite write. Concurrent orders
// cannot both reserve the last unit. Never trust quantities supplied as stock.
const stockGuard = `NOT EXISTS (
  SELECT 1 FROM json_each(?, '$.items') desired
  LEFT JOIN royal_reserved_skus reserved ON reserved.sku=json_extract(desired.value,'$.sku')
  WHERE json_extract(desired.value,'$.qty') + coalesce(reserved.units,0)
        > json_extract(desired.value,'$.opening')
)`;

async function transferRequest(env, reference, total, details) {
  const beneficiary = transferSettings(env);
  if (!beneficiary) return reject(503);
  const amount = total * 100;
  const inserted = await env.DB.prepare(`INSERT INTO royal_transfers
    (reference,total_paise,details) SELECT ?,?,? WHERE ${stockGuard}
    ON CONFLICT(reference) DO NOTHING`)
    .bind(reference,amount,details,details).run();
  if (!inserted.meta.changes) {
    const row = await env.DB.prepare("SELECT * FROM royal_transfers WHERE reference=? AND NOT EXISTS (SELECT 1 FROM royal_fulfilment f WHERE f.source='transfer' AND f.reference=royal_transfers.reference AND f.stage IN ('Cancelled','Returned'))").bind(reference).first();
    if (!row || row.total_paise !== amount || row.details !== details) return reject(409);
  }
  return json({reference, now:amount, delivery:0, status:"pending", beneficiary});
}

// Use only trusted catalogue prices. The client total is a stale-price check.
async function createOrder(env, data, mode, transfer = false, customerKey) {
  const {cart, promo, method, consent, reference, customer, phone, address, gift, note} = data;
  if (transfer !== (method === "transfer")) return reject();
  const validText = (s,min,max) => typeof s === "string" && s.trim().length >= min && s.length <= max;
  if (!referenceOK(reference) || mode !== data.mode || !canOrder(cart,products) ||
      typeof promo !== "string" || (promo && !Object.hasOwn(COUPONS,promo)) ||
      !validText(customer,1,90) || !validText(address,8,480) || !validText(phone,10,20) ||
      !/^(?:91|0)?[6-9]\d{9}$/.test(phone.replace(/[\s()+-]/g,"")) ||
      typeof gift !== "boolean" || !validText(note,0,180)) return reject();
  const variants = new Set(cart.map(p => JSON.stringify([p.id,p.colour,p.size])));
  if (variants.size !== cart.length) return reject();
  const {subtotal, productSavings, discount, total} = bagTotals(cart, promo, products);
  const plan = paymentPlan(total, method);
  if (!plan || total !== data.expectedTotal || (method === "cod" && consent !== true)) return reject();
  const items = cart.map(({id, colour, size, qty}) => {
    const item=products.find(p=>p.id===id);
    const {name,price,originalPrice,discountPercent}=item;
    const option=selectionOf(item,colour,size);
    return {id,name,price,originalPrice,discountPercent,colour,size,qty,sku:option.sku,opening:option.units};
  });
  const details = JSON.stringify({items,subtotal,productSavings,discount,promo,customer,phone,address,gift,note:gift ? note : "",customerKey});
  if (transfer) return transferRequest(env,reference,total,details);
  const db = env.DB;
  // Reserve the reference before contacting Razorpay. Concurrent retries use one order.
  const inserted = await db.prepare(`INSERT INTO royal_orders
    (reference,mode,method,consent,total_paise,now_paise,delivery_paise,details)
    SELECT ?,?,?,?,?,?,?,? WHERE ?='test' OR ${stockGuard}
    ON CONFLICT(reference) DO NOTHING`)
    .bind(reference,mode,method,Number(method==="cod"),total*100,plan.now,plan.delivery,details,mode,details).run();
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
  return json({captured:true,reference,mode:row.mode,now:row.now_paise,delivery:row.delivery_paise});
}
async function webhook(env,request,raw) {
  if (!(await signatureOK(env.RAZORPAY_WEBHOOK_SECRET,raw,request.headers.get("X-Razorpay-Signature")))) return reject(403);
  const event = JSON.parse(new TextDecoder().decode(raw));
  if (event.event !== "payment.captured") return json({received:true});
  const payment = event.payload?.payment?.entity;
  if (!payment?.order_id) return reject();
  const row = await env.DB.prepare("SELECT * FROM royal_orders WHERE order_id=?").bind(payment.order_id).first();
  if (row && !(await recordCapture(env.DB,row,payment))) return reject(409);
  return json({received:true});
}

// Only the digest of the boutique's shareable invoice link is stored on the server.
// An order link uses the random reference issued for a verified bank request.
// Neither route returns the customer's name, address, phone, items or gift notes.
async function paymentLink(env, data) {
  const beneficiary = transferSettings(env);
  const key = data.key;
  if (!beneficiary || typeof key !== "string") return reject(404);
  if (/^[0-9a-f]{48}$/.test(key) && env.ROYAL_INVOICE_LINK_HASH) {
    const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256",encode(key)));
    const digest = Array.from(bytes, b => b.toString(16).padStart(2,"0")).join("");
    if (digest === env.ROYAL_INVOICE_LINK_HASH) return json({kind:"invoice",beneficiary});
  }
  if (!referenceOK(key)) return reject(404);
  const row = await env.DB.prepare("SELECT reference,total_paise FROM royal_transfers WHERE reference=? AND NOT EXISTS (SELECT 1 FROM royal_fulfilment f WHERE f.source='transfer' AND f.reference=royal_transfers.reference AND (f.stage IN ('Cancelled','Returned') OR f.confirmed_at IS NOT NULL))")
    .bind(key).first();
  if (!row || !Number.isSafeInteger(row.total_paise) || row.total_paise <= 0) return reject(404);
  return json({kind:"order",reference:row.reference,now:row.total_paise,beneficiary});
}

async function payments(request,env,url) {
  const route = url.pathname.slice(apiPath.length);
  const mode = activeMode(env);
  if (route === "inventory" && request.method === "GET") {
    const id=Number(url.searchParams.get("id")), p=byId.get(id);
    if(!p || !p.verified || !env.DB) return reject(404);
    const items=inventoryFor(p);
    const held=await staffRows(env.DB,"SELECT sku,units FROM royal_reserved_skus WHERE sku LIKE ?",items[0].sku.split("-").slice(0,2).join("-")+"-%");
    const reserved=new Map(held.map(r=>[r.sku,r.units]));
    return json({stock:Object.fromEntries(items.map(v=>[v.sku,Math.max(0,v.units-(reserved.get(v.sku)||0))]))});
  }
  if (route === "config" && request.method === "GET") {
    const bank = transferSettings(env);
    const transfer = Boolean(bank && products.some(item => item.verified === true && item.availability === "InStock"));
    return json({mode, transfer, qr: Boolean(transfer && bank.qr)});
  }
  if (request.method !== "POST" || !["order","transfer","verify","webhook","link"].includes(route)) return reject(404);
  if (route !== "webhook" && (request.headers.get("Origin") !== url.origin ||
      request.headers.get("Content-Type")?.split(";")[0] !== "application/json")) return reject(403);
  if (route === "transfer" && !transferSettings(env)) return reject(503);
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
  if (route === "transfer") return createOrder(env,data,"transfer",true,await customerKey(request));
  return route === "order" ? createOrder(env,data,mode,false,await customerKey(request)) : verifyCheckout(env,data);
}

export default {
  async fetch(request,env) {
    const url = new URL(request.url);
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
    if (!url.pathname.startsWith(apiPath)) return env.ASSETS.fetch(request);
    // Keep customer data and upstream errors out of public responses and logs.
    try { return await payments(request,env,url); }
    catch { return reject(502); }
  }
};
