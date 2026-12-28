// Royal Ranch store desk. Authentication and permissions are checked by the
// Worker for every operation. Never save an order, customer or access key here.
(() => {
  "use strict";
  const $ = q => document.querySelector(q);
  const toTop=$("#desk-top");
  if(toTop)toTop.onclick=e=>{e.preventDefault();window.scrollTo(0,0);};
  const year=$("#rr-year");
  if(year)year.textContent=new Date().getFullYear();
  const gate=$("#gate"), app=$("#desk-app"), view=$("#desk-view"), status=$("#desk-status");
  const dialog=$("#desk-dialog"), range=$("#range"), nav=$("#sections");
  const sections = {
    search:"Search",home:"Home",operations:"Daily operations",dispatch:"Dispatch & billing",alerts:"Notifications",listings:"Listings and Inventory",intake:"Catalogue intake",pricing:"Pricing",
    customers:"Impressions and Customers",orders:"Orders and Returns",growth:"Growth",payments:"Payments",
    reports:"Reports",fbm:"FBM",support:"Support",grievances:"Enquiries & complaints",advertising:"Advertising",mdirect:"mdirect",staff:"Staff & stock",studio:"Catalogue studio",calendar:"Promotions",permissions:"Stock alerts & email",audit:"Activity log",portal:"Partner portal"
  };
  const owner=()=>session?.role==="owner";
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money=n=>"₹"+Number(n).toLocaleString("en-IN",{maximumFractionDigits:2});
  const num=n=>Number(n||0).toLocaleString("en-IN");
  const date=n=>new Date(n*1000).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"short",year:"numeric"});
  const sum=(rows,key)=>rows.reduce((n,r)=>n+(r[key]||0),0);
  const option=(items,value)=>items.map(x=>`<option ${x===value?"selected":""}>${esc(x)}</option>`).join("");
  const button=(label,attr)=>`<button class="text-link" type="button" ${attr}>${esc(label)}</button>`;
  const empty=msg=>`<p class="desk-empty">${esc(msg)}</p>`;
  const table=(heads,rows,placeholder="No records yet.")=>!rows.length?empty(placeholder):
    `<div class="desk-scroll" tabindex="0"><table><thead><tr>${heads.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(cols=>`<tr>${cols.map(cell=>`<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const panel=(title,body,action="")=>`<section class="desk-panel"><header><h2>${esc(title)}</h2>${action}</header>${body}</section>`;
  const field=(label,name,value="",max=90,required=true)=>`<label>${label}<input name="${name}" value="${esc(value)}" maxlength="${max}" ${required?"required":""}></label>`;
  const amount=(label,name,value="",min=0,optional=false)=>`<label>${label}<input type="number" min="${min}" max="100000000" step="1" name="${name}" value="${esc(value)}" ${optional?"":"required"}></label>`;
  const submit=label=>`<button class="btn" type="submit">${label}</button>`;
  const headings=[["visit","Visits"],["page","Page views"],["impression","Impressions"],["view","Product views"],["click","Product clicks"],["bag","Added to bag"],["orders","Orders"],["confirmed","Paid orders"],["revenue","Sales"]];
  const sku=p=>`<a class="desk-piece" href="${productInfo(p).path}" target="_blank" rel="noopener"><img src="${esc(p.image)}" loading="lazy" alt="${esc(p.name)}"><span>${esc(p.name)}<small>RR-${p.id} · ${esc(p.category)}</small></span></a>`;
  let session,section,summary,rows,previous,stats,stock,revision=0,orderList=[],cases=[],partners=[],filter="",offset=0,query="",orderTask=0;
  const failure=(message,code)=>Object.assign(new Error(message),{status:code});
  async function api(path,body) {
    const res=await fetch("/api/store/"+path,{method:body?"POST":"GET",cache:"no-store",credentials:"same-origin",
      headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(18000)});
    const result=await res.json().catch(()=>({}));
    if(!res.ok||!res.headers.get("content-type")?.includes("application/json")) {
      if([401,403].includes(res.status)) lock(res.status);
      throw failure(result.error||"Unable to load store records. Please retry.",res.status);
    }
    return result;
  }
  function gateText(){
    const partner=location.hash==="#portal", staff=location.hash==="#staff";
    $("#gate h1").textContent=partner?"Partner portal":staff?"Staff login":"Store admin";
    $("#desk-login").href="/signin-with-chatgpt?return_to="+encodeURIComponent(Object.hasOwn(sections,location.hash.slice(1))?"/admin"+location.hash:"/admin");
    gate.querySelectorAll("nav a").forEach(a=>a.setAttribute("aria-current",String(a.hash===(partner?"#portal":staff?"#staff":"#home"))));
  }
  function lock(code){
    session=summary=stats=stock=rows=previous=null;
    revision++;orderTask++;
    orderList=[];cases=[];partners=[];query="";offset=0;
    dialog.close();dialog.replaceChildren();view.replaceChildren();nav.replaceChildren();
    app.hidden=true;gate.hidden=false;gateText();
    $("#gate-note").textContent=code===403?"This account does not have access. Switch accounts or ask the owner to grant access.":
      code===401?"Use your authorised ChatGPT account.":code===0?"Open the hosted store to sign in.":"Unable to check access. Refresh to retry.";
    $("#desk-login").hidden=code!==401;
    $("#desk-switch").hidden=code!==403;
  }
  function error(err){if(session) (dialog.open?$("#dialog-error"):status).textContent=err.message||"Please try again.";}
  async function start(){
    if(location.protocol==="file:")return lock(0);
    try{
      session=await api("session");
      if(!["owner","partner","staff"].includes(session.role))return lock(403);
      const keys=owner()?Object.keys(sections):session.role==="staff"?["staff"]:["portal"];
      nav.innerHTML=keys.map(key=>`<a href="#${key}">${sections[key]}</a>`).join("")+
        (owner()?'<a href="review-admin.html">Verified reviews</a>':"")+'<a href="index.html">View store</a>';
      gate.hidden=true;app.hidden=false;
      await show();
    }catch(e){if(!session)lock(e.status||503);else error(e);}
  }
  function toggle(open){
    $("#toggle-desk").setAttribute("aria-expanded",String(open));
    nav.classList.toggle("expanded",open);
  }
  $("#toggle-desk").onclick=()=>toggle(!nav.classList.contains("expanded"));
  window.addEventListener("pagehide",()=>lock(401));
  window.addEventListener("pageshow",e=>{if(e.persisted)start();});
  window.addEventListener("hashchange",()=>session?show():gateText());
  $("#reload").onclick=()=>show(true);range.onchange=()=>show(true);
  function metrics(keys){
    return `<div class="desk-metrics">${keys.map(key=>{
      const label=headings.find(([k])=>k===key)[1],a=sum(rows,key),b=sum(previous,key);
      const diff=b?((a-b)*100/b).toFixed(1):null;
      return `<div><small>${label}</small><strong>${key==="revenue"?money(a/100):num(a)}</strong>
        <small>${diff===null?"No prior total":(a>b?"+":"")+diff+"% vs prior period"}</small></div>`;
    }).join("")}</div>`;
  }
  function chart(key){
    const top=Math.max(1,...rows.map(r=>r[key]));
    const label=key==="revenue"?"Confirmed sales":key==="view"?"Product views":"Store visits";
    const format=n=>key==="revenue"?money(n/100):num(n);
    return panel(label,`<div class="chart-caption"><span>${rows[0].day}</span><span>Peak ${format(Math.max(...rows.map(r=>r[key])))}</span><span>${rows.at(-1).day}</span></div>
      <div class="desk-chart" role="img" aria-label="${label}, daily totals. Open reports for the daily data.">
      ${rows.map(r=>`<i style="height:${100*r[key]/top}%" title="${r.day} · ${format(r[key])}"></i>`).join("")}
      ${!sum(rows,key)?'<p>No activity recorded in this period</p>':""}</div>`,
      '<a class="text-link" href="#reports">Daily report</a>');
  }
  const notes='<p class="desk-tip">India time. Visits count browser sessions, not individual people. Product impressions count a card once per page when at least half the photo appears. Browser privacy settings can reduce totals.</p>';
  const salesNote='<p class="desk-tip">Sales use the order date and include confirmed payments only. Cancelled and returned orders are excluded. A request for payment is not a sale.</p>';
  function performance(limit=products.length){
    const list=products.filter(p=>stats.has(p.id)).sort((a,b)=>(stats.get(b.id).view||0)-(stats.get(a.id).view||0));
    return table(["Product","Impressions","Clicks","Views","Added to bag"],list.slice(0,limit).map(p=>{
      const t=stats.get(p.id);return [sku(p),num(t.impression),num(t.click),num(t.view),num(t.bag)];
    }),"Product activity will appear here as shoppers browse.");
  }
  function incidentView(a){
    const issues=a.incidents;
    if(!issues)return "";
    const displayTime=value=>new Date(value*1000).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"});
    const reserved=new Map(a.lines.map(v=>[v.sku,v.units]));
    const active=products.filter(p=>p.verified&&p.availability==="InStock"&&inventoryFor(p).some(v=>v.units>(reserved.get(v.sku)||0))).length;
    const stats=[["Styles",products.length],["Available",active],["Unavailable",products.length-active],["Open incidents",issues.total],["Critical",issues.critical],["Open care tickets",issues.tickets],["GST invoices",issues.invoices],["Gateway failures recorded",issues.failures]];
    const metrics='<div class="desk-metrics ops-metrics">'+stats.map(([k,n])=>`<div><small>${esc(k)}</small><strong>${num(n)}</strong></div>`).join("")+'</div>';
    const detail=issues.items.map(i=>[
      `<strong>RR-I-${i.id}</strong><small>${esc(displayTime(i.updated))} IST</small>`,
      `<strong class="rr-report-${i.priority==="Review"?"review":"critical"}">${i.priority==="Review"?"🟡":"🔴"} ${esc(i.priority)}</strong><small>${esc(i.source)} · ${num(i.hits)} reports</small>`,
      `${esc(i.description)}<small>${esc(i.area)} · ${esc(i.name||i.reference||"No reference")}</small>`,
      esc(i.next),button("Resolve alert",`data-resolve-incident="${i.id}" data-hits="${i.hits}"`)
    ]);
    return panel("Incident inbox",metrics+`<p>🟢 Dashboard connected. Refreshes every 30 seconds while open. Browser reports are unconfirmed. Critical alerts escalate after 15 minutes. Resolving an alert does not close an order or ticket.</p>
      <p>Check <a href="#dispatch">dispatch and billing</a> for current service availability. Verify hosted payments before dispatch.</p>
      <p><a href="#grievances">Customer enquiries and complaints</a> · <a href="#operations">Service checks</a></p>`+
      table(["Last report","Priority","Issue","Action","Review"],detail,"No open incidents.")+
      (issues.total>60?"<p>Showing the first 60 open alerts, critical first. Resolve reviewed alerts to see the rest.</p>":""));
  }

  function dashboard(){
    const {queue}=summary;
    const queueLink=(hash,label,total)=>`<a href="#${hash}"><span>${label}</span><strong>${num(total)}</strong></a>`;
    return metrics(["visit","view","confirmed","revenue"])+
      `<div class="desk-split">${chart("revenue")}${panel("Needs attention",`<div class="work-queue">
      ${queueLink("payments","Awaiting payment",queue.pending)}${queueLink("fbm","To pack or ship",queue.pack)}
      ${queueLink("orders","Return requests",queue.returns)}${queueLink("support","Support cases",queue.support)}${queueLink("alerts","Open incidents",queue.incidents)}${queueLink("grievances","Customer tickets",queue.tickets)}</div>`)}</div>`+
      panel("Most viewed products",performance(5),'<a href="#customers" class="text-link">All activity</a>')+salesNote;
  }
  function listings(q="",pricing=false){
    const list=products.filter(p=>[p.name,"RR-"+p.id,p.styleCode,p.collection,p.category,p.tags,p.colours.join(" ")].join(" ").toLowerCase().includes(q.toLowerCase().trim()));
    return table(pricing?["Product","List","Selling","Discount","Unit cost","Target",""]:["Product","Status","Sizes","Recorded units",""],
      list.map(p=>{
        const t=stock.get(p.id)||{};
        const edit=button("Edit notes",`data-stock="${p.id}"`);
        return pricing?[sku(p),money(p.originalPrice||p.price),money(p.price),p.discountPercent+"%",t.cost==null?"—":money(t.cost),t.target==null?"—":money(t.target),edit]:
          [sku(p),p.availability==="InStock"?"In stock":"Unavailable",esc(p.sizes.join(", ")),t.quantity??"Uncounted",edit];
      }),"No products match this search.");
  }
  const productBox=()=>panel("Catalogue",`<label>Filter products<input id="product-filter" type="search" placeholder="Name, colour, category or reference"></label>
    <p class="desk-tip">Recorded units, unit costs and target prices are internal notes. They do not change the online price or availability. Counts are updated manually.</p>
    <div id="product-list">${listings("",section==="pricing")}</div>`);
  function orderBox(){
    const filters=section==="mdirect"?[["direct","Direct sales"]]:section==="fbm"?[["pack","To fulfil"],["returns","Returns"],["","All orders"]]:
      section==="payments"?[["pending","Awaiting payment"],["paid","Confirmed payments"],["","All orders"]]:
      [["","All orders"],["returns","Returns"],["pack","To fulfil"],["pending","Awaiting payment"],["paid","Confirmed payments"],["direct","Direct orders"]];
    if(!filters.some(([key])=>key===filter))filter=filters[0][0];
    return panel(section==="fbm"?"Fulfilled by merchant":"Order records",`<form id="order-find" class="desk-find">
      <label>Search orders<input name="q" type="search" value="${esc(query)}" maxlength="90" placeholder="Customer, phone, item or reference"></label>
      <label>Filter<select name="filter">${filters.map(([key,label])=>`<option value="${key}" ${filter===key?"selected":""}>${label}</option>`).join("")}</select></label>
      ${submit("Search")}</form><div id="order-results" aria-live="polite"></div>`)+salesNote;
  }
  async function orders(){
    const seq=++orderTask;
    const target=$("#order-results");
    if(!target)return;
    target.textContent="Loading orders…";
    const data=await api("orders",{q:query,filter,offset});
    if(seq!==orderTask||!target.isConnected)return;
    orderList=data.rows;
    target.innerHTML=table(["Date","Customer","Channel","Value","Payment","Fulfilment","Order"],
      data.rows.map((o,i)=>[date(o.created_at),esc(o.customer),esc(o.channel),money(o.total_paise/100),
        o.paid?"Confirmed":"Unconfirmed",esc(o.stage),button("Open "+o.reference.slice(0,8),`data-order="${i}"`)]),
        "No matching orders.")+`<div class="row">${offset?button("Previous",'data-step="-50"'):""}${data.more?button("Next",'data-step="50"'):""}</div>`;
  }
  function openDialog(name,html){
    dialog.innerHTML=`<div class="row"><h2>${esc(name)}</h2>${button("Close","data-close")}</div><p id="dialog-error" role="alert"></p>${html}`;
    dialog.showModal();
  }
  async function orderDetails(o){
    const before=revision;
    const r=await api("order",{source:o.source,reference:o.reference});
    if(before!==revision)return;
    const d=r.details;
    openDialog("Order details",`<p class="desk-ref">${esc(o.reference)}</p><p>ROYAL RANCH · Elysian Threads Private Limited · GSTIN 20AAICE2786L1ZG · CIN U74101JH2024PTC022913</p>
      <p>${esc(r.channel)} · ${money(r.total_paise/100)} · ${r.paid?"Confirmed "+date(r.paid):"Payment unconfirmed"}</p>
      <p><strong>${esc(d.customer)}</strong> ${esc(d.phone)}</p>${d.email?`<p>${esc(d.email)} · ${d.notify?"Order updates requested":"No email updates requested"}</p>`:""}<p>${esc(d.address)}</p>${d.billing?`<p>Billing · ${esc(d.billing)}</p>`:""}
      ${d.invoiceRequested?`<p><strong>GST invoice requested</strong>${d.buyerGstin?` · ${esc(d.business)} · GSTIN ${esc(d.buyerGstin)} · Accountant review required`:""}</p>`:""}
      ${r.returnReason?`<p>Return reason · ${esc(r.returnReason)}</p>`:""}${d.gift?`<p>Gift wrap · ${esc(d.note)}</p>`:""}
      ${table(["Product","Size / colour","Qty"],d.items.map(p=>[esc(p.name||"RR-"+p.id),esc(p.size+" · "+p.colour),num(p.qty)]))}
      ${d.discount?`<p>Promotion ${esc(d.promo)} · ${money(d.discount)} off</p>`:""}
      <form id="fulfil" class="desk-form">
        ${r.paid?"":'<label class="check"><input type="checkbox" name="confirm"> I have independently verified receipt of the full payment.</label>'}
        <label>Fulfilment stage<select name="stage">${option(["New","Packing","Shipped","Out for delivery","Delivered","Return requested","Returned","Cancelled"],r.stage)}</select></label>
        ${field("Courier","courier",r.courier,60,false)}${field("Tracking number","tracking",r.tracking,100,false)}
        <label>Shipping or return notes<textarea name="note" maxlength="500">${esc(r.note)}</textarea></label>
        <small>This records the status only. It does not move money, send messages or book a courier.</small>
        ${submit("Save order status")}</form>
      ${r.paid && ["Cancelled","Returned"].includes(r.stage)?`<h3>Full refund · ${esc(r.refund||"No record")}</h3><p>Credit note review · Elysian Threads Private Limited · GSTIN 20AAICE2786L1ZG · CIN U74101JH2024PTC022913. Confirm the original tax invoice and applicable tax reversal before issuing any statutory document.</p>
      ${!r.refund&&r.canGatewayRefund?'<button type="button" id="gateway-refund" class="btn">Issue full Razorpay refund</button>':""}
      ${r.refund!=="Completed"?`<form id="refund" class="desk-form"><label>Refund reference from the provider<input name="provider" required pattern="[A-Za-z0-9_\\-]{5,80}"></label>
      <label class="check"><input type="checkbox" name="checked" required>I have verified the ${r.refund?"completed":"initiated"} full refund with the provider. This record updates tracking only.</label>
      ${submit(r.refund?"Record completion":"Record initiation")}</form>`:""}`:""}`);
    const refund=dialog.querySelector?.("#gateway-refund");
    if(refund)refund.onclick=async()=>{
      if(!window.confirm("Send a full refund of "+money(r.total_paise/100)+" through Razorpay?"))return;
      refund.disabled=true;
      try{await api("gateway-refund",{reference:o.reference,checked:true});await show(true,"Review the refund status in Orders.");}
      catch(e){error(e);}
    };
    if(dialog.querySelector?.("#refund"))$("#refund").onsubmit=e=>saveForm(e,"refund",d=>({...d,checked:d.checked==="on",state:r.refund?"Completed":"Initiated",source:o.source,reference:o.reference}));
    $("#fulfil").onsubmit=e=>saveForm(e,"fulfil",d=>({...d,confirm:d.confirm==="on",reference:o.reference,source:o.source,revision:r.revision}));
  }
  function directBox(){
    return panel("Record a direct sale",`<form id="direct" class="desk-form">
      <label>Channel<select name="channel">${option(["WhatsApp","Phone","In-store"])}</select></label>
      <label>Product<select name="product">${products.map(p=>`<option value="${p.id}">RR-${p.id} · ${esc(p.name)}</option>`).join("")}</select></label>
      <label>Size<select name="size"></select></label><label>Colour<select name="colour"></select></label>
      ${amount("Quantity","qty",1,1)}${amount("Agreed total (₹)","amount","",1)}
      ${field("Customer or walk-in label","customer")}${field("Phone (optional)","phone","",20,false)}
      ${field("Address (optional)","address","",480,false)}
      <small>Record one product and size per entry. Edit the total for an agreed discount. Open the saved record to confirm payment. This does not charge anyone.</small>
      ${submit("Record direct order")}</form>`);
  }
  function attachDirect(){
    const f=$("#direct"), e=f.elements;
    const refresh=()=>{e.amount.value=byId.get(+e.product.value).price*Number(e.qty.value);};
    e.product.onchange=()=>{
      const p=byId.get(+e.product.value);
      e.size.innerHTML=option(p.sizes);e.colour.innerHTML=option(p.colours);refresh();
    };
    e.product.onchange();e.qty.oninput=refresh;
    const reference=crypto.randomUUID();
    f.onsubmit=ev=>saveForm(ev,"direct",d=>({...d,reference,amount:+d.amount,qty:+d.qty,product:+d.product}));
  }
  function reportBox(){
    return panel("Daily store performance",table(["Date",...headings.map(h=>h[1])],rows.slice().reverse().map(r=>[r.day,...headings.map(([k])=>k==="revenue"?money(r[k]/100):num(r[k]))])),
      button("Download CSV","data-export=days"))+panel("Product activity",performance(),button("Download CSV","data-export=items"))+notes+salesNote;
  }
  function download(type){
    const values=type==="items"?[["ID","Name","Price INR","Impressions","Clicks","Views","Bag additions"],...products.map(p=>{
      const s=stats.get(p.id)||{};
      return [p.id,p.name,p.price,s.impression||0,s.click||0,s.view||0,s.bag||0];
    })]:[["Date (IST)",...headings.map(h=>h[1])],...rows.map(r=>[r.day,...headings.map(([k])=>k==="revenue"?r[k]/100:r[k])])];
    exportRows(values,type+"-"+rows[0].day);
  }
  function exportRows(values,filename){
    const csv=values.map(line=>line.map(cell=>'"'+String(cell).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(",")).join("\r\n");
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}));
    a.download="Royal-Ranch-"+filename+".csv";
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }
  function adBox(list){
    return panel("Record an advertising result",`<form id="advertising" class="desk-form">
      ${field("Campaign","name")}${field("Channel","channel","",60)}
      ${amount("Spend (₹)","spend")}${amount("Clicks","clicks")}${amount("Attributed revenue (₹)","sales")}${submit("Save result")}</form>
      <small>Enter each reporting period once. This log is manual and never launches or funds an ad.</small>`)+
      panel("Campaign log",table(["Recorded","Campaign","Channel","Spend","Clicks","Revenue","Return on spend"],list.map(a=>
        [date(a.created_at),esc(a.name),esc(a.channel),money(a.spend),num(a.clicks),money(a.sales),a.spend?(a.sales/a.spend).toFixed(2)+"×":"—"])));
  }
  function caseBox(list){
    return panel(owner()?"Log a support case":"Contact Royal Ranch",`<form class="desk-form" id="case">
      ${field("Subject","subject","",100)}
      <label>Message<textarea name="message" rows="3" maxlength="1000" required></textarea></label>
      <small>Keep bank information, passwords and payment codes out of support messages.</small>
      ${submit(owner()?"Log case":"Send request")}</form>`)+
      panel(owner()?"Support inbox":"Your requests",list.map((c,i)=>`<article class="desk-case">
        <small>#${c.id} · ${date(c.created_at)} · ${esc(c.state)} ${owner()?"· "+esc(c.sender):""}</small>
        <h3>${esc(c.subject)}</h3><p>${esc(c.message)}</p>
        ${c.reply?`<p class="answer"><strong>Royal Ranch</strong> · ${esc(c.reply)}</p>`:""}
        ${owner()?button("Update case",`data-reply="${i}"`):""}</article>`).join("")||empty("No requests yet."));
  }
  function renderStockroom(reserved,people){
    const held=new Map(reserved.map(r=>[r.sku,r.units]));
    const versions=new Map(reserved.map(r=>[r.sku,r.version]));
    const catalogue=products.flatMap(p=>inventoryFor(p).map(v=>({
      ...v,p,available:Math.max(0,v.units-(held.get(v.sku)||0))
    })));
    const access=owner()?panel("Staff access",`
      <p class="desk-tip">Staff can search and download stock only. Give each team member the
        <a class="text-link" href="admin.html#staff">staff login link</a> after approving their ChatGPT email.</p>
      <form id="add-staff" class="desk-form">${field("Staff name","name","",80)}
        <label>Sign-in email<input name="email" type="email" maxlength="150" required></label>${submit("Grant staff access")}</form>
      ${table(["Staff","Email","Access","Action"],people.map((r,i)=>[
        esc(r.name),esc(r.email),r.active?"Active":"Revoked",button(r.active?"Revoke":"Restore",'data-staff="'+i+'"')
      ]),"No staff accounts approved.")}`):"";
    view.innerHTML=panel("Stock by size and colour",`
      <p class="desk-tip">${num(catalogue.length)} combinations across ${products.length} styles. Available counts exclude reservations. Refresh to see new orders.</p>
      <label>Find a stock item<input type="search" id="stock-search" placeholder="Style, stock code, colour or size"></label>
      <p id="matches" role="status" class="desk-tip"></p><div id="stock-rows"></div>
      <div class="row">${button("Previous",'id="stock-prev"')}${button("Next",'id="stock-next"')}</div>`,
      button("Download catalogue",'id="stock-csv"'))+access;
    let filtered=catalogue, start=0;
    function draw(){
      $("#matches").textContent=filtered.length?(start+1)+"–"+Math.min(filtered.length,start+30)+" of "+num(filtered.length):"No matching items";
      $("#stock-rows").innerHTML=table(["Code","Product","Colour","Size","Price","Discount","Available"],filtered.slice(start,start+30).map(v=>[
        esc(v.sku),sku(v.p),esc(v.colour),esc(v.size),money(v.p.price),v.p.discountPercent+"%",owner()?num(v.available)+" "+button("Recount",`data-count="${v.sku}"`):num(v.available)
      ]));
      if(owner())for(const b of view.querySelectorAll("[data-count]"))b.onclick=()=>{
        const item=catalogue.find(v=>v.sku===b.dataset.count);
        openDialog("Update available stock",`<form class="desk-form" id="recount">
          <p>${esc(item.p.name)} · ${esc(item.colour)} · ${esc(item.size)} · ${item.sku}</p>
          <p>Currently ${item.available} available. Exclude every reserved, sold or damaged unit. This update changes live availability immediately.</p>
          <label>Verified free units (0 to ${item.units})<input name="count" required type="number" min="0" max="${item.units}" step="1"></label>
          <label>Reason<input required minlength="3" maxlength="120" name="reason"></label>
          <label class="check"><input type="checkbox" name="checked" required>I verified this count against current orders.</label>
          ${submit("Update live inventory")}</form>`);
        $("#recount").onsubmit=e=>saveForm(e,"recount",d=>({...d,checked:d.checked==="on",id:item.p.id,sku:item.sku,count:+d.count,expected:item.available,version:versions.get(item.sku)||0}));
      };
      $("#stock-prev").disabled=start===0;
      $("#stock-next").disabled=start+30>=filtered.length;
    }
    $("#stock-search").oninput=e=>{
      const words=e.target.value.trim().toLowerCase().split(/\s+/);
      filtered=catalogue.filter(v=>{
        const label=[v.sku,v.p.name,v.p.category,v.colour,v.size].join(" ").toLowerCase();
        return words.every(w=>label.includes(w));
      });
      start=0;draw();
    };
    $("#stock-prev").onclick=()=>{start=Math.max(0,start-30);draw();};
    $("#stock-next").onclick=()=>{if(start+30<filtered.length)start+=30;draw();};
    $("#stock-csv").onclick=()=>exportRows([["SKU","Style","Description","Colour","Size","Opening stock","Available","Original INR","Discount %","Price INR","URL"],
      ...filtered.map(v=>[v.sku,v.p.name,v.p.description,v.colour,v.size,v.units,v.available,v.p.originalPrice,v.p.discountPercent,v.p.price,productInfo(v.p).url+"?sku="+v.sku])],"Catalogue");
    draw();
    if(!owner())return;
    // A private design preview only. Never mix sample stars into the shop or its structured data.
    view.insertAdjacentHTML("beforeend",`<details class="desk-panel">
      <summary>Simulated star ratings · Owner preview only</summary>
      <p>These examples are not customer reviews. They are never published or exported.</p>
      ${table(["Style","Sample stars"],products.map(p=>[esc(p.name),((30+(p.id*13)%21)/10).toFixed(1)+" / 5 ★"]))}
    </details>`);
    $("#add-staff").onsubmit=e=>saveForm(e,"staff",data=>({...data,active:true}));
    view.querySelectorAll("[data-staff]").forEach(btn=>btn.onclick=()=>{
      const member=people[+btn.dataset.staff];
      openDialog("Staff access",`<form id="staff-change"><p>${member.active?"Revoke":"Restore"} access for ${esc(member.email)}?</p>${submit("Confirm change")}</form>`);
      $("#staff-change").onsubmit=e=>saveForm(e,"staff",()=>({...member,active:!member.active}));
    });
  }
  function partnerBox(list){
    return panel("Partner access",`<p class="desk-tip">Add a partner’s ChatGPT sign-in email, then share the <a class="text-link" href="admin.html#portal">partner login link</a>. No invitation is sent. Partners see only their own requests and replies. Manage replies in Support.</p>
      <form id="partner" class="desk-form">${field("Partner name","name","",80)}
        <label>Sign-in email<input name="email" type="email" maxlength="150" required></label>${submit("Grant partner access")}</form>`)+
      panel("Partner directory",table(["Name","Email","Access","Action"],list.map((p,i)=>
        [esc(p.name),esc(p.email),p.active?"Active":"Revoked",button(p.active?"Revoke access":"Restore access",`data-access="${i}"`)])));
  }
  function render(){
    switch(section){
      case "home": return dashboard();
      case "search":return panel("Search the store",`<label>Search products and orders<input id="product-filter" type="search" placeholder="Product, customer, phone or order reference"></label>
        <div id="product-list"></div>`)+orderBox();
      case "listings":case "pricing":return productBox();
      case "growth":return metrics(["visit","click","confirmed","revenue"])+chart("revenue")+chart("visit")+salesNote+notes;
      case "customers":return metrics(["visit","page","impression","click","view","bag"])+chart("visit")+notes+panel("Product activity",performance())+
        panel("Customer records",'<p>Use the order search to look up customers who supplied details at checkout. Anonymous browsing counts are kept separate.</p><a href="#orders" class="text-link">Find a customer</a>');
      case "orders":case "fbm":case "payments":return orderBox();
      case "reports":return reportBox();
      case "mdirect":return directBox()+orderBox();
    }
  }
  async function saveForm(event,route,convert=d=>d){
    event.preventDefault();
    const form=event.currentTarget,submitter=event.submitter||form.querySelector("button[type=submit]");
    if(submitter.disabled)return;
    const payload=convert(Object.fromEntries(new FormData(form)));
    submitter.disabled=true;
    const seq=revision;
    try{
      const saved=await api(route,payload);
      if(seq!==revision)return;
      dialog.close();offset=0;query="";filter="";
      await show(false,route==="case"&&saved.reference?"Support ticket "+saved.reference:"Saved.");
    }catch(e){error(e);}
    finally{submitter.disabled=false;}
  }
  async function calendar(seq){
    const {rows}=await api("calendar");
    if(seq!==revision)return;
    const events=["Exclusive Luxury Sale","End-of-Season Sale","Festive Collection","Republic Day","Christmas and New Year","Summer Collection","Winter Collection","New Year","Valentine’s Day","Holi","Eid","Independence Day","Raksha Bandhan","Durga Puja","Dussehra","Diwali","Dhanteras","Chhath Puja","Christmas","Black Friday","Cyber Monday","Wedding Season","Summer Sale","Winter Sale","Royal Ranch Anniversary Sale","Weekend Special Sale"];
    const dates=n=>esc(new Date(n).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}));
    view.innerHTML=panel("Schedule a promotion",`<form id="occasion" class="desk-form">
      <p>Enter India time. The newest active event takes priority. The better of this offer and ROYAL10 applies on each eligible line, capped at 30% combined. Cancel and reschedule to change a promotion.</p>
      <label>Occasion<select name="title">${option(events)}</select></label>
      <label>Theme · Onyx for black and gold, ivory for white and gold<select name="theme">${option(["onyx","ivory","royal","gold","berry","jade","sapphire"])}</select></label>
      <label>Eligibility<select name="scope">${option(["All",...new Set(products.map(p=>p.category))])}${products.map(p=>`<option value="RR-${p.id}">RR-${p.id} · ${esc(p.name)}</option>`).join("")}</select></label>
      <label>Additional %<select name="rate">${option([5,6,7,8,9,10])}</select></label>
      <label>Start (IST)<input name="begins" type="datetime-local" required></label>
      <label>End (IST)<input name="ends" type="datetime-local" required></label>
      ${submit("Schedule promotion")}</form>`)+panel("Promotions · India time",table(["Occasion","Theme","Eligibility","Rate","Start","End","Status"],rows.map(r=>[esc(r.title),esc(r.theme),esc(r.scope),r.rate+"%",dates(r.begins),dates(r.ends),r.cancelled?"Cancelled":r.ends<=Date.now()?"Ended":button("Cancel",`data-stop="${r.id}"`)])));
    $("#occasion").onsubmit=async e=>{
      e.preventDefault();
      const d=Object.fromEntries(new FormData(e.target));
      if(!confirm("Approve this discount and schedule on the public store?"))return;
      try{
        await api("calendar",{...d,rate:+d.rate,begins:Date.parse(d.begins+"+05:30"),ends:Date.parse(d.ends+"+05:30")});
        await show(true,"Scheduled.");
      }catch(e){error(e);}
    };
    for(const b of view.querySelectorAll("[data-stop]"))b.onclick=async()=>{
      if(!confirm("Cancel this promotion?"))return;
      try{await api("calendar",{cancel:+b.dataset.stop});await show(true,"Cancelled.");}catch(e){error(e);}
    };
  }

  // Accept Excel's UTF-8 CSV export. Quoted cells may include commas and line breaks.
  function importCSV(text){
    const rows=[];let row=[],cell="",quoted=false;
    const source=text.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n")+"\n";
    for(let i=0;i<source.length;i++){
      const c=source[i];
      if(c==='"'){
        if(quoted&&source[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;
      }else if(!quoted&&(c===","||c==="\n")){
        row.push(cell.trim());cell="";
        if(c==="\n"){if(row.some(Boolean))rows.push(row);row=[];}
      }else cell+=c;
    }
    const keys=rows.shift()||[];
    if(quoted||!keys.includes("code")||new Set(keys).size!==keys.length||!keys.every(k=>/^[a-zA-Z]+$/.test(k)))throw Error("Check the CSV headers and quotes.");
    return rows.map(values=>{
      if(keys.length!==values.length)throw Error("A CSV row is missing a column.");
      return Object.fromEntries(keys.flatMap((k,i)=>values[i]!==""?[[k,["discount","units","mrp"].includes(k)?Number(values[i]):values[i]]]:[]));
    });
  }
  function exportListing(){
    const keys=["code","name","description","category","colour","mrp","discount","image"];
    const quote=v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
    const rows=products.map(p=>["RR-"+p.id,p.name,p.description,p.category,p.colours[0],p.originalPrice,p.discountPercent,p.image]);
    const csv="\uFEFF"+[keys,...rows].map(r=>r.map(quote).join(",")).join("\r\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    a.download="Royal-Ranch-Edit.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }

  function saveFile(name,data){
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([data],{type:"application/json"}));
    a.download=name+".json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }
  async function manage(seq){
    const {rows:records,alerts=[]}=await api(section);
    if(seq!==revision)return;
    if(section==="permissions"){
      const lines=alerts.map(a=>{
        const p=products.find(t=>t.id===Number(a.sku.split("-")[1]));
        const option=p && inventoryFor(p).find(v=>v.sku===a.sku);
        const ready=option && option.units>a.held;
        const url=p?productInfo(p).url+"?sku="+a.sku:"";
        const subject="Royal Ranch · Size available";
        const message=ready?`You requested an update for ${p.name} in ${option.colour}, ${option.size}. Check current availability at ${url}. A request does not reserve stock.`:"";
        return [esc(a.email),date(a.requested),esc(a.sku),ready?`<a href="mailto:${encodeURIComponent(a.email).replace("%40","@")}?subject=${encodeURIComponent(subject)}&amp;body=${encodeURIComponent(message)}">Draft email</a>`:"Waiting",button("Clear",`data-alert="${a.id}"`)];
      });
      view.innerHTML=panel("One-time size alerts","<p>Confirm the request and stock before sending. Clear the record after sending or on withdrawal. Requests expire in 90 days.</p>"+table(["Email","Requested","Size code","Availability","Remove"],lines))+panel("Email newsletter requests",
        "<p>Verify each address before mailing. Remove it promptly on withdrawal. WhatsApp requests arrive separately in the business chat.</p>"+
        table(["Email","Requested","Unsubscribe"],records.map((r,i)=>[esc(r.email),date(r.consented_at),button("Remove",`data-withdraw="${i}"`)])),button("Export requests",'id="export-list"'));
      for(const btn of view.querySelectorAll("[data-alert]"))btn.onclick=async()=>{
        if(!confirm("Clear this one-time stock request?"))return;
        try{await api("clear-alert",{id:Number(btn.dataset.alert)});await show(true,"Request cleared.");}catch(e){error(e);}
      };
      $("#export-list").onclick=()=>saveFile("newsletter-requests",JSON.stringify(records,null,2));
      for(const btn of view.querySelectorAll("[data-withdraw]"))btn.onclick=async()=>{
        if(!confirm("Remove this subscription request?"))return;
        try{await api("unsubscribe",{email:records[btn.dataset.withdraw].email});await show(true,"Request removed.");}catch(e){error(e);}
      };
    }else if(section==="audit"){
      view.innerHTML=panel("Owner actions",table(["Time (India)","Action","Response"],records.map(r=>[esc(new Date(r.created_at*1000).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})),esc(r.action),r.status])));
    }else{
      view.innerHTML=panel("Prepare changes",`<p>Upload CSV or JSON with up to 250 records, or open a saved version. Each save keeps the previous revision. These private drafts need verification and release before customers see them.</p>
        <form id="batch" class="desk-form">
        <label>Revision name<input name="title" maxlength="90" required></label>
        <label>CSV or JSON upload<input id="import-records" type="file" accept=".json,.csv"></label>
        <label>Catalogue, SEO and content<textarea name="rows" rows="12" required maxlength="230000" placeholder='[{"code":"RR-001-01-01","discount":10}]'></textarea></label>
        <small>Use a unique code for each SKU or page. Fields include name, category, description, size, colour, units, mrp, discount, image, seoTitle, seoDescription and copy. Use plain text and whole numbers.</small>
        ${submit("Save private revision")}</form>`,button("Export CSV",'id="export-listing"')+" "+button("Export JSON",'id="get-catalogue"'))+
        panel("Revision history",table(["Version","Date","Name","Rows","Actions"],records.map(r=>[r.id,date(r.created_at),esc(r.title),r.n,button("Open",`data-revision="${r.id}"`)+" "+button("Download",`data-file="${r.id}"`)])));
      const form=$("#batch"),f=form.elements;
      $("#export-listing").onclick=exportListing;
      $("#get-catalogue").onclick=()=>saveFile("catalogue",JSON.stringify(products.map(p=>({code:"RR-"+p.id,name:p.name,description:p.description,category:p.category,colour:p.colours[0],mrp:p.originalPrice,discount:p.discountPercent,image:p.image})),null,2));
      $("#import-records").onchange=async e=>{
        const file=e.target.files[0];
        if(!file)return;
        if(file.size>240000){status.textContent="Split the records into files smaller than 240 KB.";return;}
        try{
          const input=await file.text();
          f.rows.value=file.name.toLowerCase().endsWith(".csv")?JSON.stringify(importCSV(input)):input;
          status.textContent="Review the draft records before saving.";
        }catch(e){f.rows.value="";status.textContent=e.message;}
      };
      for(const btn of view.querySelectorAll("[data-revision],[data-file]"))btn.onclick=async()=>{
        try{
          const id=Number(btn.dataset.revision||btn.dataset.file), data=await api("revision",{id});
          if(btn.dataset.file)return saveFile("revision-"+id,JSON.stringify(data.rows,null,2));
          f.title.value=data.title;f.rows.value=JSON.stringify(data.rows,null,2);f.title.focus();
        }catch(e){error(e);}
      };
      form.onsubmit=async e=>{
        e.preventDefault();
        try{
          const rows=JSON.parse(f.rows.value);
          await api("draft",{title:f.title.value,rows});await show(true,"Private revision saved.");
        }catch(e){status.textContent=e instanceof SyntaxError?"Check JSON formatting.":e.message;}
      };
    }
  }

  function fulfilmentPanel(a){
    const x=a.automation;
    const badge=(ready,on,off)=>`<span class="rr-state ${ready?"ready":"hold"}">${esc(ready?on:off)}</span>`;
    const services=[
      ["Shipping",badge(x.shipping,"Enabled","Manual"),x.shipping?"Eligible parcels only. Review the booking result below.":"Book through DTDC and save the airway bill under Orders."],
      ["Courier updates",badge(x.readable,"Connected to adapter","Store updates"),x.readable?"Check each parcel for a matching scan.":"No verified live tracking feed. Enter confirmed events manually."],
      ["Tax documents",badge(x.tax,"Profile enabled","On hold"),x.tax?num(x.rules)+" SKU rules loaded. Review exceptions.":"Confirm GST registration, place of supply and SKU tax rules."],
      ["Customer email",badge(x.email,x.email,"Off"),x.email?"Only customers who request updates.":"A verified sender and an approved email route are required."],
      ["Order SMS",badge(x.sms,x.sms,"Off"),x.sms?"Only opted-in messages with an approved template.":"Requires a registered sender, approved DLT templates and provider access."]
    ];
    const action=(label,kind,ref,extra="")=>button(label,`data-job="${kind}" data-ref="${esc(ref)}" ${extra}`);
    const reference=v=>`<span class="desk-ref">${esc(v)}</span>`;
    return `<header class="ops-head rr-ops"><p>ROYAL RANCH &nbsp; / &nbsp; ${esc(a.day)} IST</p><h2>Dispatch &amp; billing</h2>
      <p>Check each shipment, document and message before following up with a customer.</p>
      <div class="rr-actions"><button type="button" data-job="refresh">Refresh records</button>
      <button type="button" data-job="report">Download daily report</button></div></header>
      <div class="rr-channels">${services.map(([name,mark,detail])=>`<section><h3>${name}</h3>${mark}<p>${esc(detail)}</p></section>`).join("")}</div>
      <nav class="rr-actions" aria-label="Related operations"><a href="#orders">Orders &amp; returns</a><a href="#operations">Daily operations</a><a href="#alerts">Alerts</a><a href="#staff">Stock</a></nav>`+
      panel("Ready for dispatch",table(["Payment verified","Order","Stage","Action"],x.manual.map(p=>[
        date(p.paid),reference(p.reference),esc(p.stage),action("Manage order","manage",p.reference,`data-source="${esc(p.source)}"`)]),"No paid orders are waiting for a tracking number.")+
        '<p class="desk-tip">Check the booking list before creating a shipment manually. A missing response can mean the courier already booked it.</p>')+
      panel("Courier bookings",table(["Order","Booking","Waybill","Pickup","Latest scan","Action"],x.parcels.map(p=>[
        reference(p.reference),esc(p.state)+" · "+num(p.attempts),esc(p.awb? p.carrier+" · "+p.awb:"Pending"),esc(p.pickup||"—"),
        esc(p.scan||"No scan")+(p.checked?" · "+date(p.checked):""),
        (p.printable&&p.state==="Booked"?action("Label PDF","parcel-label",p.reference)+" ":"")+
        (p.state==="Booked"?action("Check scan","sync-parcel",p.reference):p.state==="Retry"?action("Retry check","retry-parcel",p.reference):
          p.state==="Review"?"Reconcile in courier dashboard":"In progress")]),"No automated bookings recorded.")+
        '<p class="desk-tip">A returned parcel does not confirm a refund. Verify the goods and payment separately.</p>')+
      panel("Refunds and credit notes",table(["Order","Original invoice","Order status","Next step"],x.eligible.map(r=>[
        reference(r.reference),esc(r.number),esc(r.stage),x.credit?action("Issue credit note","credit-note",r.reference,`data-original="${esc(r.number)}"`):"Tax review required"]),"No invoiced full refunds awaiting review.")+
        table(["Date","Credit note","Original invoice","Order"],x.credits.map(r=>[date(r.issued),esc(r.number),esc(r.original),reference(r.reference)]),"No credit notes issued."))+
      panel("Customer updates",table(["Channel","Provider status","Count"],x.delivery.map(j=>[esc(j.channel),esc(j.status),num(j.n)]),"No messages sent.")+
        table(["Reference","Event","Channel","Attempts","Status"],x.failures.map(j=>[reference(j.reference.startsWith("account-")?"Account":j.reference),esc(j.event),esc(j.channel),num(j.attempts),esc(j.status)]),"No messages waiting for attention.")+
        '<p class="desk-tip">Accepted means the provider took the request. Review uncertain sends with the provider. Due requests retry during store visits and while this view is open.</p>',button("Process due requests",'data-job="work-queue"'));
  }
  function wireFulfilment(a){
    for(const btn of view.querySelectorAll("[data-job]"))btn.onclick=async()=>{
      const {job,ref:reference,source,original}=btn.dataset;
      btn.disabled=true;
      try{
        if(job==="refresh")return await show(true,"Updated");
        if(job==="manage")return await orderDetails({source,reference});
        if(job==="report"){
          const stats=[["Day (IST)",a.day],["Orders received",a.sales.orders],["Confirmed orders",a.sales.confirmed],["Confirmed INR",Number(a.sales.revenue)/100],
            ["Invoices issued to date",a.tax],["Refund exceptions",a.refund],...a.metrics.map(x=>[x.kind,x.n])];
          const link=document.createElement("a");
          link.href=URL.createObjectURL(new Blob([stats.map(line=>line.join(",")).join("\r\n")],{type:"text/csv"}));
          link.download="Royal-Ranch-"+a.day+".csv";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),15000);return;
        }
        if(job==="parcel-label"){
          const r=await fetch("/api/store/parcel-label",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({reference}),cache:"no-store"});
          if(!r.ok||!r.headers.get("content-type")?.startsWith("application/pdf"))throw Error("Get the label in the courier dashboard.");
          const link=document.createElement("a");link.href=URL.createObjectURL(await r.blob());link.download="Royal-Ranch-Parcel-"+reference+".pdf";link.click();
          setTimeout(()=>URL.revokeObjectURL(link.href),15000);return;
        }
        if(job==="credit-note"&&!window.confirm("Confirm your accountant approved a full tax credit for "+original+" within the reporting period. Issuing this numbered document is permanent."))return;
        const r=await api(job,{reference,invoice:original,confirm:job==="credit-note"});
        await show(true,r.number?"Credit note issued · "+r.number:r.status||r.state||"Due requests checked.");
      }catch(e){error(e);}finally{btn.disabled=false;}
    };
  }
  let checkingJobs=false;
  if(typeof window.setInterval==="function")window.setInterval(async()=>{
    if(section!=="dispatch"||!owner()||document.hidden||dialog.open||checkingJobs)return;
    checkingJobs=true;
    try{await api("work-queue",{});if(section==="dispatch"&&!dialog.open&&!view.contains(document.activeElement))await show(true);}
    catch{status.textContent="Unable to refresh. Check the connection and refresh records.";}
    finally{checkingJobs=false;}
  },120000);

  // Refresh passive notifications only while this owner view is visible.
  if(typeof window.setInterval==="function")window.setInterval(()=>{
    if(section==="alerts"&&owner()&&!document.hidden&&!dialog.open)show(true);
  },30000);
  // Complaints stay separate from partner support. Only the owner can access these endpoints.
  async function complaintView(seq,offset=0){
    const {rows,more}=await api("grievances",{offset});
    if(seq!==revision)return;
    const deadline=r=>{
      const start=new Date(r.submitted*1000+19800000);
      const next=new Date(start);next.setUTCDate(1);next.setUTCMonth(next.getUTCMonth()+1);
      const end=new Date(next);end.setUTCMonth(end.getUTCMonth()+1);end.setUTCDate(0);
      next.setUTCDate(Math.min(start.getUTCDate(),end.getUTCDate()));
      const due=r.state==="Received"?(r.submitted+172800)*1000:next.getTime()-19800000;
      return r.state==="Resolved"?"Closed":(due<Date.now()?"Overdue · ":"")+new Date(due).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"});
    };
    view.innerHTML=panel("Customer complaints",
      "<p>Acknowledge within 48 hours and redress within one month of receipt. Times are in IST. Contact customers directly for time-sensitive updates.</p>"+
      table(["Reference","Received","Category","Status","Next deadline"],rows.map((r,i)=>[button(r.reference,'data-file="'+i+'"'),date(r.submitted),esc(r.category),esc(r.state),deadline(r)]),"No complaints received.")+
      (offset?button("Previous","data-back"):"")+(more?button("Next","data-forward"):""));
    for(const b of view.querySelectorAll("[data-file]"))b.onclick=async()=>{
      try{
        const reference=rows[Number(b.dataset.file)].reference;
        const r=await api("grievance",{reference});if(seq!==revision)return;
        openDialog(reference,`<p><b>${esc(r.customer)}</b> · ${esc(r.email)} · +91 ${esc(r.mobile)}</p>
          <p>${esc(r.category)} · Order ${esc(r.order_ref||"not provided")}</p>
          <p class="care-copy">${esc(r.description)}</p>
          ${r.evidence?button("Download supporting image","data-evidence"):""}
          ${r.history.map(h=>`<p><b>${esc(h.state)} · ${date(h.changed)}</b></p><p class="care-copy">${esc(h.response)}</p>`).join("")}
          <form id="grievance-reply" class="stack">
            <label>New status<select name="state">${option(["Acknowledged","In review","Awaiting customer","Resolved","Reopened"],r.state==="Received"?"Acknowledged":r.state)}</select></label>
            <label>Response visible to the customer<textarea required name="response" rows="4" minlength="2" maxlength="1800"></textarea></label>
            <small>Use the customer’s contact details for private information. This response appears in the tracker. No email or text is sent.</small>
            ${submit("Publish response")}</form>`);
        if(r.evidence)$("[data-evidence]").onclick=async()=>{
          try{
            const res=await fetch("/api/store/evidence",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({reference}),cache:"no-store"});
            if(!res.ok||!res.headers.get("Content-Type")?.startsWith("application/octet-stream"))throw Error("Unable to retrieve the attachment.");
            const a=document.createElement("a");a.href=URL.createObjectURL(await res.blob());
            a.download=reference+(res.headers.get("Content-Disposition")?.includes(".png")?".png":".jpg");
            a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
          }catch(err){error(err);}
        };
        $("#grievance-reply").onsubmit=async e=>{
          e.preventDefault();
          const submitter=e.currentTarget.querySelector("button");submitter.disabled=true;
          try{
            await api("respond",{reference,revision:r.revision,...Object.fromEntries(new FormData(e.currentTarget))});
            if(seq===revision){dialog.close();await complaintView(seq,offset);status.textContent="Response saved.";}
          }catch(err){error(err);}finally{submitter.disabled=false;}
        };
      }catch(err){error(err);}
    };
    if(offset)$("[data-back]").onclick=()=>complaintView(seq,offset-50).catch(error);
    if(more)$("[data-forward]").onclick=()=>complaintView(seq,offset+50).catch(error);
  }

  async function show(refresh=false,note=""){
    const seq=++revision;
    orderTask++;
    const hash=location.hash.slice(1);
    section=owner()?(Object.hasOwn(sections,hash)?hash:"home"):session.role==="staff"?"staff":"portal";
    if(!refresh){offset=0;filter="";query="";}
    toggle(false);dialog.close();dialog.replaceChildren();
    view.replaceChildren();status.textContent="Loading…";
    nav.querySelectorAll("a").forEach(a=>a.setAttribute("aria-current",String(a.hash==="#"+section)));
    $("#desk-title").textContent=sections[section];
    $("#access-label").textContent=owner()?"Royal Ranch · Owner":session.role==="staff"?"Royal Ranch · Staff":"Royal Ranch · Partner";
    document.title=sections[section]+" | Royal Ranch";
    $("#range-label").hidden=!["home","customers","growth","reports"].includes(section);
    try {
      let html;
      if(section==="grievances"){
        status.textContent="";return await complaintView(seq);
      }
      if(section==="intake"){
        if(!owner())throw Error("Owner access required.");
        const ready=products.filter(purchasePhoto),pending=products.filter(p=>!purchasePhoto(p));
        view.innerHTML=panel("Catalogue readiness",`<div class="desk-metrics ops-metrics">
          <div><small>Published designs</small><strong>${products.length}</strong></div>
          <div><small>Approved galleries</small><strong>${ready.length}</strong></div>
          <div><small>Awaiting photos</small><strong>${pending.length}</strong></div>
          </div><p>Only styles with approved photos and available sizes qualify for checkout. Use the stockroom for physical counts.</p>
          ${button("Download photo checklist","id='photo-list'")}`)+
          panel("Check a supplier file",`<p>Use one code per colour and a separate SKU for each size. Include two photo filenames, permission source (own, supplier or brand) and a final yes after verifying the item, rights, stock and printed price.</p>
          <p>Use whole rupees, 5–30 for discount, and a category of Women, Men, Kids, Footwear or Accessories. New printed prices start at ₹49,999.</p>
          ${button("Download CSV template","id='template-file'")}
          <label class="desk-tip">Choose a UTF-8 CSV file for a local check<input type="file" id="preview-file" accept=".csv,text/csv"></label>
          <small>The check runs on this device. It checks the file structure, not the photos. Nothing is uploaded or published. Use the private import tool for gallery checks.</small>
          <div id="intake-report" role="status"></div>`);
        status.textContent="";
        $("#photo-list").onclick=()=>exportRows([["Style","Name","Colour","Front","Alternate","Rights","Approved"],...pending.map(p=>["RR-"+p.id,p.name,p.colours[0],"","","",""])],"Photo-checklist");
        $("#template-file").onclick=()=>exportRows([supplierIntake.columns],"Supplier-template");
        $("#preview-file").onchange=async e=>{
          const input=e.target,file=input.files[0],out=$("#intake-report");
          if(!file)return;
          input.disabled=true;out.textContent="Checking your file…";
          try{
            if(file.size>12*1024*1024)throw Error("For files over 12 MB, use the private import tool or split by style.");
            const rows=importCSV(await file.text());
            if(!rows.length||rows.some(row=>Object.keys(row).some(k=>!supplierIntake.columns.includes(k))))throw Error("Use the supplied template and include at least one item.");
            const r=supplierIntake.inspect(rows,products);
            out.innerHTML=`<p>${num(r.styles)} new style codes · ${num(r.rows)} rows · ${num(r.held)} without stock · ${num(r.above)} above ₹9,44,99,999</p>`+
              (r.problems?`<p>${num(r.problems)} issues. Showing up to 100.</p>`+table(["Record","Check"],r.issues):"<p>Initial checks passed. Check the images and supplier evidence before release.</p>");
          }catch(error){out.textContent=error.message;}
          finally{input.disabled=false;}
        };
        return;
      }
      if(section==="dispatch"){
        const a=await api("operations");if(seq!==revision)return;
        view.innerHTML=fulfilmentPanel(a);status.textContent=note;wireFulfilment(a);return;
      }
      if(section==="operations"){
        const a=await api("operations");if(seq!==revision)return;
        const s=a.snapshot,t=Object.fromEntries(a.metrics.map(r=>[r.kind,r.n])),k=a.sales;
        const grid=items=>'<div class="desk-metrics ops-metrics">'+items.map(([label,value])=>`<div><small>${esc(label)}</small><strong>${esc(value??"Unavailable")}</strong></div>`).join("")+'</div>';
        html=`<header class="ops-head"><p>ROYAL RANCH &nbsp; / &nbsp; ${esc(a.day)} IST</p><h2>Today in the boutique</h2><p>ROYAL RANCH · Elysian Threads Private Limited · GSTIN 20AAICE2786L1ZG · CIN U74101JH2024PTC022913</p><p>Sales exclude cancelled and returned orders. Visits are anonymous and may repeat.</p></header>`+
          grid([["Visits",t.visit||0],["Product impressions",t.impression||0],["Product views",t.view||0],["Clicks",t.click||0],["Bag additions",t.bag||0],["Orders received",k.orders],["Confirmed sales",money(k.revenue/100)],["Confirmed orders / visits",t.visit?(100*k.confirmed/t.visit).toFixed(2)+"%":"—"]])+
          '<nav class="rr-actions"><a href="#dispatch">Dispatch &amp; billing</a><a href="#alerts">Notifications</a><a href="#grievances">Customer support</a></nav>'+
          panel("Campaigns"+(s?" · "+esc(s.day):""), (s?grid([["Creatives generated",s.photos+s.videos],["Videos generated",s.videos],["Photos published",s.photoPosts],["Videos published",s.videoPosts],["Scheduled",s.scheduled],["Failed attempts",s.failed],["Social impressions",s.impressions],["Free posts left",s.remaining]])+
          '<p>Last imported publisher snapshot. Published totals can include earlier campaigns. Product impressions above are measured separately.</p>':empty("Import a publisher summary to see campaign results."))+
          '<label>Update daily summary<input id="campaign-input" type="file" accept=".json"></label>')+
          panel("Payments and documents",grid([["Razorpay",a.gateway],["Razorpay payment link",a.hosted?"Available":"Off"],["Refunds to review",a.refund],["Invoice profile",a.taxReady?"Review eligibility":"Missing"],["Invoices issued",a.tax],["PIN checker",a.logistics?"Courier configured":"Postal areas only"],["Message channels",a.channels.join(", ")||"Off"]])+
          table(["Gateway event today","Count"],a.payment.map(o=>[esc(o.kind),num(o.n)]),"No verified gateway callbacks today.")+
          table(["Uncaptured reference","Action"],a.pending.map(p=>[esc(p.reference),button("Reconcile",'data-reconcile="'+esc(p.reference)+'"')]),"No gateway orders awaiting reconciliation."))+
          panel("Paid orders awaiting a GST invoice",table(["Ordered","Reference","Review"],(a.invoiceRequests||[]).map(o=>[date(o.created_at),esc(o.reference),(o.business?"Business · accountant review":"Personal · verify tax details")+(a.taxReady?button("Issue approved invoice",'data-issue="'+esc(o.reference)+'"'):"")]),"No outstanding requests.")+
          '<p>Open the order in Orders and Returns to review billing details. Up to 50 requests are shown, oldest first.</p>')+
          panel("GST invoice register",table(["Issued","Number","Order reference"],a.documents.map(doc=>[date(doc.issued),esc(doc.number),esc(doc.reference)]),"No production tax invoices issued."))+
          panel("Message delivery",table(["Channel","Provider status","Count"],a.delivery.map(o=>[esc(o.channel),esc(o.status),num(o.n)]),"No provider attempts.")+'<p>Accepted means the provider received the request. Check actual delivery with the provider.</p><button class="text-link" id="retry-outbox">Retry due messages</button>')+
          panel("Service checks",'<p>Owner access checked · database responded · '+(location.protocol==="https:"?"HTTPS":"Check connection")+'</p>'+
          table(["Date","Latest recorded errors","Status"],a.events.map(e=>[date(e.created_at),esc(e.action),num(e.status)]),"No recorded errors. Review daily monitoring for external outages."));
      }else if(section==="alerts"){
        const a=await api("alerts");if(seq!==revision)return;
        const held=new Map(a.lines.map(v=>[v.sku,v.units]));
        const low=products.flatMap(p=>inventoryFor(p).map(v=>[v.sku,p.name,v.size,Math.max(0,v.units-(held.get(v.sku)||0))])).filter(r=>r[3]<=1).sort((a,b)=>a[3]-b[3]);
        view.innerHTML=incidentView(a)+panel("To review",`<div class="row"><a href="#payments">Pending payment · ${a.pending}</a>
          <a href="#orders">Refunds to check · ${a.refunds}</a><a href="#permissions">Stock requests · ${a.restock}</a></div>
          <p>These are dashboard alerts. Customer messages and refunds require separate confirmation.</p>`)+
          panel("Checkout services",`<p>Razorpay gateway · ${esc(a.mode)} / Payment page · ${a.hosted?"enabled":"off"}</p>
          <p>Check <a href="#operations">daily operations</a> for channel status. Contact only customers who requested updates.</p>`)+
          panel("Recent orders",table(["Date","Order","Total","Payment","Stage","Refund"],a.recent.map(r=>[date(r.created_at),esc(r.reference),money(r.total_paise/100),r.paid?"Confirmed":"Pending",esc(r.stage),esc(r.refund||"—")])))+
          panel(`Low stock · ${low.length} sizes at one unit or less`,`<a class="text-link" href="#staff">Review stock by size</a>`+table(["Stock code","Style","Size","Units"],low.map(row=>row.map(esc))))+
          panel("Latest stock changes",table(["Time","Size code","Before","After","Reason"],a.history.map(v=>[date(v.created_at),esc(v.sku),v.before_count,v.after_count,esc(v.reason)])));
        for(const btn of view.querySelectorAll("[data-resolve-incident]"))btn.onclick=async()=>{
          btn.disabled=true;
          try{await api("resolve-incident",{id:Number(btn.dataset.resolveIncident),hits:Number(btn.dataset.hits)});await show(true,"Alert resolved.");}
          catch(e){btn.disabled=false;error(e);}
        };
        status.textContent=note;return;
      }
      if(section==="calendar"){await calendar(seq);if(seq===revision)status.textContent=note;return;}
      if(["studio","permissions","audit"].includes(section)){await manage(seq);if(seq===revision)status.textContent=note;return;}
      if(section==="staff"){
        const stockroom=await api("stockroom");
        const people=owner()?(await api("staff")).rows:[];
        if(seq!==revision)return;
        renderStockroom(stockroom.reserved,people);
        status.textContent=note;
        return;
      } else if(section==="portal" && owner()){
        const data=await api("partners");if(seq!==revision)return;
        partners=data.rows;html=partnerBox(partners);
      } else if(section==="portal" || section==="support"){
        const data=await api(owner()?"cases":"my-cases");if(seq!==revision)return;
        cases=data.rows;html=caseBox(cases);
      } else if(section==="advertising"){
        const data=await api("advertising");if(seq!==revision)return;
        html=adBox(data.rows);
      }else{
        if(["home","customers","growth","reports","pricing","listings","search"].includes(section)){
          const data=await api("overview?days="+range.value);if(seq!==revision)return;
          summary=data;rows=data.timeline.slice(data.days);previous=data.timeline.slice(0,data.days);
          stock=new Map(data.stock.map(r=>[r.product,r]));stats=new Map();
          for(const t of data.goods){
            if(!stats.has(t.product))stats.set(t.product,{});
            stats.get(t.product)[t.kind]=t.n;
          }
        }
        if(section!=="operations")html=render();
      }
      if(seq!==revision)return;
      view.innerHTML=html;status.textContent=note;
      if(section==="operations"){
        for(const btn of view.querySelectorAll("[data-issue]"))btn.onclick=async()=>{
          const reference=btn.dataset.issue;
          if(!window.confirm("Issue a numbered GST invoice for "+reference+" using the approved tax profile? This cannot be undone."))return;
          btn.disabled=true;
          try{const doc=await api("issue-invoice",{reference});await show(true,"Invoice issued · "+doc.number);}
          catch(err){error(err);}finally{btn.disabled=false;}
        };
        $("#campaign-input").onchange=async e=>{
          const file=e.target.files?.[0];if(!file)return;
          try{if(file.size>4096)throw Error("Select a daily summary JSON.");await api("campaign-report",JSON.parse(await file.text()));await show(true,"Summary imported.");}catch(e){error(e);}
        };
        $("#retry-outbox").onclick=async()=>{try{await api("retry-dispatch",{});await show(true,"Checked due messages.");}catch(e){error(e);}};
        for(const btn of view.querySelectorAll("[data-reconcile]"))btn.onclick=async()=>{
          btn.disabled=true;try{const r=await api("reconcile",{reference:btn.dataset.reconcile});await show(true,"Gateway status · "+r.state);}catch(e){error(e);}
        };
      }
      if($("#product-filter")){
        let timer;
        $("#product-filter").oninput=e=>{
          const q=e.target.value;
          $("#product-list").innerHTML=listings(q,section==="pricing");
          if(section!=="search")return;
          clearTimeout(timer);
          timer=setTimeout(()=>{
            if(seq!==revision)return;
            $("#order-find").elements.q.value=q;query=q;offset=0;orders().catch(error);
          },350);
        };
      }
      if($("#case")) $("#case").onsubmit=e=>saveForm(e,"case");
      if($("#partner")) $("#partner").onsubmit=e=>saveForm(e,"partner",d=>({...d,active:true}));
      if($("#advertising")) $("#advertising").onsubmit=e=>saveForm(e,"advertising",d=>({...d,spend:+d.spend,clicks:+d.clicks,sales:+d.sales}));
      if($("#direct"))attachDirect();
      if($("#order-find")){
        const form=$("#order-find");
        form.onsubmit=e=>{
          e.preventDefault();query=form.elements.q.value;offset=0;filter=form.elements.filter.value;orders().catch(error);
        };
        form.elements.filter.onchange=()=>form.requestSubmit();
        await orders();
      }
    }catch(e){if(seq===revision)error(e);}
  }
  view.addEventListener("click",async e=>{
    const btn=e.target.closest("button");
    if(!btn||btn.type!=="button")return;
    const d=btn.dataset;
    try{
      if(d.step){offset=Math.max(0,offset+Number(d.step));await orders();}
      if(d.order)await orderDetails(orderList[+d.order]);
      if(d.export)download(d.export);
      if(d.stock){
        const id=Number(d.stock),t=stock.get(id)||{};
        openDialog(byId.get(id).name,`<form id="stock-form" class="desk-form">
          ${amount("Units on hand","quantity",t.quantity??"",0,true)}
          ${amount("Unit cost (₹)","cost",t.cost??"",0,true)}
          ${amount("Target price (₹)","target",t.target??"",0,true)}
          <small>Private planning only. Leave a field empty for unknown.</small>${submit("Save notes")}</form>`);
        $("#stock-form").onsubmit=ev=>saveForm(ev,"stock",data=>({product:id,...Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v===""?null:+v]))}));
      }
      if(d.access){
        const p=partners[+d.access];
        openDialog("Partner access",`<form id="grant" class="desk-form"><p>${p.active?"Revoke":"Restore"} access for ${esc(p.email)}?</p>${submit("Confirm change")}</form>`);
        $("#grant").onsubmit=ev=>saveForm(ev,"partner",()=>({email:p.email,name:p.name,active:!p.active}));
      }
      if(d.reply){
        const c=cases[+d.reply];
        openDialog("Support case "+c.id,`<p>${esc(c.subject)}</p><form class="desk-form" id="reply">
          <label>Response<textarea name="reply" maxlength="1000" required>${esc(c.reply)}</textarea></label>
          <label>Status<select name="state">${option(["Open","Closed"],c.state)}</select></label>
          <small>Partners can read the response to their own request in the portal.</small>${submit("Save response")}</form>`);
        $("#reply").onsubmit=ev=>saveForm(ev,"reply",data=>({...data,id:c.id}));
      }
    }catch(e){error(e);}
  });
  dialog.onclick=e=>{if(e.target.closest("[data-close]"))dialog.close();};
  dialog.onclose=()=>{if(!dialog.open)dialog.replaceChildren();};
  gateText();start();
})();
