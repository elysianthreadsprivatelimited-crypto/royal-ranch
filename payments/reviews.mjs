// Included in the hosted Worker by tools/payment-server.cjs.
// The public API only exposes approved reviews. No localStorage flag grants access.
const reviewError = (status, error = "Review request unavailable") => json({error},status);
const positiveId = n => Number.isSafeInteger(n) && n > 0;
const reviewItem = id => products.find(p => p.id === id && p.verified === true);
const cleanReference = value => typeof value === "string" ? value.trim().toLowerCase() : "";
function reviewPhone(value) {
  if (typeof value !== "string" || value.length > 20) return "";
  const digits = value.replace(/[\s()+-]/g,"");
  return digits.match(/^(?:91|0)?([6-9]\d{9})$/)?.[1] || "";
}

// Only dispatch-authenticated owners can look up orders or make decisions.
// The email allowlist is a server setting. Store the stable actor ID for the audit trail.
function reviewOwner(request,env) {
  const user = request.headers.get("oai-authenticated-user-id")?.trim();
  const email = request.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  if (!user || !email) return {error:reviewError(401,"Sign in to manage reviews.")};
  if (email !== env.REVIEW_OWNER_EMAIL?.trim().toLowerCase()) {
    return {error:reviewError(403,"This account cannot manage reviews.")};
  }
  return {user};
}

// A checkout draft is never evidence of a bank credit. For Razorpay only live
// captures qualify for lookup. The owner still checks delivery and any COD balance.
async function reviewOrder(db,ref) {
  if (!referenceOK(ref)) return null;
  const result = await db.prepare(`
    SELECT 'transfer' AS source, details, total_paise, created_at
      FROM royal_transfers WHERE reference=?
    UNION ALL
    SELECT method AS source, details, total_paise, created_at FROM royal_orders
      WHERE reference=? AND mode='live' AND payment_id IS NOT NULL AND captured_at IS NOT NULL
    LIMIT 2`).bind(ref,ref).all();
  if (result.results.length !== 1) return null;
  const row = result.results[0];
  const {phone,items} = JSON.parse(row.details);
  const number = reviewPhone(phone);
  if (!number || !Array.isArray(items)) return null;
  const pieces = new Map();
  for (const item of items) {
    if (!reviewItem(item.id)) continue;
    pieces.set(item.id, (pieces.get(item.id) || 0) + item.qty);
  }
  if (!pieces.size) return null;
  return {number, pieces, source:row.source, amount:row.total_paise, created:row.created_at};
}

async function manageReviewOrder(db,route,data,user) {
  const ref = cleanReference(data.reference);
  const order = await reviewOrder(db,ref);
  if (!order) return reviewError(404,"No eligible store order found. Check the order reference.");
  if (route === "admin/verify") {
    if (!order.pieces.has(data.product) || data.confirmed !== true) return reviewError(400);
    await db.prepare(`INSERT INTO royal_reviews (order_ref,product_id,source,verified_by)
        VALUES (?,?,?,?) ON CONFLICT(order_ref,product_id) DO NOTHING`)
      .bind(ref,data.product,order.source,user).run();
  }
  const slots = await db.prepare("SELECT product_id,state FROM royal_reviews WHERE order_ref=?")
    .bind(ref).all();
  return json({amount:order.amount,source:order.source,created:order.created,lastFour:order.number.slice(-4),
    items:[...order.pieces].map(([id,qty])=>({id,qty,
      state:slots.results.find(r=>r.product_id===id)?.state || "unverified"}))});
}

async function submitReview(db,data) {
  const {product, stars} = data;
  const text = typeof data.comment === "string" ? data.comment.trim() : "";
  if (!reviewItem(product) || !Number.isInteger(stars) || stars < 1 || stars > 5 ||
      text.length < 5 || text.length > 1000 || Array.from(text).length < 5 ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text) || data.consent !== true) {
    return reviewError(400,"Choose 1 to 5 stars, write 5 to 1,000 characters and confirm permission to publish.");
  }
  const ref = cleanReference(data.reference);
  const phone = reviewPhone(data.phone);
  // Keep order details out of responses, including when the phone or item is wrong.
  const unavailable = () => reviewError(422,"Check the order reference, phone and product. Reviews open after the boutique verifies payment and delivery.");
  if (!referenceOK(ref) || !phone) return unavailable();
  if (text.toLowerCase().includes(ref) || text.replace(/\D/g,"").includes(phone) ||
      /\S+@\S+|https?:\/\//i.test(text)) return reviewError(400,"Please remove contact details, links and order references.");
  const order = await reviewOrder(db,ref);
  if (!order || order.number !== phone || !order.pieces.has(product)) return unavailable();
  // Only one of two simultaneous submissions can claim the verified item.
  const saved = await db.prepare(`UPDATE royal_reviews SET state='pending', stars=?, comment=?,
    submitted_at=unixepoch(), revision=revision+1
    WHERE order_ref=? AND product_id=? AND source=? AND state='eligible'`)
    .bind(stars,text,ref,product,order.source).run();
  if (!saved.meta.changes) {
    const slot = await db.prepare("SELECT state FROM royal_reviews WHERE order_ref=? AND product_id=?")
      .bind(ref,product).first();
    return slot && slot.state !== "eligible" ? reviewError(409,"This product already has a submission for that order.") : unavailable();
  }
  return json({state:"pending"},201);
}

