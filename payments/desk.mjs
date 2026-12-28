// Store administration runs only inside the hosted Worker. The platform, not
// a login flag in the browser, supplies the signed-in identity on every request.
const deskError = (status,error) => json({error},status);
const indiaDay = ms => new Date(ms + 19800000).toISOString().slice(0,10);
const deskText = (v,max,min=0) => typeof v==="string" && v.trim().length>=min &&
  v.length<=max && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v);
const deskInt = (v,max=100000000,min=0) => Number.isSafeInteger(v) && v>=min && v<=max;
const workStages = ["New","Packing","Shipped","Out for delivery","Delivered","Return requested","Returned","Cancelled"];
const directChannels = ["WhatsApp","Phone","In-store"];
const staffRows = async (db,sql,...values) => (await db.prepare(sql).bind(...values).all()).results;
const writeDesk = (db,sql,...values) => db.prepare(sql).bind(...values).run();
const deskBad = () => deskError(400,"Check the form and try again.");

// No IPs, personal identifiers, search text or URLs are stored. Never use
// anonymous measurements as evidence of payment or a real order.
async function addActivity(db,data) {
  if (!Array.isArray(data.events) || !data.events.length || data.events.length>24) return deskBad();
  const day=indiaDay(Date.now()), writes=[];
  for (const row of data.events) {
    if (!Array.isArray(row) || row.length!==2) return deskBad();
    const [kind,id]=row;
    if (["visit","page"].includes(kind) ? id!==0 :
      !["impression","click","view","bag"].includes(kind) || !byId.has(id)) return deskBad();
    writes.push(db.prepare(`INSERT INTO royal_activity(day,kind,product) VALUES(?,?,?)
      ON CONFLICT(day,kind,product) DO UPDATE SET n=n+1`).bind(day,kind,id));
  }
  await db.batch(writes);
  return json({ok:true});
}

// Exclude gateway tests and unfinished gateway checkouts. A transfer or
// manually recorded sale is not paid until the owner has matched the credit.
const deskOrders = `WITH raw AS (
  SELECT 'transfer' AS source,reference,created_at,CASE WHEN json_extract(details,'$.checkout')='hosted' THEN 'Razorpay hosted' ELSE 'UPI / bank' END AS channel,total_paise,details,NULL AS captured FROM royal_transfers
  UNION ALL SELECT 'online',reference,created_at,'Razorpay',total_paise,details,captured_at
    FROM royal_orders WHERE mode='live' AND captured_at IS NOT NULL AND payment_id IS NOT NULL AND delivery_paise=0
  UNION ALL SELECT 'direct',reference,created_at,channel,total_paise,details,NULL FROM royal_direct
), ledger AS (
  SELECT r.*,coalesce(r.captured,f.confirmed_at) AS paid,coalesce(f.stage,'New') AS stage,
    coalesce(f.revision,0) AS revision,f.courier,f.tracking,f.note,u.state AS refund
  FROM raw r LEFT JOIN royal_fulfilment f ON r.reference=f.reference AND r.source=f.source
  LEFT JOIN royal_refunds u ON u.source=r.source AND u.reference=r.reference
) `;
async function overview(db,url) {
  const days=Number(url.searchParams.get("days")||30);
  if (![7,30,90].includes(days)) return deskBad();
  const now=Date.now(), dates=Array.from({length:days*2},(_,i)=>indiaDay(now-(2*days-i-1)*86400000));
  const start=Math.floor(Date.parse(dates[0]+"T00:00:00+05:30")/1000);
  const [traffic,goods,sales,queue,stock,open] = await Promise.all([
    staffRows(db,"SELECT day,kind,sum(n) AS n FROM royal_activity WHERE day>=? GROUP BY day,kind",dates[0]),
    staffRows(db,"SELECT product,kind,sum(n) AS n FROM royal_activity WHERE product>0 AND day>=? GROUP BY product,kind",dates[days]),
    staffRows(db,deskOrders+`SELECT date(created_at,'unixepoch','+330 minutes') AS day, count(*) AS orders,
      sum(CASE WHEN paid IS NOT NULL AND stage NOT IN ('Returned','Cancelled') THEN 1 ELSE 0 END) AS confirmed,
      sum(CASE WHEN paid IS NOT NULL AND stage NOT IN ('Returned','Cancelled') THEN total_paise ELSE 0 END) AS revenue
      FROM ledger WHERE created_at>=? GROUP BY day`,start),
    db.prepare(deskOrders+`SELECT count(*) AS orders,
      count(CASE WHEN paid IS NULL AND stage NOT IN ('Cancelled','Returned') THEN 1 END) AS pending,
      count(CASE WHEN paid IS NOT NULL AND stage IN ('New','Packing') THEN 1 END) AS pack,
      count(CASE WHEN stage='Return requested' THEN 1 END) AS returns FROM ledger`).first(),
    staffRows(db,"SELECT * FROM royal_stock_notes WHERE product>?",0),
    db.prepare("SELECT count(*) AS n,(SELECT count(*) FROM royal_incidents WHERE resolved IS NULL) AS incidents,(SELECT count(*) FROM royal_grievances WHERE state!='Resolved') AS tickets FROM royal_cases WHERE state='Open'").first()
  ]);
  const timeline=dates.map(day=>({day,visit:0,page:0,impression:0,view:0,click:0,bag:0,orders:0,revenue:0,confirmed:0}));
  const dayMap=new Map(timeline.map(t=>[t.day,t]));
  for(const r of traffic) if(dayMap.has(r.day)) dayMap.get(r.day)[r.kind]=r.n;
  for(const r of sales) if(dayMap.has(r.day)) Object.assign(dayMap.get(r.day),r);
  return json({days,timeline,goods,stock,queue:{...queue,support:open.n,incidents:open.incidents,tickets:open.tickets}});
}

