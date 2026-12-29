// Only accept delivery information via POST. Order status never exposes private details.
async function commerce(request,env,url) {
  const db=env.DB, route=request.method+" "+url.pathname.slice("/api/commerce/".length);
  if(route==="GET availability"){
    const ids=url.searchParams.has("ids")?url.searchParams.get("ids").split(",").map(Number):null;
    if(ids&&(ids.length>80||!ids.every(id=>deskInt(id,99999999,1))))return reject();
    const scope=ids?[...new Set(ids)].map(id=>byId.get(id)).filter(Boolean).concat(await lookupBuyerStyles(db,ids)):products;
    const variants=scope.filter(p=>p.verified).flatMap(inventoryFor).map(v=>v.sku);
    const held=await staffRows(db,"SELECT sku,units FROM royal_allocated WHERE units<>0 AND sku IN (SELECT value FROM json_each(?))",JSON.stringify(variants));
    const bySku=new Map(held.map(v=>[v.sku,v.units]));
    const inventory={};
    for(const p of scope)if(p.verified)for(const v of inventoryFor(p))
      inventory[v.sku]=p.availability==="InStock"?Math.max(0,v.units-(bySku.get(v.sku)||0)):0;
    return json({inventory});
  }
  if(route==="GET event")return json({sale:await activeEvent(db),now:Date.now()});
  // Rolling seven-day views. Return approved IDs only, never visitor data.
  if(route==="GET trending"){
    const rows=await staffRows(db,`SELECT product FROM royal_activity WHERE kind='view'
      AND day BETWEEN ? AND ? GROUP BY product HAVING SUM(n)>=2
      ORDER BY SUM(n) DESC,product LIMIT 4`,indiaDay(Date.now()-6*86400000),indiaDay(Date.now()));
    return json({ids:rows.map(r=>r.product).filter(id=>byId.get(id)?.verified)});
  }
  if(route==="GET bestsellers"){
    const top=await staffRows(db,deskOrders+`SELECT json_extract(item.value,'$.id') id,
      sum(json_extract(item.value,'$.qty')) n FROM ledger,json_each(details,'$.items') item
      WHERE paid IS NOT NULL AND stage IN ('Packing','Shipped','Out for delivery','Delivered')
      GROUP BY 1 ORDER BY n DESC,id LIMIT 4`);
    return json({ids:top.map(row=>row.id).filter(id=>byId.has(id))});
  }
  let d={};
  if(request.method==="POST"){
    if(request.headers.get("Origin")!==url.origin || request.headers.get("Content-Type")?.split(";")[0]!=="application/json")return reject(403);
    if(Number(request.headers.get("content-length"))>4096)return deskBad();
    const raw=await request.text();
    if(raw.length>4096)return deskBad();
    try{d=JSON.parse(raw);}catch{return deskBad();}
    if(!d||Array.isArray(d)||typeof d!=="object")return deskBad();
  }
  if(route==="POST delivery"){
    const quote=await deliveryResult(env,d.pin);
    return quote?json(quote):deskBad();
  }
  if(route==="POST restock"){
    if(d.consent!==true||!deskText(d.email,150,5)||!/^[a-z0-9][\w.+-]*@[a-z0-9.-]+\.[a-z]{2,}$/i.test(d.email)||
      !deskText(d.sku,17)||!/^RR-\d{3,8}-\d{2}-\d{2}$/.test(d.sku))return deskBad();
    const p=byId.get(Number(d.sku.split("-")[1]));
    const option=p?.verified && inventoryFor(p).find(v=>v.sku===d.sku);
    if(!option)return deskBad();
    await writeDesk(db,"DELETE FROM royal_restock WHERE requested<=unixepoch()-7776000");
    const res=await writeDesk(db,`INSERT INTO royal_restock(email,sku)
      SELECT ?,? WHERE COALESCE((SELECT units FROM royal_allocated WHERE sku=?),0)>=?
      ON CONFLICT(email,sku) DO UPDATE SET requested=unixepoch()`,d.email.toLowerCase(),option.sku,option.sku,option.units);
    if(!res.meta.changes)return deskError(409,"Size available. Refresh this page.");
    return json({ok:true});
  }
  if(route==="POST unsubscribe"){
    if(!deskText(d.email,150,5)||!/^\S+@\S+\.\S+$/.test(d.email))return deskBad();
    await writeDesk(db,"DELETE FROM royal_subscriptions WHERE email=?",d.email.toLowerCase());
    return json({ok:true});
  }
  if(route==="POST subscribe"){
    if(d.consent!==true||!deskText(d.email,150,5)||!/^[a-z0-9][\w.+-]*@[a-z0-9.-]+\.[a-z]{2,}$/i.test(d.email))return deskBad();
    await writeDesk(db,"INSERT INTO royal_subscriptions(email) VALUES(?) ON CONFLICT(email) DO NOTHING",d.email.toLowerCase());
    return json({ok:true});
  }
  const key=await customerKey(request);
  if(route==="GET address"||route==="POST address"){
    if(!key)return reject(401);
    // Older customers have a single saved object. Convert it on their first edit.
    const old=await one(db,"SELECT delivery FROM royal_addresses WHERE customer_key=?",key);
    const value=old?JSON.parse(old.delivery):null;
    const entries=value?.entriesList || (value?[{...value,id:"original"}]:[]);
    const revision=value?.revision||"initial";
    if(route==="GET address"){
      const first=entries[0];
      return json({addresses:entries,revision,address:first?{customer:first.customer,phone:first.phone,address:first.address,pin:first.pin}:null});
    }
    if(d.revision!==undefined&&d.revision!==revision)return reject(409);
    const index=entries.findIndex(r=>r.id===d.id);
    if((d.id!==undefined&&index<0)||((d.primary||d.remove)&&entries.length>1&&!d.id))return reject(409);
    if(d.remove===true){
      if(!old)return json({ok:true});
      entries.splice(index<0?0:index,1);
    }else if(d.primary===true){
      if(index<0)return deskBad();
      entries.unshift(...entries.splice(index,1));
    }else{
      const {customer,phone,address,pin}=d;
      if(!deskText(customer,90,1)||!deskText(phone,20,10)||!/^(?:91|0)?[6-9]\d{9}$/.test(phone.replace(/[\s()+-]/g,""))||
        typeof pin!=="string"||!validPin(pin)||!deskText(address,480,8))return deskBad();
      const clean={customer:customer.trim(),phone:phone.trim(),address:address.trim(),pin};
      const found=entries.find(r=>Object.keys(clean).every(k=>r[k]===clean[k]));
      if(found&&index<0)return json({ok:true});
      if(found&&found.id!==d.id)return deskBad();
      if(index<0){
        if(entries.length>=8)return deskError(409,"Remove an address before saving another.");
        entries.push({...clean,id:crypto.randomUUID()});
      }else entries[index]={...clean,id:d.id};
    }
    // Match the previously read row. A stale tab must never overwrite another edit.
    const next=JSON.stringify({revision:crypto.randomUUID(),entriesList:entries});
    const changed=!old
      ?await writeDesk(db,"INSERT OR IGNORE INTO royal_addresses(customer_key,delivery) VALUES(?,?)",key,next)
      :entries.length
      ?await writeDesk(db,"UPDATE royal_addresses SET delivery=?, updated_at=unixepoch() WHERE customer_key=? AND delivery=?",next,key,old.delivery)
      :await writeDesk(db,"DELETE FROM royal_addresses WHERE customer_key=? AND delivery=?",key,old.delivery);
    return changed.meta.changes?json({ok:true}):reject(409);
  }

  if(["POST track","POST invoice","POST credit","POST return"].includes(route)){
    const miss=()=>deskError(404,"Unable to match the order.");
    if(!referenceOK(d.reference)||!deskText(d.phone||"",20))return miss();
    const row=await db.prepare(deskOrders+`SELECT * FROM ledger WHERE source IN ('transfer','online') AND reference=?`).bind(d.reference).first();
    if(!row)return miss();
    const data=JSON.parse(row.details), digits=(d.phone||"").replace(/[\s()+-]/g,"");
    if(!(key && key===data.customerKey) && (!/^(?:91|0)?[6-9]\d{9}$/.test(digits) ||
      digits.slice(-10)!==String(data.phone).replace(/\D/g,"").slice(-10)))return miss();
    if(route==="POST return")return requestReturn(env,row,d.reason);
    const invoice=await one(db,"SELECT * FROM royal_tax_docs WHERE reference=?",row.reference);
    const credit=row.refund==="Completed"&&await one(db,"SELECT * FROM royal_credit_notes WHERE reference=?",row.reference);
    if(route==="POST credit")return credit&&row.paid?downloadDoc(credit,true):reject(404);
    if(route==="POST invoice")return invoice&&row.paid?downloadDoc(invoice,false):reject(404);
    const shipment=await orderShipment(env,row);
    return json({shipment,credit:!!credit,canReturn:await returnWindow(db,row),invoice:!!invoice,stage:row.stage,refund:row.refund,paid:!!row.paid,created:row.created_at,courier:row.courier,tracking:row.tracking,
      total:row.total_paise,discount:data.discount||0,savings:data.productSavings||0,
      items:data.items.map(({name,colour,size,qty,price,originalPrice,discountPercent})=>({name,colour,size,qty,price,originalPrice,discountPercent}))});
  }
  return reject(404);
}