async function moderateReview(db,data,user) {
  if (!positiveId(data.id) || !positiveId(data.revision) ||
      !["approved","hidden"].includes(data.state)) return reviewError(400);
  // A stale tab must not overwrite a newer decision. Rating and comment are immutable.
  const result = await db.prepare(`UPDATE royal_reviews SET state=?,moderated_by=?,moderated_at=unixepoch(),
      revision=revision+1 WHERE id=? AND revision=? AND state!='eligible' AND state!=?`)
    .bind(data.state,user,data.id,data.revision,data.state).run();
  return result.meta.changes ? json({state:data.state}) : reviewError(409,"The review changed. Refresh the list.");
}

async function reviewPage(db,product,state,before) {
  const owner = product === null;
  const columns = owner ? "id,product_id,stars,comment,submitted_at,state,revision,substr(order_ref,-8) AS suffix"
    : "id,stars,comment";
  const limit = owner ? 20 : 5;
  const where = ["state=?"], values = [state];
  if (!owner) { where.push("product_id=?"); values.push(product); }
  if (before != null) {
    if (!positiveId(before)) return reviewError(400);
    where.push("id<?"); values.push(before);
  }
  const {results} = await db.prepare(`SELECT ${columns} FROM royal_reviews WHERE ${where.join(" AND ")}
    ORDER BY id DESC LIMIT ?`).bind(...values,limit+1).all();
  const next = results.length > limit ? results[limit-1].id : null;
  const rows = results.slice(0,limit);
  return json({next, reviews:owner ? rows : rows.map(({stars,comment})=>({stars,comment}))});
}

// This read-only layout tool is owner-only. It has no database argument or publish action.
function reviewPreview() {
  const draw = (lo,hi) => lo + Math.floor(Math.random() * (hi-lo+1));
  const ids = products.filter(p=>p.verified).map(p=>p.id);
  for (let n=ids.length-1;n>0;n--) {
    const j = draw(0,n);
    [ids[n],ids[j]] = [ids[j],ids[n]];
  }
  const rated = Math.min(ids.length,draw(60,80));
  const counted = Math.min(rated,draw(50,Math.min(80,Math.max(50,rated))));
  const samples = ids.slice(0,rated).map((id,i)=>({
    id, demoStars:draw(30,50)/10, demoCount:i<counted ? draw(16,28) : null
  }));
  return json({simulated:true, rated, counted, samples});
}

async function reviewsAPI(request,env,url) {
  if (!env.DB) return reviewError(503);
  const route = url.pathname.slice("/api/reviews/".length);
  if (request.method === "GET" && route === "summary") {
    const {results} = await env.DB.prepare(`SELECT product_id,COUNT(*) AS count,ROUND(AVG(stars),1) AS average
      FROM royal_reviews WHERE state='approved' GROUP BY product_id`).all();
    return json({ratings:results.filter(r=>reviewItem(r.product_id))});
  }
  if (request.method === "GET" && route === "list") {
    const product = Number(url.searchParams.get("product"));
    if (!reviewItem(product)) return reviewError(404);
    const before = url.searchParams.get("before");
    return reviewPage(env.DB,product,"approved",before === null ? null : Number(before));
  }
  if (request.method !== "POST" || !["submit","admin/list","admin/order","admin/verify","admin/decide","admin/preview"].includes(route))
    return reviewError(404);
  if (request.headers.get("Origin") !== url.origin ||
      request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return reviewError(403);
  const owner = route === "submit" ? null : reviewOwner(request,env);
  if (owner?.error) return owner.error;
  if (Number(request.headers.get("Content-Length")) > 8192) return reviewError(413);
  const raw = await request.arrayBuffer();
  if (raw.byteLength > 8192) return reviewError(413);
  let data;
  try { data = JSON.parse(new TextDecoder().decode(raw)); } catch { return reviewError(400); }
  if (!data || typeof data !== "object" || Array.isArray(data)) return reviewError(400);
  if (route === "submit") return submitReview(env.DB,data);
  if (route === "admin/preview") return reviewPreview();
  if (route === "admin/list") {
    if (!["pending","approved","hidden"].includes(data.state)) return reviewError(400);
    return reviewPage(env.DB,null,data.state,data.before);
  }
  if (route === "admin/decide") return moderateReview(env.DB,data,owner.user);
  return manageReviewOrder(env.DB,route,data,owner.user);
}
