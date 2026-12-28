// Complaint references are public identifiers. A separate secret is required for status.
const grievanceTopics=["Product enquiry","General enquiry","Payment help","Shipping enquiry","Product quality","Delivery","Order or cancellation","Payment or refund","Return","Privacy","Other"];
const grievanceRef=v=>typeof v==="string"&&/^RR-G-[A-F0-9]{12}$/.test(v);
const grievanceSecret=v=>typeof v==="string"&&/^[a-f0-9]{32}$/.test(v);
async function grievanceHash(token){
  const digest=await crypto.subtle.digest("SHA-256",encode("royal-grievance/"+token));
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("");
}
const complaintReceipt=row=>({reference:row.reference,submitted:row.submitted,state:row.state,updated:row.updated,
  acknowledgement:row.submitted+48*3600});
// The private bucket only accepts bounded raster evidence. Never expose an object URL,
// original filename, or any user-supplied file as an inline page.
async function evidenceType(file){
  if(!file||typeof file.arrayBuffer!=="function"||!file.size||file.size>2097152)return "";
  const bytes=new Uint8Array(await file.arrayBuffer());
  const starts=values=>values.every((n,i)=>bytes[i]===n);
  const ends=values=>values.every((n,i)=>bytes[bytes.length-values.length+i]===n);
  if(file.type==="image/jpeg"&&bytes.length>32&&starts([255,216,255])&&ends([255,217]))return "jpg";
  if(file.type==="image/png"&&bytes.length>44&&starts([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82])&&
    ends([0,0,0,0,73,69,78,68,174,66,96,130]))return "png";
  return "";
}
async function grievanceRequest(request,env,url){
  const type=request.headers.get("content-type")||"";
  const db=env.DB;
  const invalid=()=>deskError(400,"Check the complaint details and try again.");
  if(request.method!=="POST"||request.headers.get("origin")!==url.origin||
     request.headers.get("X-Royal-Care")!=="1")return deskError(403,"Submit through the Royal Ranch website.");
  const tracking=url.pathname==="/api/grievance/track";
  if(!tracking&&url.pathname!=="/api/grievance/submit")return reject(404);
  const max=tracking?600:2120000;
  if(Number(request.headers.get("content-length"))>max)return deskError(413,"Choose a file up to 2 MB.");
  // Bound requests even if the browser submitted a chunked body.
  const reader=request.body?.getReader();
  if(!reader)return invalid();
  const parts=[];let length=0;
  for(;;){
    const {done,value}=await reader.read();if(done)break;
    length+=value.length;
    if(length>max){await reader.cancel();return deskError(413,"Submission too large.");}
    parts.push(value);
  }
  const payload=new Response(new Blob(parts),{headers:{"Content-Type":type}});
  if(tracking){
    const body=await payload.json().catch(()=>null);
    const miss=()=>deskError(404,"Check the complaint reference and private code.");
    if(!grievanceRef(body?.reference)||!grievanceSecret(body?.code))return miss();
    const row=await one(db,"SELECT reference,submitted,state,updated FROM royal_grievances WHERE reference=? AND tracker=?",
      body.reference,await grievanceHash(body.code));
    if(!row)return miss();
    const history=await staffRows(db,"SELECT state,response,changed FROM royal_grievance_history WHERE reference=? ORDER BY revision DESC LIMIT 50",row.reference);
    return json({...complaintReceipt(row),history});
  }
  if(!/^multipart\/form-data;/i.test(type))return invalid();
  const form=await payload.formData().catch(()=>null);
  if(!form||form.get("consent")!=="yes"||!grievanceSecret(form.get("code"))||form.getAll("evidence").length>1)return invalid();
  const field=k=>typeof form.get(k)==="string"?form.get(k).trim():"";
  const customer=field("customer"),email=field("email"),mobile=field("mobile").replace(/[\s()+-]/g,"");
  const order=field("order"),category=field("category"),description=field("description");
  if(!deskText(customer,90,1)||!deskText(email,150,5)||!/^([^\s@]+)@([^\s@]+)\.[^\s@]+$/.test(email)||
     !/^(91|0)?[6-9]\d{9}$/.test(mobile)||!/^[-a-z0-9_. /#]{0,80}$/i.test(order)||
     !grievanceTopics.includes(category)||!deskText(description,3000,10))return invalid();
  const tracker=await grievanceHash(form.get("code"));
  const prior=()=>one(db,"SELECT reference,submitted,state,updated FROM royal_grievances WHERE tracker=?",tracker);
  const exists=await prior();
  if(exists)return json(complaintReceipt(exists));
  const reference="RR-G-"+crypto.randomUUID().slice(0,13).replace("-","").toUpperCase();
  let evidence=null;
  const file=form.get("evidence");
  if(file&&file.size!==0){
    const ext=await evidenceType(file);
    if(!ext)return deskError(400,"Upload one JPEG or PNG image up to 2 MB.");
    if(!env.BUCKET)return deskError(503,"File storage is unavailable. Remove the attachment to submit now or contact us directly.");
    evidence="care/"+crypto.randomUUID()+"."+ext;
    await env.BUCKET.put(evidence,await file.arrayBuffer(),{httpMetadata:{contentType:"application/octet-stream"}});
  }
  const created=await writeDesk(db,`INSERT INTO royal_grievances(reference,tracker,customer,email,mobile,order_ref,category,description,evidence)
    VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(tracker) DO NOTHING`,reference,tracker,customer,email,mobile.slice(-10),order,category,description,evidence);
  if(created.meta.changes)await flagIssue(env,category.endsWith("enquiry")||category==="Payment help"?"enquiry":"complaint","care",reference);
  if(created.meta.changes&&field("receipt")==="yes"&&email.toLowerCase()===request.headers.get("oai-authenticated-user-email")?.trim().toLowerCase()){
    try{await queueReceipt(env,request,reference,"Support received");}
    catch{await flagIssue(env,"message","care",reference);}
  }
  if(!created.meta.changes&&evidence)await env.BUCKET.delete(evidence);
  return json(complaintReceipt(await prior()),created.meta.changes?201:200);
}
// All operations below are dispatched only after the store's owner check.
async function complaintDesk(env,path,d){
  const db=env.DB;
  if(path==="POST grievances"){
    if(!deskInt(d.offset,1000000))return deskBad();
    const rows=await staffRows(db,`SELECT reference,category,submitted,state,updated FROM royal_grievances
      ORDER BY state='Resolved',submitted DESC,reference LIMIT 51 OFFSET ?`,d.offset);
    return json({rows:rows.slice(0,50),more:rows.length>50});
  }
  if(!grievanceRef(d.reference))return deskBad();
  const r=await one(db,`SELECT reference,customer,email,mobile,order_ref,category,description,evidence,
    submitted,state,response,revision,updated FROM royal_grievances WHERE reference=?`,d.reference);
  if(!r)return reject(404);
  if(path==="POST grievance"){
    const history=await staffRows(db,"SELECT state,response,changed FROM royal_grievance_history WHERE reference=? ORDER BY revision DESC LIMIT 50",d.reference);
    return json({...r,evidence:!!r.evidence,history});
  }
  if(path==="POST evidence"){
    if(!r.evidence||!env.BUCKET)return reject(404);
    const file=await env.BUCKET.get(r.evidence);
    if(!file)return reject(404);
    const ext=r.evidence.endsWith(".png")?"png":"jpg";
    return new Response(file.body,{headers:{"Content-Type":"application/octet-stream","Content-Disposition":'attachment; filename="'+d.reference+'.'+ext+'"'}});
  }
  if(!deskInt(d.revision)||!["Acknowledged","In review","Awaiting customer","Resolved","Reopened"].includes(d.state)||
    !deskText(d.response,1800,2))return deskBad();
  if(d.revision!==r.revision)return deskError(409,"This complaint has changed. Reopen it to review the latest response.");
  const reply=d.response.trim();
  const saved=await db.batch([
    db.prepare(`INSERT OR IGNORE INTO royal_grievance_history(reference,revision,state,response)
      SELECT reference,revision+1,?,? FROM royal_grievances WHERE reference=? AND revision=?`).bind(d.state,reply,d.reference,d.revision),
    db.prepare(`UPDATE royal_grievances SET state=?,response=?,updated=unixepoch(),revision=revision+1
      WHERE reference=? AND revision=?`).bind(d.state,reply,d.reference,d.revision)
  ]);
  return saved[1].meta.changes?json({ok:true}):deskError(409,"Refresh this complaint first.");
}