// Keep each merchandising revision. Restoring a prior draft creates a new snapshot.
// Publishing goes through the release tests so schema, page content and server pricing agree.
async function catalogueStudio(db,d){
  if(!deskText(d.title,90,1)||!Array.isArray(d.rows)||!d.rows.length||d.rows.length>250)return deskBad();
  const ids=new Set();
  for(const r of d.rows){
    if(!r||typeof r!=="object"||Array.isArray(r)||!deskText(r.code,64,1)||!/^[A-Za-z0-9_-]+$/.test(r.code)||ids.has(r.code))return deskBad();
    ids.add(r.code);
    for(const [k,v] of Object.entries(r)){
      if(k==="code")continue;
      if(k==="mrp"){if(!deskInt(v,99054999,32999)&&!products.some(p=>("RR-"+p.id)===r.code&&p.originalPrice===v))return deskBad();}
      else if(k==="discount"){if(!deskInt(v,30,5))return deskBad();}
      else if(k==="units"){if(!deskInt(v,9999))return deskBad();}
      else if(!["name","description","size","colour","image","seoTitle","seoDescription","copy","category"].includes(k)||
        !deskText(v,1200,1)||/[<>]/.test(v))return deskBad();
    }
    if(Object.keys(r).length<2)return deskBad();
  }
  await writeDesk(db,"INSERT INTO royal_changes(title,data) VALUES(?,?)",d.title.trim(),JSON.stringify(d.rows));
  return json({ok:true});
}