async function listOrders(db,d) {
  if(!deskText(d.q,90)) return deskBad();
  const q=(d.q||"").trim().slice(0,90);
  const offset=Number(d.offset||0);
  if(!deskInt(offset,10000000)) return deskBad();
  const filter=d.filter;
  const where=({direct:"source='direct'",pending:"paid IS NULL AND stage NOT IN ('Cancelled','Returned')",
    returns:"stage IN ('Return requested','Returned')",pack:"paid IS NOT NULL AND stage IN ('New','Packing','Shipped')",
    paid:"paid IS NOT NULL"})[filter];
  const rows=await staffRows(db,deskOrders+`SELECT reference,source,channel,stage,paid,total_paise,created_at,
    json_extract(details,'$.customer') AS customer FROM ledger
    WHERE ${typeof where==="string"?where:"1"} AND
     (instr(lower(reference),lower(?)) OR instr(lower(details),lower(?)) OR instr(lower(channel),lower(?)))
    ORDER BY created_at DESC,reference DESC LIMIT 51 OFFSET ?`,q,q,q,offset);
  return json({rows:rows.slice(0,50),more:rows.length>50});
}
async function fulfil(db,d,user,save) {
  if(!referenceOK(d.reference)||!["online","direct","transfer"].includes(d.source))return deskBad();
  const row=await db.prepare(deskOrders+"SELECT * FROM ledger WHERE source=? AND reference=?")
    .bind(d.source,d.reference).first();
  if(!row) return deskError(404,"Order unavailable.");
  if(!save){
    const request=await one(db,"SELECT reason FROM royal_return_requests WHERE reference=? AND source=?",row.reference,row.source);
    return json({...row,returnReason:request?.reason,details:JSON.parse(row.details)});
  }
  const {stage,courier,tracking,note,confirm,revision}=d;
  if(!workStages.includes(stage)||!deskText(courier,60)||!deskText(tracking,100)||!deskText(note,500)||
    typeof confirm!=="boolean"||!deskInt(revision)|| (confirm && row.source==="online")) return deskBad();
  if(confirm&&["Returned","Cancelled"].includes(stage))return deskError(409,"Do not confirm a payment on a closed order.");
  if(row.source!=="direct"){
    const parcel=await parcelAt(db,d.reference);
    if(parcel&&["Checking","Booking"].includes(parcel.state))return deskError(409,"Shipment check in progress. Refresh before changing the order.");
    if(parcel?.state==="Booked"&&(parcel.awb!==tracking.trim()||parcel.carrier!==courier.trim()))
      return deskError(409,"This order has a linked airway bill. Review it with the courier first.");
  }
  if(!row.paid && !confirm && !["New","Cancelled"].includes(stage)) return deskError(400,"Verify payment before dispatch.");
  if(["Cancelled","Returned"].includes(row.stage) && stage!==row.stage) return deskError(409,"Stock was released. Create a new order to reserve it again.");
  if(row.revision!==revision) return deskError(409,"Order changed. Refresh and reopen it.");
  // Check the old revision on both the insert and the update path. An order
  // cannot be marked unpaid or automatically refunded by editing delivery.
  const changed=await writeDesk(db,`INSERT INTO royal_fulfilment
    (source,reference,stage,courier,tracking,note,confirmed_at,confirmed_by) VALUES(?,?,?,?,?,?,?,?)
    ON CONFLICT(source,reference) DO UPDATE SET stage=excluded.stage,courier=excluded.courier,
      tracking=excluded.tracking,note=excluded.note,confirmed_at=coalesce(confirmed_at,excluded.confirmed_at),
      confirmed_by=coalesce(confirmed_by,excluded.confirmed_by),revision=revision+1,updated_at=unixepoch()
    WHERE revision=?`,d.source,d.reference,stage,courier.trim(),tracking.trim(),note.trim(),
    confirm?Math.floor(Date.now()/1000):null,confirm?user:null,revision);
  return changed.meta.changes?json({ok:true}):deskError(409,"Order changed. Reopen it.");
}
async function directSale(db,d) {
  const p=byId.get(d.product);
  if(!p||!referenceOK(d.reference)||!directChannels.includes(d.channel)||!deskInt(d.amount,100000000,1)||
    !deskInt(d.qty,99,1)||!p.sizes.includes(d.size)||!p.colours.includes(d.colour)||
    !deskText(d.customer,90,1)||!deskText(d.phone,20)||!deskText(d.address,480)) return deskBad();
  const option=selectionOf(p,d.colour,d.size);
  if(!option||d.qty>option.units||!p.verified||p.availability!=="InStock")return deskBad();
  const details=JSON.stringify({customer:d.customer.trim(),phone:d.phone.trim(),address:d.address.trim(),
    items:[{id:p.id,name:p.name,qty:d.qty,size:d.size,colour:d.colour,sku:option.sku,opening:option.units}]});
  const result=await writeDesk(db,`INSERT INTO royal_direct(reference,channel,total_paise,details)
    SELECT ?,?,?,? WHERE ${stockGuard} ON CONFLICT(reference) DO NOTHING`,d.reference,d.channel,d.amount*100,details,details);
  return result.meta.changes?json({ok:true,reference:d.reference}):deskError(409,"Check availability and the order list before retrying.");
}
async function ownerDesk(db,path,url,d,user,email,env) {
  switch(path) {
    case "POST grievances":case "POST grievance":case "POST evidence":case "POST respond":
      return complaintDesk(env,path,d);
    case "POST issue-invoice":return issueReviewedInvoice(env,d);
    case "GET operations":return operations(env);
    case "POST credit-note":return issueCredit(env,d);
    case "POST parcel-label":return getLabel(env,d);
    case "POST work-queue":return workQueue(env);
    case "POST sync-parcel":{
      if(!referenceOK(d.reference))return deskBad();
      const scan=await parcelScan(env,await liveRow(db,d.reference));
      return scan?json({status:scan.status}):deskError(409,"No current carrier scan. Check the courier dashboard.");
    }
    case "POST retry-parcel":{
      if(!referenceOK(d.reference)||!canBook(shipSettings(env)))return deskBad();
      const p=await parcelAt(db,d.reference);
      if(p?.state!=="Retry"||p.next_try>Date.now()/1000)return deskError(409,"Only due, unsubmitted requests can retry.");
      await autoShip(env,d.reference);
      return json({state:(await parcelAt(db,d.reference)).state});
    }
    case "POST reconcile":return reconcilePayment(env,d);
    case "POST gateway-refund":return gatewayRefund(env,d);
    case "POST retry-dispatch":return flushDispatch(env);
    case "POST campaign-report":return importCampaign(db,d);
    case "POST recount":{
      const p=byId.get(d.id);
      const variant=p?.verified && inventoryFor(p).find(v=>v.sku===d.sku);
      if(!variant || !deskInt(d.count,variant.units)||!deskInt(d.expected)||!deskInt(d.version)||
        d.count===d.expected||!deskText(d.reason,120,3)||d.checked!==true)return deskBad();
      // Compare stock and the last count revision within the write, including new reservations.
      const update=await writeDesk(db,`INSERT INTO royal_counts(sku,delta,before_count,after_count,reason,actor)
        SELECT ?,?,?,?,?,? WHERE ?-COALESCE((SELECT units FROM royal_allocated WHERE sku=?),0)=?
        AND COALESCE((SELECT MAX(id) FROM royal_counts WHERE sku=?),0)=?`,
        d.sku,d.count-d.expected,d.expected,d.count,d.reason.trim(),user,variant.units,d.sku,d.expected,d.sku,d.version);
      return update.meta.changes?json({ok:true}):deskError(409,"Stock changed. Refresh before recounting.");
    }
    case "POST resolve-incident":{
      if(!deskInt(d.id,Number.MAX_SAFE_INTEGER,1)||!deskInt(d.hits,Number.MAX_SAFE_INTEGER,1))return deskBad();
      const update=await writeDesk(db,"UPDATE royal_incidents SET resolved=unixepoch() WHERE id=? AND hits=? AND resolved IS NULL",d.id,d.hits);
      return update.meta.changes?json({ok:true}):deskError(409,"This alert changed. Refresh to review it.");
    }
    case "GET alerts":{
      const incidents=await issueSummary(env);
      const lines=await staffRows(db,"SELECT sku,units FROM royal_allocated WHERE units<>?",0);
      const restock=await db.prepare("SELECT COUNT(*) AS n FROM royal_restock WHERE requested>unixepoch()-7776000").first();
      const pending=await db.prepare(deskOrders+`SELECT COUNT(*) AS n FROM ledger
        WHERE paid IS NULL AND stage='New'`).first();
      const refunds=await db.prepare(deskOrders+`SELECT COUNT(*) AS n FROM ledger
        WHERE paid IS NOT NULL AND stage IN ('Returned','Cancelled') AND coalesce(refund,'')<>'Completed'`).first();
      const history=await staffRows(db,"SELECT sku,before_count,after_count,reason,created_at FROM royal_counts ORDER BY id DESC LIMIT ?",30);
      const recent=await staffRows(db,deskOrders+`SELECT reference,created_at,stage,paid IS NOT NULL AS paid,refund,total_paise FROM ledger ORDER BY created_at DESC LIMIT ?`,8);
      const bank=transferSettings(env);
      return json({incidents,recent,mode:activeMode(env),bank:false,upi:false,hosted:!!bank?.paymentPage,lines,restock:restock.n,pending:pending.n,refunds:refunds.n,history});
    }
    case "POST refund":{
      if(!referenceOK(d.reference)||!["transfer","online","direct"].includes(d.source)||
        !deskText(d.provider,80,5)||!/^[a-zA-Z0-9_-]+$/.test(d.provider)||d.checked!==true||
        !["Initiated","Completed"].includes(d.state))return deskBad();
      const row=await db.prepare(deskOrders+"SELECT * FROM ledger WHERE reference=? AND source=?").bind(d.reference,d.source).first();
      if(!row?.paid||!["Cancelled","Returned"].includes(row.stage))return deskBad();
      const action=await writeDesk(db,`INSERT OR IGNORE INTO royal_refunds(source,reference,state,actor,provider_ref)
        SELECT ?,?,?,?,? WHERE ?='Initiated' OR EXISTS(SELECT 1 FROM royal_refunds WHERE source=? AND reference=?)
        ON CONFLICT(source,reference) DO UPDATE SET state=excluded.state,actor=excluded.actor,updated_at=unixepoch()
          WHERE royal_refunds.state='Initiated' AND excluded.state='Completed' AND royal_refunds.provider_ref=excluded.provider_ref`,
        d.source,d.reference,d.state,user,d.provider,d.state,d.source,d.reference);
      return action.meta.changes?json({ok:true}):deskError(409,"Check the refund reference and previous status.");
    }
    case "GET calendar":return json({rows:await staffRows(db,"SELECT * FROM royal_calendar ORDER BY id DESC LIMIT 200")});
    case "POST calendar":return saveEvent(db,d);
    case "POST clear-alert":
      if(!deskInt(d.id,2147483647,1))return deskBad();
      await writeDesk(db,"DELETE FROM royal_restock WHERE id=?",d.id);
      return json({ok:true});
    case "GET permissions":{
      await writeDesk(db,"DELETE FROM royal_restock WHERE requested<=unixepoch()-7776000");
      const alerts=await staffRows(db,`SELECT a.*,COALESCE(r.units,0) held FROM royal_restock a
        LEFT JOIN royal_allocated r ON r.sku=a.sku ORDER BY a.requested`);
      return json({alerts,rows:await staffRows(db,"SELECT email,consented_at FROM royal_subscriptions ORDER BY consented_at DESC")});
    }
    case "POST unsubscribe":
      if(!deskText(d.email,150,5))return deskBad();
      await writeDesk(db,"DELETE FROM royal_subscriptions WHERE email=?",d.email.toLowerCase());
      return json({ok:true});
    case "GET audit":return json({rows:await staffRows(db,"SELECT * FROM royal_events ORDER BY id DESC LIMIT 250")});
    case "GET studio":return json({rows:await staffRows(db,"SELECT id,created_at,title,json_array_length(data) AS n FROM royal_changes ORDER BY id DESC LIMIT 100")});
    case "POST draft":return catalogueStudio(db,d);
    case "POST revision":{
      if(!deskInt(d.id,100000000,1))return deskBad();
      const row=await db.prepare("SELECT * FROM royal_changes WHERE id=?").bind(d.id).first();
      return row?json({title:row.title,rows:JSON.parse(row.data)}):deskError(404,"Draft not found.");
    }
    case "GET overview":return overview(db,url);
    case "POST orders":return listOrders(db,d);
    case "POST order":{
      const r=await fulfil(db,d,user,false);
      if(r.ok&&d.source==="online"&&env.RR_REFUNDS==="enabled"&&activeMode(env)==="live")return json({...await r.json(),canGatewayRefund:true});
      return r;
    }
    case "POST fulfil":return fulfil(db,d,user,true);
    case "POST direct":return directSale(db,d);
    case "POST stock":
      if(!byId.has(d.product)||![d.quantity,d.cost,d.target].every(n=>n===null||deskInt(n)))return deskBad();
      await writeDesk(db,`INSERT INTO royal_stock_notes(product,quantity,cost,target) VALUES(?,?,?,?)
        ON CONFLICT(product) DO UPDATE SET quantity=excluded.quantity,cost=excluded.cost,
        target=excluded.target,updated_at=unixepoch()`,d.product,d.quantity,d.cost,d.target);
      break;
    case "GET advertising":
      return json({rows:await staffRows(db,"SELECT * FROM royal_ads WHERE id>? ORDER BY id DESC LIMIT 500",0)});
    case "POST advertising":
      if(!deskText(d.name,90,1)||!deskText(d.channel,60,1)||![d.spend,d.clicks,d.sales].every(v=>deskInt(v)))return deskBad();
      await writeDesk(db,"INSERT INTO royal_ads(name,channel,spend,clicks,sales) VALUES(?,?,?,?,?)",
        d.name,d.channel,d.spend,d.clicks,d.sales);
      break;
    case "GET staff":
      return json({rows:await staffRows(db,"SELECT email,name,active FROM royal_staff WHERE active>=? ORDER BY updated_at DESC LIMIT 500",0)});
    case "POST staff": {
      if(!deskText(d.email,150,5)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(d.email)||!deskText(d.name,80,1)||typeof d.active!=="boolean")return deskBad();
      const address=d.email.trim().toLowerCase();
      if(address===email)return deskBad();
      await writeDesk(db,`INSERT INTO royal_staff(email,name,active) VALUES(?,?,?)
        ON CONFLICT(email) DO UPDATE SET name=excluded.name, active=excluded.active, updated_at=unixepoch()`,
        address,d.name.trim(),Number(d.active));
      break;
    }
    case "GET partners":
      return json({rows:await staffRows(db,"SELECT email,name,active FROM royal_partners WHERE active>=? ORDER BY updated_at DESC LIMIT 500",0)});
    case "POST partner": {
      if(!deskText(d.email,150,5)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(d.email)||!deskText(d.name,80,1)||typeof d.active!=="boolean")return deskBad();
      const address=d.email.trim().toLowerCase();
      if(address===email)return deskBad();
      await writeDesk(db,`INSERT INTO royal_partners(email,name,active) VALUES(?,?,?)
        ON CONFLICT(email) DO UPDATE SET name=excluded.name,active=excluded.active,updated_at=unixepoch()`,
        address,d.name.trim(),Number(d.active));
      break;
    }
    case "GET cases":
      return json({rows:await staffRows(db,"SELECT id,created_at,subject,message,reply,sender,state FROM royal_cases WHERE id>? ORDER BY state DESC,id DESC LIMIT 500",0)});
    case "POST reply":
      if(!positiveId(d.id)||!deskText(d.reply,1000,1)||!["Open","Closed"].includes(d.state))return deskBad();
      if(!(await writeDesk(db,"UPDATE royal_cases SET reply=?,state=? WHERE id=?",d.reply.trim(),d.state,d.id)).meta.changes)return deskBad();
      break;
    default:return deskError(404,"Unknown admin action.");
  }
  return json({ok:true});
}
async function storeDesk(request,env,url) {
  const path=request.method+" "+url.pathname.slice("/api/store/".length);
  const db=env.DB;
  let d={};
  const limit=path==="POST draft"?240000:8192;
  if(request.method==="POST") {
    if(request.headers.get("Origin")!==url.origin||request.headers.get("content-type")?.split(";")[0]!=="application/json")return deskError(403,"Same-site requests only.");
    if(Number(request.headers.get("content-length"))>limit)return deskBad();
    const raw=await request.text();
    if(raw.length>limit)return deskBad();
    try{d=JSON.parse(raw);}catch{return deskBad();}
    if(!d||typeof d!=="object"||Array.isArray(d))return deskBad();
  }
  if(path==="POST metrics")return addActivity(db,d);
  const user=request.headers.get("oai-authenticated-user-id")?.trim();
  const email=request.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  if(!user||!email)return deskError(401,"Sign in with ChatGPT to continue.");
  const owner=!reviewOwner(request,env).error;
  const denied=()=>deskError(403,"This account does not have access. Ask the store owner or switch accounts.");
  // Only inventory is shared with staff. Bind the first approved login to
  // its stable account ID and check for revocation on every request.
  if(path==="GET session" || path==="GET stockroom"){
    if(!owner) {
      const approved=await db.prepare("SELECT account_id FROM royal_staff WHERE email=? AND active=1").bind(email).first();
      if(approved) {
        if(!approved.account_id) {
          await writeDesk(db,"UPDATE royal_staff SET account_id=? WHERE email=? AND active=1 AND account_id IS NULL",user,email);
        }
        const bound=await db.prepare("SELECT account_id FROM royal_staff WHERE email=? AND active=1").bind(email).first();
        if(bound?.account_id!==user) return denied();
        if(path==="GET session")return json({role:"staff",email});
      } else if(path==="GET stockroom")return denied();
    }
    if(path==="GET stockroom")return json({reserved:await staffRows(db,"SELECT a.sku,a.units,COALESCE((SELECT MAX(id) FROM royal_counts WHERE sku=a.sku),0) AS version FROM royal_allocated a WHERE a.sku<>?","")});
  }
  if(!owner){
    if(!["GET session","GET my-cases","POST case"].includes(path)) return denied();
    // Bind an approved address to its stable Site account on first sign-in.
    const access=await db.prepare("SELECT account_id FROM royal_partners WHERE email=? AND active=1").bind(email).first();
    if(!access)return denied();
    if(!access.account_id) {
      const linked=await writeDesk(db,"UPDATE royal_partners SET account_id=? WHERE email=? AND active=1 AND account_id IS NULL",user,email);
      if(!linked.meta.changes)return denied();
    }else if(access.account_id!==user)return denied();
  }
  if(path==="GET session")return json({role:owner?"owner":"partner",email});
  if(path==="GET my-cases")return json({rows:await staffRows(db,
    "SELECT id,created_at,subject,message,reply,state FROM royal_cases WHERE owner_id=? ORDER BY id DESC LIMIT 200",user)});
  if(path==="POST case"){
    if(!deskText(d.subject,100,1)||!deskText(d.message,1000,1))return deskBad();
    const created=await writeDesk(db,"INSERT INTO royal_cases(owner_id,sender,subject,message) VALUES(?,?,?,?)",user,email,d.subject.trim(),d.message.trim());
    const reference="CASE-"+created.meta.last_row_id;
    await flagIssue(env,"partner","support",reference);
    return json({ok:true,reference});
  }
  if(!owner)return denied();
  const result=await ownerDesk(db,path,url,d,user,email,env);
  if(result.ok&&d.source!=="direct"&&["POST fulfil","POST refund"].includes(path)){
    try{
      if(path==="POST fulfil"&&d.stage==="Delivered")await writeDesk(db,"INSERT OR IGNORE INTO royal_deliveries(source,reference) VALUES(?,?)",d.source,d.reference);
      if(d.confirm)await serviceEvent(env,d.reference,"Paid");
      if(path==="POST refund"||d.stage!=="New")await serviceEvent(env,d.reference,path==="POST refund"?"Refund "+d.state.toLowerCase():d.stage);
    }catch{await auditService(db,"order.followup",503);}
  }
  if(["POST sync-parcel","POST retry-parcel","POST credit-note","POST parcel-label","POST issue-invoice","POST respond","POST evidence","POST grievance","POST reconcile","POST gateway-refund","POST campaign-report","POST retry-dispatch","POST refund","POST recount","POST clear-alert","POST calendar","POST draft","POST unsubscribe","POST fulfil","POST direct","POST stock","POST advertising","POST resolve-incident","POST staff","POST partner","POST reply","GET permissions","POST revision"].includes(path)){
    // Never make a successful order update look like a failure because an audit write failed.
    try{await writeDesk(db,"INSERT INTO royal_events(action,status) VALUES(?,?)",path,result.status);}catch{console.error("Desk activity log unavailable");}
  }
  return result;
}
