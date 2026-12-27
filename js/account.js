// Both apps open the main browser. It owns the session, so no password or
// account cookie ever has to be copied into the native application.
(() => {
  const login=$("#client-login"), selection=$("#app-selection");
  const signOut='/signout-with-chatgpt?return_to=%2Faccount';
  const pending="royal.mobile.bag";
  const clearPending=()=>{try{ sessionStorage.removeItem(pending); }catch{}};
  const failure='<p>We could not check your account. <a class="text-link" href="account.html">Try again</a></p>';
  const deletion=location.hash==="#delete";

  // Validate all choices against the current catalogue. Ignore any incoming
  // prices. Do not replace a browser bag without the shopper's explicit action.
  function mobileBag() {
    let raw="", savedOK=false;
    try {
      if (location.hash.startsWith("#bag=")) {
        clearPending();
        raw=decodeURIComponent(location.hash.slice(5));
        if (raw.length>8192) throw Error();
        try {
          sessionStorage.setItem(pending,JSON.stringify({raw,until:Date.now()+1800000}));
          savedOK=true;
          history.replaceState(null,"",location.pathname);
        } catch {}
      } else if(!deletion) {
        const stored=JSON.parse(sessionStorage.getItem(pending)||"null");
        if(!stored || stored.until<Date.now()){clearPending();return;}
        raw=stored.raw;
        savedOK=true;
      } else return;
      const {lines,offer}=JSON.parse(raw);
      if(!Array.isArray(lines)||lines.length>16||typeof offer!=="boolean"||!canOrder(lines,products)) throw Error();
      const clean=lines.map(({id,qty,colour,size})=>({id,qty,colour,size}));
      if(new Set(clean.map(({id,colour,size})=>JSON.stringify([id,colour,size]))).size!==clean.length)throw Error();
      const code=offer?"ROYAL10":"";
      const summary=bagTotals(clean,code,products);
      selection.hidden=false;
      selection.innerHTML='<h2 id="app-heading">Your app bag</h2><p>Review today’s prices and sizes before checkout.</p>'+
        clean.map(line=>{
          const p=productById(line.id);
          return `<article class="client-line">${itemImage(p,false,line.colour)}<div>
            <strong>${escapeHTML(p.name)}</strong><small>${escapeHTML(line.size)} · ${escapeHTML(line.colour)} · Qty ${line.qty}</small>
            ${money(p.price*line.qty)}</div></article>`;
        }).join("")+
        (offer ? (summary.discount ? `<p>ROYAL10 &nbsp; −${money(summary.discount)}</p><small>Savings are capped at 30% per item.</small>` :
          "<small>These items are at their lowest eligible price. ROYAL10 gives no further discount.</small>") : "")+
        `<p><strong>Total ${money(summary.total)}</strong></p>
        <small>This will replace any bag in this browser. Your app bag stays on this device until you clear it.</small>
        <button class="btn" id="app-confirm">Use this bag &amp; check out</button>
        <button class="text-link" id="app-cancel">Discard app selection</button>
        ${savedOK?"":'<p>Browser storage is restricted. After signing in, reopen checkout in the app.</p>'}`;
      $("#app-cancel").onclick=()=>{ clearPending();location.replace("account.html"); };
      $("#app-confirm").onclick=()=>{
        if(loadCart().length && !confirm("Replace the current browser bag with these items?"))return;
        save("cart",clean);save("promo",code);save("note","");save("gift",false);
        if(JSON.stringify(loadCart())!==JSON.stringify(clean) || read("promo","")!==code ||
           read("gift",false)!==false || read("note","")!=="")return toast("Enable browser storage to continue.");
        clearPending();
        location.replace("checkout.html");
      };
    } catch {
      clearPending();
      if(!raw&&!location.hash.startsWith("#bag="))return;
      selection.hidden=false;
      selection.innerHTML='<h2 id="app-heading">Check your selection</h2><p>One or more app items could not be loaded. Your browser bag is unchanged.</p><a class="btn" href="shop.html">Shop current stock</a>';
    }
  }
  async function showAccount() {
    if(directFile){login.innerHTML='<a class="btn" href="https://royalranchluxury.shop/account">Sign in on Royal Ranch</a>';return;}
    try {
      const res=await fetch("/api/customer/orders",{cache:"no-store"});
      if(res.status===401) {
        login.innerHTML=`<h2>Customer login</h2><p>Sign in before ordering to see delivery updates here.</p>
          <a class="btn" href="/signin-with-chatgpt?return_to=%2Faccount${deletion?"%23delete":""}" target="_top">Sign in with ChatGPT</a>
          <small>You can also check out as a guest. Guest orders stay separate.</small>`;
        return;
      }
      if(!res.ok)throw Error();
      const {email,orders}=await res.json();
      if(!selection.hidden)login.before(selection);
      $("#account-intro").textContent="Signed in"+(email?" as "+email:"");
      login.innerHTML=`<h2>My orders</h2><small>ROYAL RANCH · Elysian Threads Private Limited · GSTIN 20AAICE2786L1ZG</small>
        ${orders.length?'<p>Latest signed-in orders</p>':'<p>Orders you place while signed in will appear here.</p>'}
        ${orders.map(o=>`<article><small>${new Date(o.created_at*1000).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"})} · ${escapeHTML(o.stage)}</small>
          <strong>${escapeHTML(o.firstItem)}${o.lines>1?" + "+(o.lines-1)+" more":""}</strong>
          <p>${money(o.total_paise/100)} · ${o.paid?"Payment confirmed":"Payment pending"}${o.refund?" · Refund "+escapeHTML(o.refund.toLowerCase()):""}</p>
          ${o.stage==="Delivered"?'<p>Check return eligibility below within seven days of delivery.</p>':""}
          <small>Order ${escapeHTML(o.reference)}</small><a class="text-link" href="tracking.html#${escapeHTML(o.reference)}">${o.stage==="Delivered"?"Returns &amp; receipt":"Track &amp; print "+(o.paid?"receipt":"summary")}</a>
          ${o.tracking?`<p>${escapeHTML(o.courier||"Tracking")} · ${escapeHTML(o.tracking)}</p>`:""}</article>`).join("")}
        <a class="text-link" target="_top" href="${signOut}">Sign out</a>
        <details id="delete" ${deletion?"open":""}><summary>Delete customer account</summary>
        <p>This removes your Royal Ranch order history permanently. We retain transaction records for fulfilment, disputes and legal obligations. Your ChatGPT account and device bag are separate.</p>
        <button type="button" class="text-link" id="unlink">Delete customer account</button></details>`;
      $("#unlink").onclick=async e=>{
        if(!confirm("Permanently remove your Royal Ranch account and order history?"))return;
        e.currentTarget.disabled=true;
        try{
          const result=await fetch("/api/customer/delete",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({confirm:"unlink"})});
          if(!result.ok||!(await result.json()).ok)throw Error();
          clearPending();
          login.innerHTML=`<p>Customer account deleted.</p><a class="btn" target="_top" href="${signOut}">Sign out</a>`;
        }catch { $("#unlink").disabled=false;toast("Could not delete the account. Please retry."); }
      };
    } catch { login.innerHTML=failure; }
  }
  mobileBag();
  showAccount();
  // Never restore a previous shopper's order history from the navigation cache.
  window.addEventListener("pagehide",()=>{login.replaceChildren();$("#account-intro").textContent="";});
  window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});
})();