// The most recently scheduled active event has priority. No event runs without owner approval.
async function activeEvent(db){
  return await db.prepare(`SELECT id,title,theme,scope,rate,begins,ends FROM royal_calendar
    WHERE cancelled=0 AND begins<=? AND ends>? ORDER BY id DESC LIMIT 1`).bind(Date.now(),Date.now()).first()||null;
}
async function saveEvent(db,d){
  if(d.cancel){
    if(!deskInt(d.cancel,100000000,1))return deskBad();
    await writeDesk(db,"UPDATE royal_calendar SET cancelled=1 WHERE id=?",d.cancel);
    return json({ok:true});
  }
  const {title,theme,scope,rate,begins,ends}=d;
  if(!deskText(title,50,3)||/[<>]/.test(title)||!["gold","berry","jade","sapphire","onyx","ivory","royal"].includes(theme)||
    !deskInt(rate,10,5)||!Number.isSafeInteger(begins)||!Number.isSafeInteger(ends)||begins>=ends||
    ends<=Date.now()||begins<0||ends>Date.now()+3*366*86400000||
    !(scope==="All"||products.some(p=>scope===p.category||scope==="RR-"+p.id)))return deskBad();
  await writeDesk(db,"INSERT INTO royal_calendar(title,theme,scope,rate,begins,ends) VALUES(?,?,?,?,?,?)",title,theme,scope,rate,begins,ends);
  return json({ok:true});
}
// Fixed-window throttling where the host provides the client IP. No raw address is stored.
async function limitRequests(request,db,url){
  const ip=request.headers.get("cf-connecting-ip");
  if(!ip||!db||request.method!=="POST")return false;
  const path=url.pathname;
  if(!["/api/report","/api/grievance/track","/api/grievance/submit","/api/commerce/delivery","/api/commerce/restock","/api/commerce/return","/api/commerce/unsubscribe","/api/commerce/invoice","/api/commerce/credit","/api/customer/receipt","/api/commerce/subscribe","/api/commerce/track","/api/payments/hosted","/api/payments/order","/api/reviews/submit"].includes(path))return false;
  const now=Math.floor(Date.now()/60000);
  const bytes=await crypto.subtle.digest("SHA-256",encode([now,path,ip].join("|")));
  const key=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
  const record=await db.prepare(`INSERT INTO royal_limits(bucket,requests,expires) VALUES(?,1,?)
    ON CONFLICT(bucket) DO UPDATE SET requests=requests+1 RETURNING requests`).bind(key,now+1).first();
  if(record.requests===1)await writeDesk(db,"DELETE FROM royal_limits WHERE expires<=?",now);
  return record.requests>(/\/(subscribe|restock|report|submit)$/.test(path)?5:20);
}
