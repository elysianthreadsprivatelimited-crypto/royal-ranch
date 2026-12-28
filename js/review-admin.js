// Owner dashboard. All reads and changes require a server-side identity check.
(() => {
  const desk = $("#moderation"), login = $("#owner-login");
  const state = $("#queue-state"), more = $("#queue-next"), list = $("#queue-list");
  const queueNote = $("#queue-note"), orderForm = $("#order-lookup");
  const lookup = $("#lookup-items"), lookupNote = $("#lookup-note");
  let next = null, queueRequest = 0, orderRequest = 0;

  function clearDesk() {
    desk.hidden = true;
    login.hidden = false;
    orderForm.reset();
    list.replaceChildren();
    lookup.replaceChildren();
    $("#demo-grid").replaceChildren();
    queueRequest++;
    orderRequest++;
  }
  async function admin(route, data) {
    try { return await reviewRequest("admin/" + route, data); }
    catch (err) {
      if ([401,403].includes(err.status) || desk.hidden) {
        clearDesk();
        $("#login-message").textContent = err.status === 401 ? "Use the ChatGPT account authorised by the boutique." :
          err.status === 403 ? "This account does not have access to Royal Ranch reviews." : "Couldn’t open the dashboard. Refresh to try again.";
        $("#review-signin").hidden = err.status !== 401;
        $("#switch-user").hidden = err.status !== 403;
      }
      throw err;
    }
  }
  function reviewRow(row) {
    const product = productById(row.product_id);
    const node = document.createElement("article");
    node.className = "buyer-comment";
    node.innerHTML = `<strong>${escapeHTML(product?.name || "Archived item")} · RR-${row.product_id}</strong>
      <small>Verified purchase · Order ending ${escapeHTML(row.suffix)} · ${new Date(row.submitted_at*1000).toLocaleDateString("en-IN")}</small>
      <span class="review-score">${"★".repeat(row.stars)}${"☆".repeat(5-row.stars)} · ${row.stars}/5</span>
      <p>${escapeHTML(row.comment)}</p>
      <div class="line-actions">
        ${row.state==="approved"?"":'<button class="btn" data-decision="approved">Approve &amp; publish</button>'}
        ${row.state==="hidden"?"":'<button class="btn outline" data-decision="hidden">Hide review</button>'}
      </div><small role="status"></small>`;
    const buttons = $$("[data-decision]",node);
    buttons.forEach(button=>button.onclick = async () => {
      buttons.forEach(b=>b.disabled=true);
      const decision = button.dataset.decision;
      try {
        await admin("decide",{id:row.id,revision:row.revision,state:decision});
        if (!node.isConnected) return;
        node.remove();
        queueNote.textContent = decision==="approved" ? "Review published." : "Review hidden.";
        if (!list.childElementCount && next) loadQueue(false);
      } catch (err) {
        $('[role="status"]',node).textContent=err.message;
        buttons.forEach(b=>b.disabled=false);
      }
    });
    return node;
  }
  async function loadQueue(reset=true) {
    const request = ++queueRequest;
    if (reset) { next = null; list.replaceChildren(); }
    more.hidden = true;
    queueNote.textContent="Loading…";
    try {
      const data = await admin("list",{state:state.value,before:next});
      if (request !== queueRequest) return;
      desk.hidden = false;
      login.hidden = true;
      data.reviews.forEach(row=>list.append(reviewRow(row)));
      next = data.next;
      more.hidden = !next;
      queueNote.textContent = list.childElementCount ? "" : "No reviews in this list.";
    } catch(err) { if (request === queueRequest) queueNote.textContent=err.message; }
  }
  more.onclick = () => loadQueue(false);
  state.onchange = $("#refresh-reviews").onclick = () => loadQueue();

  const labels = {eligible:"Ready for the buyer to review",pending:"Awaiting approval",approved:"Published",hidden:"Hidden"};
  function drawOrder(data,reference) {
    const {amount,source,lastFour,items,created} = data;
    const method = {transfer:"Manually verified payment",online:"Razorpay",cod:"Cash on delivery"}[source];
    lookup.innerHTML = `<p class="enquiry-note"><strong>${method} · ${paiseText(amount)}</strong><br>Phone ending ${lastFour} · ${new Date(created*1000).toLocaleDateString("en-IN")}<br>
      ${source==="transfer"?"Match the settled amount and payment ID to this order in Razorpay or your bank for older payments. A payment request alone cannot prove payment.":source==="cod"?"Confirm the advance and cash balance.":"Confirm the live payment is settled and has not been refunded."}</p>`;
    for (const item of items) {
      const p = productById(item.id);
      const box = document.createElement("div");
      box.className = "buyer-comment";
      box.innerHTML = `<div class="suggestion">${itemImage(p)}<strong>${escapeHTML(p.name)} × ${item.qty} · RR-${p.id}</strong></div>`;
      if (item.state==="unverified") {
        box.innerHTML += `<label class="check"><input type="checkbox">I’ve verified full payment and delivery of this piece.</label>
          <button type="button" class="btn" disabled>Enable buyer review</button>`;
        const check = $("input",box), enable = $("button",box);
        check.onchange = () => { enable.disabled=!check.checked; };
        enable.onclick = async () => {
          if (!check.checked) return;
          await loadOrder(reference,p.id);
        };
      } else {
        box.innerHTML += `<p>${labels[item.state]}</p><a class="text-link" href="${productLink(p)}" target="_blank" rel="noopener">Open product page</a>`;
      }
      lookup.append(box);
    }
  }
  async function loadOrder(reference,product) {
    const request = ++orderRequest;
    lookup.replaceChildren();
    lookupNote.textContent = "Checking order…";
    try {
      const data = product ? await admin("verify",{reference,product,confirmed:true}) : await admin("order",{reference});
      if (request !== orderRequest) return;
      lookupNote.textContent=product?"Review enabled. The buyer can now use Write a review on the product page.":"";
      drawOrder(data,reference);
    } catch(err) { if (request===orderRequest) lookupNote.textContent=err.message; }
  }
  orderForm.oninput = () => { orderRequest++; lookup.replaceChildren(); lookupNote.textContent=""; };
  orderForm.onsubmit = e => { e.preventDefault(); loadOrder(orderForm.elements.reference.value.trim()); };

  const demo = $("#demo-grid"), shuffle = $("#shuffle-samples"), group = $("#sample-group");
  function filterSamples() {
    for (const tile of demo.children) {
      tile.hidden = group.value !== "all" && !(group.value === "rated" && tile.dataset.group === "counted")
        && tile.dataset.group !== group.value;
    }
  }
  group.onchange = filterSamples;
  shuffle.onclick = async () => {
    shuffle.disabled = true;
    try {
      const data = await admin("preview",{});
      if (!data.simulated || desk.hidden) return;
      $("#demo-note").textContent = `${data.rated} simulated ratings · ${data.counted} simulated review counts · ${products.length-data.rated} unrated pieces`;
      const samples = new Map(data.samples.map(item=>[item.id,item]));
      demo.innerHTML = products.map(p=>{
        const r = samples.get(p.id);
        const score = r ? `<span class="sample-stars" aria-hidden="true">★★★★★<span style="width:${r.demoStars*20}%">★★★★★</span></span>
          <strong>${r.demoStars.toFixed(1)} / 5</strong>` : "Unrated";
        return `<article class="card" data-group="${r?.demoCount ? "counted" : r ? "rated" : "unrated"}">
          <div class="card-photo">${itemImage(p)}</div><h3>${escapeHTML(p.name)}</h3>
          ${productPriceHTML(p)}
          <small class="demo-rating"><span>Demo</span>${score}</small>
          ${r?.demoCount ? "<small>"+r.demoCount+" simulated reviews</small>" : ""}</article>`;
      }).join("");
      filterSamples();
    } catch(err) { $("#demo-note").textContent=err.message; }
    finally { shuffle.disabled=false; }
  };
  const tabs=$$("[data-tab]");
  tabs.forEach(tab=>tab.onclick=()=>{
    tabs.forEach(t=>{
      t.setAttribute("aria-pressed",String(tab===t));
      $("#" + t.dataset.tab).hidden=tab!==t;
    });
    if (tab.dataset.tab==="queue") loadQueue();
    if (tab.dataset.tab==="demo" && !demo.childElementCount && !shuffle.disabled) shuffle.click();
  });
  window.addEventListener("pagehide",clearDesk);
  window.addEventListener("pageshow",event=>{ if (event.persisted) location.reload(); });
  if (directFile) $("#login-message").textContent="Use the hosted Royal Ranch website to manage reviews.";
  else if (params.get("view") === "sample") {
    // Preserve this specific tab through sign-in. Never use a visitor-supplied redirect.
    $("#review-signin").href = "/signin-with-chatgpt?return_to=" + encodeURIComponent("/review-admin.html?view=sample");
    loadQueue().then(()=>{ if (!desk.hidden) $('[data-tab="demo"]').click(); });
  } else loadQueue();
})();
