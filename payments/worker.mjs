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

// Use only trusted catalogue prices. The client total is a stale-price check.
async function createOrder(env, data, mode) {
  const {cart, promo, method, consent, reference, customer, phone, address, gift, note} = data;
  const validText = (s,min,max) => typeof s === "string" && s.trim().length >= min && s.length <= max;
  if (!referenceOK(reference) || mode !== data.mode || !canOrder(cart,products) ||
      typeof promo !== "string" || (promo && !Object.hasOwn(COUPONS,promo)) ||
      !validText(customer,1,90) || !validText(address,8,480) || !validText(phone,10,20) ||
      !/^(?:91|0)?[6-9]\d{9}$/.test(phone.replace(/[\s()+-]/g,"")) ||
      typeof gift !== "boolean" || !validText(note,0,180)) return reject();
  const variants = new Set(cart.map(p => JSON.stringify([p.id,p.colour,p.size])));
  if (variants.size !== cart.length) return reject();
  const {subtotal, discount, total} = bagTotals(cart, promo, products);
  const plan = paymentPlan(total, method);
  if (!plan || total !== data.expectedTotal || (method === "cod" && consent !== true)) return reject();
  const items = cart.map(({id, colour, size, qty}) => {
    const {name,price} = products.find(p => p.id === id);
    return {id,name,price,colour,size,qty};
  });
  const details = JSON.stringify({items,subtotal,discount,promo,customer,phone,address,gift,note:gift ? note : ""});
  const db = env.DB;
  // Reserve the reference before contacting Razorpay. Concurrent retries use one order.
  const inserted = await db.prepare(`INSERT INTO royal_orders
    (reference,mode,method,consent,total_paise,now_paise,delivery_paise,details)
    VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(reference) DO NOTHING`)
    .bind(reference,mode,method,Number(method==="cod"),total*100,plan.now,plan.delivery,details).run();
  if (!inserted.meta.changes) {
    const row = await db.prepare("SELECT * FROM royal_orders WHERE reference=?").bind(reference).first();
    if (!row || row.mode !== mode || row.method !== method || row.details !== details ||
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

async function payments(request,env,url) {
  const route = url.pathname.slice(apiPath.length);
  const mode = activeMode(env);
  if (route === "config" && request.method === "GET") return json({mode});
  if (request.method !== "POST" || !["order","verify","webhook"].includes(route)) return reject(404);
  if (route !== "webhook" && (request.headers.get("Origin") !== url.origin ||
      request.headers.get("Content-Type")?.split(";")[0] !== "application/json")) return reject(403);
  if (route === "webhook" ? !env.DB || !env.RAZORPAY_WEBHOOK_SECRET : mode === "off") return reject(503);
  if (Number(request.headers.get("content-length")) > 65536) return reject(413);
  const raw = await request.arrayBuffer();
  if (raw.byteLength > 65536) return reject(413);
  if (route === "webhook") return webhook(env,request,raw);
  let data;
  try { data = JSON.parse(new TextDecoder().decode(raw)); } catch { return reject(); }
  if (!data || typeof data !== "object") return reject();
  return route === "order" ? createOrder(env,data,mode) : verifyCheckout(env,data);
}

export default {
  async fetch(request,env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith(apiPath)) return env.ASSETS.fetch(request);
    // Keep customer data and upstream errors out of public responses and logs.
    try { return await payments(request,env,url); }
    catch { return reject(502); }
  }
};
