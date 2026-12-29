// Public shop. Only the active page of styles and availability is fetched.
// Editorial collections have their own labelled preview view.
function useBuyerPortal(){
  if(directFile||params.get("sort")==="new"||!document.querySelector("#buyer-shop")||params.get("scope")==="all"||["material","price","group"].some(key=>params.has(key)))return false;
  const collection=params.get("collection");
  return !collection||["Shop now","Special Offers"].includes(collection);
}
function openBuyerShop(){
  const root=$("#buyer-shop");
  root.classList.add("buyer");
  root.innerHTML=`<header class="buyer-heading">
    <p class="eyebrow">Royal Ranch &nbsp; · &nbsp; In stock</p>
    <h1>Shop the <em>Collection</em></h1>
    <p>Choose your size to see what’s available today.</p>
    <nav class="buyer-edits" aria-label="More collections"><a class="text-link" href="shop.html?collection=Design+previews">Design previews</a>
      <a class="text-link" href="shop.html?scope=all">All styles &amp; filters</a></nav>
  </header>
  <form id="buyer-form" autocomplete="off" role="search">
    <div class="buyer-tools">
      <label class="buyer-search">${icon("search")}<input type="search" name="q" maxlength="100" placeholder="Search by style, colour or code" aria-label="Search in-stock pieces"></label>
      <button id="buyer-filters" class="plain" type="button" aria-controls="buyer-options" aria-expanded="false">${icon("filter")} <span>Filters</span></button>
      <select name="sort" aria-label="Sort in-stock pieces">
        <option value="">Featured</option><option value="low">Price, low to high</option>
        <option value="high">Price, high to low</option><option value="saving">Highest discount</option>
        <option value="name">Name, A to Z</option>
      </select>
    </div>
    <div id="buyer-options" hidden>
      <label>Category<select name="category"><option value="">All categories</option>${categories.map(k=>`<option>${k}</option>`).join("")}</select></label>
      <label>Size<input type="text" name="size" maxlength="30" list="buyer-sizes" placeholder="Any size"></label>
      <datalist id="buyer-sizes"></datalist>
      <label>Colour<input type="text" name="colour" maxlength="64" placeholder="Any colour"></label>
      <label>Min. price (₹)<input name="min" type="number" inputmode="numeric" min="0" max="90071992547409" step="1" placeholder="0"></label>
      <label>Max. price (₹)<input name="max" type="number" inputmode="numeric" min="0" max="90071992547409" step="1" placeholder="Any"></label>
    </div>
    <div class="buyer-fit" role="group" aria-label="Filter by size"></div>
    <div class="buyer-summary"><span id="results" role="status"></span><button type="reset" class="text-link" hidden>Clear filters</button></div>
  </form>
  <div class="product-grid" id="catalogue"></div>
  <nav id="buyer-pages" aria-label="Collection pages"></nav>
  <aside class="buyer-look"><h2>From the design studio</h2><p>Explore illustrated designs and ask our stylists for photographs.</p>
    <a class="text-link" href="shop.html?collection=Design+previews">Explore design previews</a></aside>`;
  const form=$("#buyer-form"), list=$("#catalogue"), report=$("#results"), pager=$("#buyer-pages");
  const toggle=$("#buyer-filters"), options=$("#buyer-options"), fit=$(".buyer-fit",root);
  const keys=["q","sort","category","size","colour","min","max"],field=k=>form.elements.namedItem(k);
  const selectFields=()=>{
    const criteria=new URLSearchParams();
    for(const k of keys)if(field(k).value.trim())criteria.set(k,field(k).value.trim());
    return criteria;
  };
  const setFilters=on=>{
    toggle.setAttribute("aria-expanded",String(on));
    options.hidden=!on;
  };
  toggle.onclick=()=>setFilters(options.hidden);
  const sizes=new Set(products.filter(canBuyNow).flatMap(p=>p.sizes));
  function sizeBar(){
    const choices=[...sizes].sort((a,b)=>a.localeCompare(b,"en",{numeric:true}));
    const active=field("size").value.trim().toLowerCase();
    $("#buyer-sizes").innerHTML=choices.map(s=>`<option value="${escapeHTML(s)}"></option>`).join("");
    const chips=choices.length>14?[]:choices;
    fit.innerHTML=chips.length?`<span>Size</span>${["",...chips].map(s=>`<button type="button" aria-pressed="${active===s.toLowerCase()}" data-size-filter="${escapeHTML(s)}">${escapeHTML(s||"All")}</button>`).join("")}`:"";
    fit.hidden=!chips.length;
  }
  let timer,serial=0,inFlight,position=1,showing="";
  const fmt=n=>n.toLocaleString("en-IN");
  const feedback=(message,retry=false)=>{
    report.textContent=message;
    pager.replaceChildren();
    list.innerHTML=`<div class="buyer-empty"><h2>${retry?"Stock check unavailable":"No matching styles"}</h2>
      <p>${retry?"Please try again before ordering.":"Try a different size, colour or price range."}</p>
      <button class="btn outline" type="button">${retry?"Check again":"Show all in stock"}</button></div>`;
    $("button",list).onclick=()=>retry?render(position):form.reset();
  };
  function pagination(total,limit){
    const pages=Math.ceil(total/limit);
    pager.replaceChildren();
    if(pages<=1)return;
    const nav=(title,n,disabled)=>`<button type="button" data-turn="${n}" ${disabled?"disabled":""}>${title}</button>`;
    pager.innerHTML=nav("Previous",position-1,position<=1)+
      `<form class="buyer-jump"><label>Page <input type="number" aria-label="Go to page" min="1" max="${pages}" value="${position}" inputmode="numeric" required> of ${fmt(pages)}</label><button type="submit">Go</button></form>`+
      nav("Next",position+1,position>=pages);
    $("form",pager).onsubmit=e=>{e.preventDefault();render(Number($("input",pager).value),"push",true);};
  }
  pager.onclick=e=>{
    const btn=e.target.closest("[data-turn]");
    if(btn&&!btn.disabled)render(Number(btn.dataset.turn),"push",true);
  };
  function pageURL(criteria,n){
    const url=new URL(location.href);
    url.search=criteria.toString();
    if(n>1)url.searchParams.set("page",String(n));
    url.hash="";
    return url;
  }
  function readLocation(){
    const url=new URL(location.href);
    for(const k of keys)field(k).value=url.searchParams.get(k)||"";
    setFilters(["category","colour","min","max","size"].some(k=>field(k).value));
    const n=Number(url.searchParams.get("page"));
    render(Number.isInteger(n)&&n>0&&n<=1000000?n:1,"none");
  }
  async function render(n=1,historyMode="replace",jump=false,quiet=false){
    clearTimeout(timer);
    inFlight?.abort();
    const ticket=++serial;
    inFlight=new AbortController();
    const controller=inFlight;
    const criteria=selectFields();
    position=n;
    if(!quiet){sizeBar();showing="";}
    const active=keys.filter(k=>!["sort","q"].includes(k)&&criteria.has(k)).length;
    $("span",toggle).textContent=active?`Filters (${active})`:"Filters";
    $("[type=reset]",form).hidden=!criteria.size;
    if((criteria.get("q")||"").split(/\s+/).length>12){
      report.textContent="Please use up to 12 search words.";
      list.replaceChildren();pager.replaceChildren();list.removeAttribute("aria-busy");inFlight=null;return;
    }
    if(!form.checkValidity()||(criteria.has("max")&&Number(criteria.get("min"))>Number(criteria.get("max")))){
      list.replaceChildren();pager.replaceChildren();
      report.textContent="Check the price range. Use whole rupees and a maximum at least as high as the minimum.";
      list.removeAttribute("aria-busy");inFlight=null;return;
    }
    if(historyMode!=="none")history[historyMode+"State"](null,"",pageURL(criteria,n));
    if(!quiet){
      list.setAttribute("aria-busy","true");
      report.textContent="Checking stock…";
      pager.replaceChildren();list.replaceChildren();
    }
    if(criteria.has("q"))criteria.set("q",languageQuery(criteria.get("q")));
    criteria.set("page",String(n));
    const limitTimer=setTimeout(()=>controller.abort(),14000);
    try{
      const res=await fetch("/api/catalogue?"+criteria,{cache:"no-store",signal:controller.signal});
      if(!res.ok)throw Error();
      const data=await res.json();
      if(ticket!==serial)return;
      if(data.page!==n||!Number.isSafeInteger(data.total)||data.total<0||data.limit!==24||!Array.isArray(data.ids)||data.ids.length>24)throw Error();
      if(n>1&&(n-1)*data.limit>=data.total)return render(Math.max(1,Math.ceil(data.total/data.limit)));
      const stamp=criteria.toString()+JSON.stringify(data);
      if(quiet&&showing===stamp)return;
      rememberBuyerStyles(data.items);
      const rows=data.ids.map(productById);
      if(!rows.every(canBuyNow))throw Error();
      const selected=field("size").value.trim().toLowerCase();
      const before=sizes.size;
      const html=rows.map(p=>{
        const fitting=inventoryFor(p).filter(v=>{
          const count=data.stock[v.sku];
          if(!Number.isSafeInteger(count)||count<0)throw Error();
          sizes.add(v.size);availableUnits.set(v.sku,count);
          return count>0;
        });
        const chosen=fitting.find(v=>v.size.toLowerCase()===selected);
        if(!fitting.length||(selected&&!chosen))throw Error();
        return card(p,chosen);
      }).join("");
      if(sizes.size!==before)sizeBar();
      const start=(n-1)*data.limit;
      if(!rows.length&&data.total)throw Error();
      if(!data.total){
        feedback("0 styles in stock");
        const more=new URLSearchParams(criteria);
        more.set("collection","Design previews");
        list.firstElementChild.insertAdjacentHTML("beforeend",`<p><a class="text-link" href="shop.html?${escapeHTML(more.toString())}">Look in design previews</a></p>`);
      }
      else{
        list.innerHTML=html;
        report.textContent=`${fmt(start+1)}–${fmt(start+rows.length)} of ${fmt(data.total)} ${data.total===1?"style":"styles"} in stock`;
        pagination(data.total,data.limit);
        if(jump){report.tabIndex=-1;report.focus({preventScroll:true});form.scrollIntoView({block:"start"});}
      }
      showing=stamp;
    }catch{
      if(ticket===serial){showing="";feedback("We couldn’t confirm stock.",true);}
    }finally{
      clearTimeout(limitTimer);
      if(ticket===serial){list.removeAttribute("aria-busy");inFlight=null;}
    }
  }
  fit.onclick=e=>{
    const chip=e.target.closest("[data-size-filter]");
    if(!chip)return;
    field("size").value=chip.dataset.sizeFilter;
    render(1,"push");
    $$("button",fit).find(b=>b.dataset.sizeFilter===field("size").value)?.focus({preventScroll:true});
  };
  form.onreset=()=>setTimeout(()=>{setFilters(false);render(1,"push");},0);
  form.onsubmit=e=>{e.preventDefault();render();};
  form.oninput=e=>{
    clearTimeout(timer);
    serial++;inFlight?.abort();inFlight=null;
    timer=setTimeout(()=>render(),e.target.tagName==="SELECT"?0:260);
  };
  window.addEventListener("popstate",readLocation);
  const refresh=()=>{if(!document.hidden&&!inFlight&&!form.contains(document.activeElement)&&!pager.contains(document.activeElement))render(position,"none",false,true);};
  setInterval(refresh,60000);
  window.addEventListener("pageshow",e=>{if(e.persisted)refresh();});
  readLocation();
}
