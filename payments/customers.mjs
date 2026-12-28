// Only Sites supplies this request identity. Never link orders by an email,
// an order number, a name or a phone number submitted by a shopper.
async function customerKey(request) {
  const id=request.headers.get("oai-authenticated-user-id")?.trim();
  if (!id) return undefined;
  const digest=await crypto.subtle.digest("SHA-256",encode("royal-customer/" + id));
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
}

async function customerAccount(request,env,url) {
  const key=await customerKey(request);
  if (!key) return json({error:"Please sign in."},401);
  const path=request.method+" "+url.pathname;
  if (path==="GET /api/customer/orders") {
    // Only the display fields are returned. Never forward full order details,
    // payment credentials, private support notes or other shoppers' addresses.
    const orders=await staffRows(env.DB,deskOrders+`SELECT reference,created_at,stage,refund,
      total_paise,paid IS NOT NULL AS paid,courier,tracking,
      json_extract(details,'$.items[0].name') AS firstItem,
      json_array_length(details,'$.items') AS lines,
      EXISTS(SELECT 1 FROM royal_tax_docs i WHERE i.reference=ledger.reference AND ledger.paid IS NOT NULL) AS invoice,
      EXISTS(SELECT 1 FROM royal_credit_notes c WHERE c.reference=ledger.reference AND ledger.refund='Completed') AS credit,
      json_extract(details,'$.invoiceRequested') AS requested FROM ledger
      WHERE source IN ('online','transfer') AND json_extract(details,'$.customerKey')=?
      ORDER BY created_at DESC LIMIT 50`,key);
    return json({orders,receipts:readyChannels(env).includes("email"),email:request.headers.get("oai-authenticated-user-email")||""});
  }
  if(path==="POST /api/customer/receipt"){
    if(request.headers.get("Origin")!==url.origin||request.headers.get("Content-Type")!=="application/json"||
      !readyChannels(env).includes("email")||!request.headers.get("oai-authenticated-user-email")||
      Number(request.headers.get("content-length"))>80||await request.text()!==JSON.stringify({consent:true}))return deskBad();
    await queueReceipt(env,request,"account-"+key,"Account connected");
    return json({ok:true});
  }
  if (path==="POST /api/customer/delete") {
    if (request.headers.get("Origin")!==url.origin ||
        request.headers.get("Content-Type")!=="application/json") return json({error:"Denied"},403);
    if (await request.text()!==JSON.stringify({confirm:"unlink"})) return deskBad();
    // Account data consists solely of these associations. Keep legally required
    // sale and fulfilment records, with no remaining link to the sign-in ID.
    await env.DB.batch([env.DB.prepare("DELETE FROM royal_acknowledgements WHERE reference=?").bind("account-"+key),
      env.DB.prepare("DELETE FROM royal_dispatch WHERE reference=? AND event='Account connected'").bind("account-"+key),
      env.DB.prepare("DELETE FROM royal_addresses WHERE customer_key=?").bind(key), ...["royal_orders","royal_transfers"].map(table=>env.DB.prepare(
      `UPDATE ${table} SET details=json_remove(details,'$.customerKey')
       WHERE json_extract(details,'$.customerKey')=?`).bind(key))]);
    return json({ok:true});
  }
  return json({error:"Unknown request"},404);
}
