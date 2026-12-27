/* ROYAL RANCH · editable boutique settings
   For WhatsApp, use a number with country code, digits only (e.g. 91 followed by 10 digits).
   Until you add a WhatsApp number, visitors choose a contact themselves.
   The customer care phone number is separate. Enter 10 digits for India.
   Payment rules are in js/payments.js. The server holds the Razorpay secrets.
   Never put passwords, payment secrets or private API keys in a static site. */
const STORE = {
  whatsapp: "919973010775",
  phone: "9241916402",
  email: "elysianthreadsprivatelimited@gmail.com",
  registeredOffice: "Digwadih.10 D/O MUKUNDO SINGH 10 DIGWADIH 10 Digwadih, Dhanbad, Jharkhand 828110",
  cin: "U74101JH2024PTC022913",
  // Profile links used by navigation, contact and footer. Keep explore.html in sync.
  social: {
    Facebook: "https://www.facebook.com/profile.php?id=61587482413194",
    Instagram: "https://www.instagram.com/royal_ranch76/",
    LinkedIn: "https://www.linkedin.com/in/ayush-kumar-sharma-456253329/",
    X: "https://x.com/ElysianLimited"
  },
  offer: "5%–30% off every style"
};

// Helpers shared by every page. No server, importing or setup is needed.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const page = document.body.dataset.page;
const params = new URLSearchParams(location.search);
const money = value => "₹" + value.toLocaleString("en-IN");
const productById = id => products.find(item => item.id === Number(id));
// Use a shareable HTML page on the web. Keep the original local-file links.
const productLink = item => directFile ? "product.html?id=" + item.id : productInfo(item).path;
const categoryLink = name => name.toLowerCase() + ".html";
const categories = ["Men", "Women", "Kids", "Footwear", "Accessories"];
const unique = values => [...new Set(values)];
const escapeHTML = value => String(value).replace(/[&<>"']/g, ch => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
})[ch]);

// The browser saves item IDs and options. Look prices up from the current catalogue.
// Some browsers give each local HTML file its own storage. When previewing from
// disk, mirror product selections in this tab so they follow same-tab navigation.
// The hosted store uses localStorage alone. Never copy the delivery form here.
const previewPrefix = "royal-ranch-preview:";
const directFile = location.protocol === "file:";
function previewState() {
  if (directFile && window.name.startsWith(previewPrefix)) {
    try { return JSON.parse(window.name.slice(previewPrefix.length)) || {}; }
    catch { return {}; }
  }
  return {};
}
function read(key, fallback) {
  if (directFile) {
    const state = previewState();
    if (Object.hasOwn(state, key)) return state[key];
  }
  try {
    return JSON.parse(localStorage.getItem("royal." + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  if (directFile && key !== "note") {
    window.name = previewPrefix + JSON.stringify({...previewState(), [key]:value});
  }
  try {
    localStorage.setItem("royal." + key, JSON.stringify(value));
  } catch {
    toast("Storage is blocked. Enable browser storage to keep your selections.");
  }
}
function readList(key) {
  const list = read(key, []);
  return Array.isArray(list) ? list : [];
}
function loadCart() {
  return readList("cart").filter(line => {
    const p = productById(line?.id);
    return p && p.colours.includes(line.colour) && p.sizes.includes(line.size)
      && Number.isInteger(line.qty) && line.qty > 0 && line.qty <= 99;
  });
}
let cart = loadCart();
let saved = readList("wishlist").filter(id => productById(id));
let recent = readList("recent").filter(id => productById(id));
let promo = read("promo", "");
let gift = read("gift", false) === true;
let giftNote = "";

// Inline line icons scale cleanly on phones and work off-line.
const symbols = {
  house:'<path d="M3 10 12 3l9 7v11h-7v-7h-4v7H3Z"/>',
  grid:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  facebook:'<path fill="currentColor" stroke="none" d="M14 22v-9h3.1l.5-3.6H14V7.1c0-1 .4-1.8 1.9-1.8H18V2.1L15 2c-3.2 0-5 1.9-5 5.1v2.3H7V13h3v9z"/>',
  instagram:'<rect x="2.5" y="2.5" width="19" height="19" rx="5.5" stroke-width="2"/><circle cx="12" cy="12" r="4.5" stroke-width="2"/><circle cx="17.7" cy="6.3" r="1.25" stroke="none" fill="currentColor"/>',
  linkedin:'<g fill="currentColor" stroke="none"><circle cx="4.5" cy="4.5" r="2.25"/><path d="M2.5 8.5h4v13h-4zM9 8.5h3.9v1.8A4.4 4.4 0 0 1 17 8.2c3.8 0 4.8 2.4 4.8 6.1v7.2h-4.1v-6.7c0-1.8-.3-3.2-2.2-3.2-2 0-2.4 1.6-2.4 3.2v6.7H9z"/></g>',
  x:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M2 2.5h6.1l5.2 7 6-7h2.4L14.4 11l7.7 10.5H16l-5.6-7.7-6.6 7.7H1.4l7.9-9.2ZM5.5 4.2l11.4 15.6h1.8L7.3 4.2Z"/>',
  menu:'<path d="M2 5h20M2 12h20M2 19h20"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.7"/><path d="m16.2 16.2 5.4 5.4"/>',
  person:'<circle cx="12" cy="7.5" r="4"/><path d="M4 21a8 7.5 0 0 1 16 0"/>',
  heart:'<path d="M12 21 3.6 12.6C-2.4 5.6 6.6.1 12 6.4c5.4-6.3 14.4-.8 8.4 6.2Z"/>',
  bag:'<path d="M4.5 7.5h15l1 14h-17l1-14Z"/><path d="M8.4 9V6a3.6 3.6 0 0 1 7.2 0v3"/>',
  chat:'<path d="M20.7 15.8a9.5 9.5 0 1 0-17 0L2 22l6.4-1.9a9.5 9.5 0 0 0 12.3-4.3Z"/><path d="M7.8 10h8M7.8 14H13"/>',
  whatsapp:'<path d="M21.7 11.8a9.7 9.7 0 0 1-14.4 8.5L2 21.8l1.5-5.1a9.7 9.7 0 1 1 18.2-4.9Z"/><path fill="currentColor" stroke="none" d="M8.3 6.6q.9-.3 1.2.3l1 2.5q.2.5-.6 1.3l-.5.6q1 2.1 3.9 3.3l1.1-1.3q.3-.4.8-.2l2.4 1.1q.5.2.3 1.1c-.2 1.3-1.6 2.2-3.2 2-3.6-.5-7.4-4.5-8.1-7.2-.5-1.9.7-3.2 1.7-3.5Z"/>',
  filter:'<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
  gift:'<path d="M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C2 9 5 0 9 4q2 2 3 5c10 0 7-9 3-5q-2 2-3 5"/>',
  gem:'<path d="m2 9 5-6h10l5 6-10 12ZM2 9h20M12 21 8 9l4-6 4 6-4 12"/>',
  zoom:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
  qr:'<path d="M2 2h7v7H2zM15 2h7v7h-7zM2 15h7v7H2zm12 0h3v3h5m-8 3h2m5 0h1m-1-8h1"/>'
};
function icon(key) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${symbols[key]}</svg>`;
}
let toastTimer;
function toast(text) {
  const notice = $("#notice");
  notice.textContent = text;
  notice.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => notice.classList.remove("visible"), 3100);
}

// A WhatsApp link prepares a draft. Customers still decide whether to send it.
function waLink(message) {
  const number = STORE.whatsapp.replace(/\D/g, "");
  return "https://wa.me/" + number + "?text=" + encodeURIComponent(message);
}
function openWhatsApp(message, form) {
  const url = waLink(message);
  // Also leave the message available for copying or reopening if a pop-up is blocked.
  let draft = $(".draft", form);
  if (!draft) {
    draft = document.createElement("div");
    draft.className = "panel draft";
    form.append(draft);
  }
  draft.innerHTML = `<p>Your draft is ready. Send it in WhatsApp to continue.</p>
    <a class="text-link" href="${url}" target="_blank" rel="noopener noreferrer">Open WhatsApp again</a>
    <details><summary>View or copy message</summary><pre></pre></details>`;
  $("pre", draft).textContent = message;
  window.open(url, "_blank", "noopener,noreferrer");
}
function modal(title, content, style = "") {
  const dialog = $("#dialog");
  dialog.className = style;
  dialog.setAttribute("aria-label", title);
  dialog.innerHTML = `<div class="row"><h2>${title}</h2>
    <button class="icon-btn" aria-label="Close" data-close>${icon("close")}</button></div>${content}`;
  dialog.showModal();
  $("[data-close]", dialog).onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  };
}
function logo() {
  return `<a class="logo" href="index.html" aria-label="Royal Ranch home"><img src="images/royal-ranch-logo.svg" width="736" height="390" alt="Royal Ranch gold winged monogram and wordmark"></a>`;
}
// These four destinations and their exact profile addresses also work on Explore without scripts.
function socialLinks() {
  return Object.entries(STORE.social).map(([name,url])=>
    `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(name)} (opens in a new tab)">${icon(name.toLowerCase())}${escapeHTML(name)}</a>`
  ).join("");
}
function storeAccess() {
  return `<a href="account.html">My Account</a><a href="admin.html">Admin login</a>
    <a href="investors.html">Investors</a><a href="franchise.html">Franchise</a>
    <a href="admin.html#staff">Staff login</a><a href="admin.html#portal">Partner portal</a>`;
}
function businessLinks() {
  return `<div class="business-links">
    <a href="investors.html">
      <strong>Investors</strong>
      <small>Company profile and investor terms</small>
    </a>
    <a href="franchise.html">
      <strong>Franchise</strong>
      <small>Enquire about opening a boutique</small>
    </a>
  </div>`;
}
function navigation() {
  const links = [["Home","index.html"],["Shop","shop.html"],["Winter","winter.html"],["Summer","summer.html"],...categories.map(c => [c,categoryLink(c)])];
  let current = page === "index" ? "Home" : "";
  if (page === "shop") current = params.get("category") || document.body.dataset.category || "Shop";
  current = seasons[document.body.dataset.season]?.name || current;
  const explore=`<a href="explore.html"${page==="explore"?' aria-current="page"':""}>Explore</a>`;
  const menu = links.map(([text, url]) => `<a href="${url}" ${current === text ? 'aria-current="page"' : ""}>${text}</a>`).join("");
  $("#masthead").innerHTML = `
    <div class="announcement"><a href="shop.html">${escapeHTML(STORE.offer)}</a></div>
    <div class="bar">
      <div class="mobile-tools">
        <button class="icon-btn" id="menu" aria-label="Open menu">${icon("menu")}</button>
        <button class="icon-btn search-trigger" aria-label="Search">${icon("search")}</button>
      </div>
      ${logo()}
      <nav class="desktop-menu" aria-label="Main navigation">${menu}${explore}</nav>
      <div class="actions">
        <button class="icon-btn search-trigger desktop" aria-label="Search">${icon("search")}</button>
        <a class="icon-btn desktop" href="account.html" aria-label="My account">${icon("person")}</a>
        <a class="icon-btn" href="wishlist.html" aria-label="Wishlist">${icon("heart")}<span id="saved-count" hidden></span></a>
        <a class="icon-btn" href="cart.html" id="bag-link" aria-label="Shopping bag">${icon("bag")}<span id="bag-count">0</span></a>
      </div>
    </div>`;
  $("#menu").onclick = () => modal("Royal Ranch", `
    <nav class="drawer-explore" aria-label="Explore">
      <h3>${explore}</h3><div class="drawer-grid">${storeAccess()}</div>
    </nav>
    <nav class="drawer-links drawer-grid" aria-label="Shop and services">${menu}
      <a href="shop.html?collection=New+Arrivals">New Arrivals</a><a href="women.html?view=selection">Women’s selection</a>
      <a href="lookbook.html">Collections</a><a href="about.html">About Us</a><a href="contact.html">Contact Us</a>
    </nav>
    <nav class="drawer-social" aria-label="Social"><h3>Social</h3><div class="social-grid">${socialLinks()}</div></nav>`, "drawer");
  $$(".search-trigger").forEach(button => button.onclick = showSearch);
}
// Local shopping assistant. Queries stay in the open dialog, never in analytics.
// Escaped product names and fixed site paths are the only links in replies.
function shopAnswer(query, item = null) {
  const q=query.trim().toLowerCase();
  const link=(url,label)=>`<a href="${escapeHTML(url)}">${escapeHTML(label)}</a>`;
  if (/\b(pin|otp|password|cvv)\b|\d{9,}/.test(q))return "Please leave out personal and banking details. We never need a PIN, OTP or card number here.";
  if (item && /^(this item|this product|price|what is the price|description|colou?rs?|sizes?|what sizes are available)\??$/.test(q)) {
    return `<strong>${escapeHTML(item.name)} · ${money(item.price)}</strong><br>${escapeHTML(item.description)}<br>Colours · ${escapeHTML(item.colours.join(", "))}<br>Sizes · ${escapeHTML(item.sizes.join(", "))}<br>Select a size and colour on the page to see current stock.`;
  }
  if (/\b(staff|admin)\b/.test(q))return /\bstaff\b/.test(q)
    ? "Staff need approval from the store owner. "+link("admin.html#staff","Staff login")
    : "Use your authorised account to manage the store. "+link("admin.html","Admin login");
  if (/\binvestors?\b/.test(q))return link("investors.html","Investor information and enquiries");
  if (/\bfranchise\b/.test(q))return link("franchise.html","Franchise terms, documents and enquiries");
  if (/\b(account|login|sign in)\b/.test(q))return link("account.html","My Account")+" lets you check your orders and delivery updates.";
  if (/\b(return\w*|refund\w*|exchange\w*)\b/.test(q))return "Easy returns are available within 7 days of delivery for every item. We do not offer exchanges. "+link("contact.html?topic=delivery","Start a return");
  if (/\b(cod|pay on delivery|cash on delivery)\b/.test(q))return "Pay on Delivery is unavailable for all items. Pay in full at checkout before dispatch.";
  if (/\b(payment\w*|pay|upi|cards?|net ?banking|razorpay|debited)\b/.test(q))return "Save your order reference before paying. Razorpay shows eligible methods on its payment page. For manual payments, send the payment ID or UTR to customer care for verification. If debited, contact us before trying again. "+link("faq.html#payments","Payment help");
  if (/\b(offers?|discount\w*|coupons?|royal10)\b/.test(q))return "Every style is 5% to 30% off. Enter ROYAL10 in your bag for up to 10% extra. Total savings are capped at 30% per item. "+link("cart.html","Open bag");
  if (/\b(track\w*|order\w*|deliver\w*|ship\w*)\b/.test(q))return "Sign in to see your orders, or use your order reference to ask the team. "+link("account.html","My Account")+" · "+link("tracking.html","Track an order");
  if (/\b(siz\w*|fit|measure\w*)\b/.test(q))return "Select a size and colour on the product page to check stock. "+link("size-guide.html","See the size guide");
  if (/\b(social|facebook|instagram|linkedin|twitter|x)\b/.test(q))return "Find us on Facebook, Instagram, LinkedIn and X. "+link("explore.html#profiles-title","Social profiles");
  if (/\b(stock|availability)\b/.test(q))return "Choose a size and colour on any product page. We confirm availability again at checkout. "+link("shop.html","Find a style");
  const term=q.replace(/^(show me|show|find|search for|search|i want|i need|do you have)\s+/,"").replace(/[?!]+$/,"").trim();
  if(term.length>=2) {
    const hits=products.filter(p=>matchesSearch(p,term));
    if (hits.length) return "You might like"+hits.slice(0,3).map(p=>`<br>${link(productLink(p),p.name)} · ${money(p.price)}`).join("")+
      (hits.length>3?"<br>"+link("shop.html?q="+encodeURIComponent(term),"See all "+hits.length+" matches"):"");
  }
  return "Try a product name, colour or stock code, or ask about sizing, delivery or returns. For personal assistance, choose WhatsApp below.";
}
function shoppingChat() {
  const item=page==="product" && productById(document.body.dataset.productId ?? params.get("id") ?? 1);
  const topics=[item?"This item":"Winter","Discounts","Size guide","Payment","Returns","Track order"];
  modal("Ask Royal Ranch",`<p><small>Automated shopping help · This chat stays on your device. Leave out private details.</small></p>
    <div class="help-log" role="log" aria-label="Conversation"><p>${item?"What would you like to know about the "+escapeHTML(item.name)+"?":"What can I help you find?"}</p></div>
    <div class="help-choices">${topics.map(t=>`<button type="button">${t}</button>`).join("")}</div>
    <form id="help-form" class="inline"><input aria-label="Your question" type="text" autocomplete="off" maxlength="120" placeholder="Try “navy jacket”" required><button class="btn">Send</button></form>
    <a class="text-link" target="_blank" rel="noopener noreferrer" href="${waLink(item?"Hello Royal Ranch, I have a question about "+item.name+" (RR-"+item.id+").":"Hello Royal Ranch, I’d like personal shopping help.")}">Talk to a person on WhatsApp</a>`,"shopping-chat");
  const log=$(".help-log"), input=$("#help-form input");
  function reply(query) {
    if(!query.trim())return;
    const question=document.createElement("p"), answer=document.createElement("p");
    question.className="asked";
    question.textContent=query;
    answer.innerHTML=shopAnswer(query,item);
    log.append(question,answer);
    while(log.children.length>21)log.firstElementChild.remove();
    log.scrollTop=log.scrollHeight;
    input.value="";
  }
  $("#help-form").onsubmit=e=>{e.preventDefault();reply(input.value);};
  $$(".help-choices button").forEach(b=>b.onclick=()=>reply(b.textContent));
}

function showSearch() {
  modal("Search", `<form class="inline" action="shop.html">
    <input name="q" type="search" aria-label="Find a product" placeholder="Try saree, gold or loafers" required maxlength="100">
    <button class="btn" aria-label="Submit search">${icon("search")}</button></form><div id="suggestions"></div>`);
  const input = $("#dialog input");
  // Set the URL explicitly so the query is preserved even when opened from disk.
  input.form.onsubmit = event => {
    event.preventDefault();
    location.href = "shop.html?q=" + encodeURIComponent(input.value.trim());
  };
  input.focus();
  input.oninput = () => {
    const hits = products.filter(p => matchesSearch(p, input.value)).slice(0,4);
    $("#suggestions").innerHTML = hits.map(p => `<a class="suggestion" href="${productLink(p)}">
        ${itemImage(p)}<span>${p.name}<small>${productPriceHTML(p)}</small></span></a>`).join("") || "<p>No matching pieces. Try another name or colour.</p>";
  };
  input.oninput();
}
// Show the local number but include India's country code when dialling.
function phoneLink(label = "") {
  if (!STORE.phone) return "";
  const number = /^\d{10}$/.test(STORE.phone) ? "+91" + STORE.phone : STORE.phone;
  return `<a href="tel:${escapeHTML(number)}">${escapeHTML(label + STORE.phone)}</a>`;
}
function emailLink(label = "") {
  if (!STORE.email) return "";
  const address = escapeHTML(STORE.email);
  // Let narrow screens wrap the address before the domain.
  return `<a href="mailto:${address}">${escapeHTML(label)}<span>${address.replace("@", "<wbr>@")}</span></a>`;
}
function footer() {
  $("#footer").innerHTML = `<div class="wrap footer-grid">
    <div>${logo()}<p>Luxury fashion for the whole family.</p>
      <nav class="footer-shop" aria-label="Shop">
        <a href="shop.html">Shop All</a><a href="shop.html?collection=New+Arrivals">New Arrivals</a><a href="women.html?view=selection">Women’s selection</a>
        <a href="winter.html">Winter Collection</a><a href="summer.html">Summer Collection</a>
        <a href="lookbook.html">Lookbook</a><a href="about.html">About Us</a>
      </nav>
    </div>
    <nav aria-label="Explore"><h3><a href="explore.html">Explore</a></h3>
      <a href="account.html">My Account</a><a href="admin.html">Admin login</a>
      <a href="admin.html#staff">Staff login</a><a href="admin.html#portal">Partner portal</a>
      ${businessLinks()}
    </nav>
    <div id="client-care"><h3>Client care</h3><a href="contact.html">Contact Us</a>
      <a href="contact.html?topic=appointment">Private Appointments</a><a href="size-guide.html">Size Guide</a>
      <a href="tracking.html">Track an Order</a><a href="faq.html">FAQ</a>
      <a class="iphone-help" href="iphone.html">Add to iPhone Home Screen</a>
      <nav id="social" aria-labelledby="social-heading">
        <h4 id="social-heading">Social</h4>
        ${socialLinks()}
      </nav>
    </div>
    <div id="stay-in-touch"><h3>Stay in touch</h3>
      ${phoneLink("Customer Care: ")}
      ${emailLink("Email ID: ")}
      <div class="office-details">
        <strong>Registered Office Address</strong>
        <address>${escapeHTML(STORE.registeredOffice)}</address>
        <div><strong>CIN:</strong> ${escapeHTML(STORE.cin)}</div>
      </div>
      <p>Marketed by Elysian Threads Private Limited</p>
      <p>Join the mailing list via WhatsApp for new collections and private previews.</p>
      <form id="newsletter" class="inline"><input type="email" name="email" autocomplete="email" aria-label="Email for collection updates" placeholder="Email address" required maxlength="150"><button>Join</button></form>
    </div>
    </div><div class="wrap legal"><span>© ${new Date().getFullYear()} Royal Ranch</span>
      <a href="shipping.html">Shipping</a><a href="returns.html">Returns &amp; Refunds</a><a href="privacy.html">Privacy</a><a href="terms.html">Terms &amp; Conditions</a></div>
    <a class="floating" target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" href="${waLink("Hello Royal Ranch, I’d like help with the collection.")}">${icon("whatsapp")}</a>
    <button type="button" class="shop-help" aria-label="Ask Royal Ranch" aria-haspopup="dialog">${icon("chat")} Ask Royal Ranch</button>
    <dialog id="dialog"></dialog><div id="notice" role="status"></div>`;
  $(".shop-help").onclick = shoppingChat;
  $("#newsletter").onsubmit = e => {
    e.preventDefault();
    openWhatsApp("Please subscribe " + e.target.elements.email.value.trim() + " to Royal Ranch collection emails.", e.target);
  };
}
// Installed web apps have no regular browser toolbar. Only the standalone
// window gets this navigation. The existing store controls remain available.
function homeScreenNavigation() {
  const installed = window.navigator?.standalone === true ||
    window.matchMedia?.("(display-mode: standalone)").matches;
  if (!installed || directFile) return;
  const tabs = [
    ["index","Home","house"],["shop","Shop","grid"],["wishlist","Saved","heart"],
    ["cart","Bag","bag"],["account","Account","person"]
  ];
  const current = page === "product" ? "shop" : page;
  const nav = document.createElement("nav");
  nav.className = "rr-tabs";
  nav.setAttribute("aria-label", "App navigation");
  nav.innerHTML = tabs.map(([route,title,art]) =>
    `<a href="${route}.html" ${current===route?'aria-current="page"':""}>${icon(art)}${title}</a>`
  ).join("");
  document.body.classList.add("rr-app");
  document.body.append(nav);
}
function updateBadges() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  $("#bag-count").textContent = count;
  $("#bag-link").setAttribute("aria-label", "Shopping bag, " + count + " items");
  $("#saved-count").hidden = !saved.length;
  $("#saved-count").textContent = saved.length;
}


// Ratings come only from approved purchases on this store's server.
const verifiedRatings = new Map();
async function reviewRequest(route, body) {
  const res = await fetch("/api/reviews/" + route, {
    method:body ? "POST" : "GET", cache:"no-store", credentials:"same-origin",
    headers:body ? {"Content-Type":"application/json"} : {},
    body:body ? JSON.stringify(body) : undefined
  });
  let data;
  try { data = await res.json(); } catch { throw Error("Reviews are unavailable. Please try again later."); }
  if (!res.ok) {
    const error = Error(data.error || "Reviews are unavailable. Please try again later.");
    error.status = res.status;
    throw error;
  }
  return data;
}
function ratingMarkup(id) {
  const rating = verifiedRatings.get(id);
  if (!rating) return "";
  const {average,count} = rating;
  return `<span class="rating-strip"><span aria-hidden="true">★</span> ${average.toFixed(1)}<span class="sr-only"> out of 5</span> · ${count} verified ${count===1?"review":"reviews"}</span>`;
}
async function loadRatings() {
  if (directFile || !["shop","index","product","wishlist","account"].includes(page)) return;
  try {
    const {ratings} = await reviewRequest("summary");
    verifiedRatings.clear();
    for (const row of ratings) verifiedRatings.set(row.product_id,row);
    $$("[data-rating]").forEach(el => { el.innerHTML = ratingMarkup(Number(el.dataset.rating)); });
    const link = $("#rating-jump");
    if (link) link.hidden = !link.textContent;
  } catch {
    // A review outage must never block browsing or purchases.
  }
}
function reviewSection(p) {
  if (!productInfo(p).verified) return "";
  const online = directFile ? new URL(productInfo(p).url).href : "";
  const choices = [1,2,3,4,5].map(n=>`<label><input required type="radio" name="stars" value="${n}" aria-label="${n} ${n===1?"star":"stars"}"><span aria-hidden="true">★</span></label>`).join("");
  return `<section class="buyer-reviews" id="buyer-reviews" aria-labelledby="reviews-title">
    <div><p class="eyebrow">Verified purchases</p><h2 id="reviews-title" tabindex="-1">Customer reviews</h2>
      <div data-rating="${p.id}">${ratingMarkup(p.id)}</div>
      <p class="review-intro">Bought this piece? You can review it once the boutique confirms payment and delivery.</p>
      ${directFile ? `<a class="btn" href="${online}">Open the live product</a>` : `<button class="btn" id="write-review" type="button">Write a review</button>`}
    </div>
    <div>
      <div id="review-list" aria-live="polite"></div>
      <p id="review-load-status" role="status">${directFile ? "Visit the live shop to see verified reviews." : "Loading reviews…"}</p>
      <button class="text-link plain" type="button" id="review-next" hidden>More reviews</button>
    </div>
    <template id="review-template">
      <form class="stack" id="review-form" autocomplete="off">
        <strong>${escapeHTML(p.name)}</strong>
        <fieldset><legend>Your rating</legend>
          <div class="review-stars">${choices}<output id="chosen-stars" aria-live="polite"></output></div>
        </fieldset>
        <label>Review<textarea required name="comment" minlength="5" maxlength="1000" rows="4" placeholder="How did it fit? What did you like or dislike?"></textarea></label>
        <small>Leave out personal details, order numbers and links. Your comment and stars will be public if approved.</small>
        <label>Order reference<input name="reference" maxlength="38" autocapitalize="off" spellcheck="false" required placeholder="Reference from checkout"></label>
        <label>Phone used at checkout<input type="tel" name="phone" required maxlength="20" autocomplete="tel"></label>
        <small>We use these two details privately to check your purchase. <a href="privacy.html#reviews">Review privacy</a></small>
        <label class="check"><input type="checkbox" name="consent" required>I bought this item and agree to anonymous publication of my rating and comment.</label>
        <button class="btn" type="submit">Submit for approval</button>
        <p class="review-feedback" role="status" tabindex="-1"></p>
      </form>
    </template>
  </section>`;
}
function productReviews(id) {
  if (!$("#write-review")) return;
  const next = $("#review-next"), status = $("#review-load-status"), list = $("#review-list");
  let cursor = null;
  async function load() {
    next.disabled = true;
    try {
      const data = await reviewRequest("list?product=" + id + (cursor ? "&before=" + cursor : ""));
      list.insertAdjacentHTML("beforeend",data.reviews.map(r=>`<article class="buyer-comment">
        <strong>Verified purchase</strong><span class="review-score" aria-label="${r.stars} out of 5 stars">${"★".repeat(r.stars)}${"☆".repeat(5-r.stars)}</span>
        <p>${escapeHTML(r.comment)}</p></article>`).join(""));
      status.textContent = list.childElementCount ? "" : "No verified reviews yet.";
      cursor = data.next;
      next.hidden = !cursor;
      next.textContent = "More reviews";
    } catch {
      status.textContent = "Reviews couldn’t load. Please try again.";
      next.hidden = false;
      next.textContent = "Retry";
    } finally { next.disabled = false; }
  }
  next.onclick = load;
  load();
  $("#rating-jump").onclick = () => $("#reviews-title").focus();
  $("#write-review").onclick = () => {
    modal("Write a review",$("#review-template").innerHTML,"review-dialog");
    const form = $("#review-form"), fields = form.elements;
    const feedback = $(".review-feedback",form), send = $("button[type=submit]",form);
    form.onchange = () => {
      const value = Number(fields.stars.value);
      $("#chosen-stars",form).textContent = value ? value + " / 5" : "";
      $$(".review-stars input",form).forEach(input=>input.nextElementSibling.classList.toggle("lit",Number(input.value)<=value));
    };
    form.onsubmit = async event => {
      event.preventDefault();
      if (send.disabled) return;
      send.disabled = true;
      feedback.textContent = "Checking your purchase…";
      try {
        await reviewRequest("submit", {product:id, stars:Number(fields.stars.value),
          comment:fields.comment.value.trim(), reference:fields.reference.value.trim(),
          phone:fields.phone.value.trim(), consent:fields.consent.checked});
        if (!form.isConnected) return;
        form.reset();
        form.innerHTML = '<p role="status" tabindex="-1">Thank you. Your review is awaiting approval. It will stay private until the boutique publishes it.</p><button class="btn" type="button">Done</button>';
        $("button",form).onclick = () => $("#dialog").close();
        $("p",form).focus();
      } catch (error) {
        feedback.textContent = error.message;
        send.disabled = false;
        feedback.focus();
      }
    };
  };
}

// Product tiles and wishlist
// Interactive garment previews. The coordinates follow the fabric on each
// original illustration (100 x 100). Cut-outs keep the background and trim visible.
const garmentPanels = {
  1:["d", "M43 28L54 34 63 28 82 38 90 73 81 100H24L7 74 20 36Z M24 62L20 72 25 82Z M76 62L76 83 80 73Z", 274, 344],
  2:["l", "M41 16L59 16 66 24 83 88 94 96 32 96 39 68 36 43 52 42 33 36 38 19Z", 274, 344],
  5:["l", "M40 23L47 19 56 20 67 25 65 48 67 72 32 73 35 47 31 32 34 24Z", 274, 344],
  6:["d", "M43 29L58 64 67 32 78 40 78 73 90 89 84 100 33 100 24 90 12 72 25 33Z M32 56L26 68 34 83 37 69Z", 274, 344],
  7:["d", "M26 38L40 32 43 25 58 26 63 31 78 34 75 52 80 94 53 98 25 94 30 74Z", 274, 344],
  8:["d", "M41 22L56 27 63 17 70 21 82 68 99 94 74 99 23 98 3 94 41 38 47 46 55 47 61 38 42 37Z", 274, 344],
  11:["m", "M42 22L56 19 65 23 75 62 90 94 54 98 16 96 37 43 54 52 61 44 36 38Z", 274, 344],
  12:["l", "M39 29L36 71 31 90 23 98 13 94 5 73 15 39Z M56 29L80 37 95 71 82 98 69 92 61 74Z", 274, 344],
  13:["d", "M39 26L50 30 57 26 80 34 92 70 65 89 55 81 75 69 71 58 73 76 60 80 37 80 26 74 29 59 24 71 35 79 30 86 10 73 20 40Z M28 84L43 95 59 91 73 82 78 100H23Z", 274, 344],
  14:["d", "M37 19L46 24 55 23 64 18 70 39 98 94 75 98 15 98 1 94 31 43 44 45 52 51 57 45 68 37 61 34 51 42 43 41 35 35Z", 274, 344],
  17:["d", "M43 21L52 21 65 25 71 42 64 53 60 52 60 32 55 57 36 56 37 33 32 50 26 39 33 25Z", 274, 344],
  18:["l", "M32 34L37 47 53 53 76 43 69 63 38 64 28 100H2L21 41Z M33 100L39 75 69 75 82 99 59 98 71 87 66 82 53 98Z", 274, 344],
  19:["d", "M40 27L52 65 64 28 85 36 96 73 72 87 68 77 82 70 75 54 74 73 50 72 50 84 76 88 80 100 30 100 27 59 24 79 21 97 10 76 20 37Z", 274, 344],
  20:["m", "M41 18L58 18 70 35 66 39 93 96 61 99 16 96 39 41 48 45 55 42 65 38 65 33 53 38 45 38 33 34Z", 274, 344],
  23:["d", "M40 20L60 19 68 33 87 92 61 98 15 96 40 43 49 51 58 46 63 41 56 39 51 43 42 41 33 36Z", 274, 344],
  24:["d", "M37 26L54 31 61 26 82 35 91 73 69 87 62 79 75 68 71 54 74 77 40 80 28 71 29 60 24 68 40 80 35 89 30 100 22 100 23 82 9 71 21 36Z M57 94L72 84 78 100H40Z", 274, 344],
  25:["l", "M42 26L49 39 56 27 80 39 90 72 84 80 77 78 75 60 81 100 27 100 32 57 26 84 17 81 14 54 22 40Z", 274, 344],
  26:["d", "M38 23L56 18 66 22 72 47 81 86 92 97 34 97 38 71 34 46 44 38 56 36 54 32 30 34Z", 274, 344],
  29:["l", "M44 19L59 20 67 27 71 55 64 56 62 49 65 74 37 75 38 47 38 56 33 55 34 27Z", 274, 344],
  30:["m", "M30 50L42 48 53 54 71 36 80 34 90 55 95 100 24 100 25 80 35 66Z M48 84L54 74 69 70 72 76 60 80Z", 274, 344],
  31:["m", "M43 27L52 31 60 28 80 38 89 77 78 91 71 81 69 63 69 79 54 83 35 78 31 65 28 73 44 80 38 91 11 80 20 38Z M27 89L60 98 76 94 80 100H24Z", 274, 344],
  32:["l", "M42 23L49 35 57 24 70 39 83 94 63 97 55 82 28 80 35 49 43 48 48 46 43 39 33 35Z", 274, 344],
  35:["l", "M40 20L55 20 65 24 73 53 95 94 55 98 11 96 38 45 50 54 59 46 64 40 53 44 38 40Z", 274, 344],
  36:["d", "M39 26L50 39 57 26 79 37 94 63 89 79 80 77 76 55 77 97 23 100 21 83 26 55 20 77 6 75 14 40Z", 274, 344],
  37:["d", "M41 27L57 71 65 28 83 35 90 68 87 96 75 90 76 62 71 77 81 100H22L26 79 24 59 21 76 29 89 22 100 8 77 18 37Z", 274, 344],
  38:["m", "M44 17L56 17 68 32 74 48 98 96 65 99 2 96 30 39 43 42 51 47 62 40 57 37 47 39 38 34Z", 274, 344],
  41:["d", "M38 21L51 38 57 21 65 26 71 41 64 50 58 53 61 33 56 52 37 52 36 34 32 50 27 40 33 25Z", 274, 344],
  42:["l", "M35 41L51 48 68 46 70 64 82 100 27 100 33 76 37 59 31 50Z", 274, 344],
  43:["d", "M40 28L47 42 54 29 72 36 84 49 96 76 89 83 76 74 73 61 78 93 74 99 26 99 26 79 21 73 17 82 10 79 16 42Z", 274, 344],
  44:["d", "M43 25L52 27 61 21 70 48 81 78 98 95 50 96 47 74 40 97 12 96 34 74 41 39 36 28Z", 274, 344],
  47:["l", "M40 20L62 21 68 36 64 47 89 96 55 99 14 96 36 39 45 44 53 50 60 43 51 42 42 40 32 34Z", 274, 344],
  48:["d", "M35 29L48 73 64 28 86 36 96 71 88 95 72 100 79 72 76 57 76 82 79 100H18L20 54 14 92 14 60 19 37Z", 274, 344],
  49:["l", "M39 28L53 31 64 29 80 39 85 78 78 88 77 100 20 100 17 88 7 74 20 40Z", 274, 344],
  50:["m", "M40 23L51 29 63 20 68 30 82 81 91 96 34 97 40 66 37 51 45 41 56 40 52 36 31 35 33 24Z", 274, 344],
  53:["m", "M38 25L48 21 57 24 65 26 64 59 36 59Z", 274, 344],
  54:["l", "M39 33L57 56 62 30 79 37 91 71 83 99 57 100 75 86 73 79 55 77 39 73 38 100H9L11 70 21 39Z", 274, 344],
  55:["d", "M40 27L50 63 60 29 85 42 96 74 82 74 78 59 77 86 83 100 23 100 25 57 20 79 5 77 13 41Z", 274, 344],
  56:["l", "M42 20L47 27 58 21 65 36 69 52 94 95 58 98 8 95 38 43 52 48 59 41 54 36 43 38 36 34Z", 274, 344],
  59:["l", "M44 21L58 21 67 41 79 65 92 95 51 98 14 95 36 45 46 48 57 45 63 41 58 38 50 42 41 41Z", 274, 344],
  60:["l", "M40 31L54 37 61 30 82 42 87 77 75 78 74 62 72 84 81 100 22 100 23 83 24 65 21 78 9 75 16 42Z", 274, 344],
  61:["m", "M41 23L53 30 60 23 81 39 89 67 84 76 77 75 75 57 78 99 26 99 29 55 23 76 17 76 14 57 22 37Z", 274, 344],
  62:["l", "M43 20L55 22 59 38 63 44 56 75 39 77 41 39 46 34 42 30Z", 274, 344],
  65:["d", "M42 20L51 22 58 18 68 26 70 45 63 52 67 71 34 72 36 47 30 42 34 25Z", 274, 344],
  66:["d", "M34 34L40 40 64 39 70 27 82 31 99 98 13 100 31 67 18 63 26 36Z M38 55L46 57 61 50 70 55 59 68 50 78 33 67Z", 274, 344],
  67:["l", "M39 29L50 52 59 30 83 38 95 73 88 91 77 93 75 76 81 100 23 100 23 92 18 92 11 74 19 40Z", 274, 344],
  68:["m", "M39 23L48 29 58 19 68 30 84 81 96 97 27 97 32 47 54 33 49 30 28 34 33 24Z", 274, 344],
  71:["d", "M43 22L56 21 69 36 72 55 89 94 48 99 17 97 37 45 52 52 62 46 62 40 51 45 39 41 34 37Z", 274, 344],
  72:["m", "M28 36L40 32 45 25 57 29 61 30 81 35 77 54 82 95 51 99 25 97 28 78 33 55Z", 274, 344],
  73:["m", "M37 29L51 36 57 29 83 40 94 67 88 78 79 64 82 94 86 100 29 100 32 79 28 61 28 78 18 77 15 63 21 40Z M30 74L51 83 79 70 78 77 51 94 30 88Z", 274, 344],
  74:["d", "M38 22L51 30 63 19 68 21 82 78 94 96 31 97 38 67 33 46 50 39 55 34 50 33 29 34 33 22Z", 274, 344],
  77:["l", "M41 23L52 25 60 22 68 31 72 55 66 55 63 42 65 73 37 74 37 47 34 55 30 55 34 30Z", 274, 344],
  78:["d", "M36 32L40 53 51 59 77 29 88 56 96 100H28L32 86 45 99 50 89 31 70Z M48 80L61 62 72 61 69 73Z", 274, 344],
  79:["d", "M22 34L39 29 43 25 58 29 77 34 72 51 79 94 53 99 25 95 29 75Z", 274, 344],
  80:["m", "M40 21L53 22 62 20 72 44 85 89 99 96 63 96 61 82 31 82 38 42 52 50 57 41 44 38 33 35Z", 274, 344],
  83:["m", "M40 23L60 22 67 37 70 51 89 96 55 99 18 96 37 44 50 50 62 43 58 39 51 45 39 41Z", 274, 344],
  84:["d", "M39 26L51 34 62 25 82 34 87 71 73 95 76 100H21L9 72 20 38Z", 274, 344],
  85:["d", "M40 30L51 34 62 29 80 39 94 75 74 86 80 99 18 99 9 74 19 39Z M46 80L63 78 75 85 53 93Z", 274, 344],
  86:["l", "M43 24L50 26 58 22 65 43 94 96 54 99 10 96 38 44 50 52 63 41 57 39 49 45 40 42Z", 274, 344],
  89:["m", "M36 23L47 19 57 22 64 30 62 61 33 60Z", 274, 344],
  90:["l", "M37 32L58 54 62 30 81 36 92 97 10 99 21 45Z M56 88L64 82 72 86 62 96Z", 274, 344],
  91:["m", "M39 21L52 30 60 21 81 38 88 71 75 72 69 60 75 98 22 98 30 60 23 71 9 70 19 37Z", 274, 344],
  92:["m", "M38 22L48 25 57 20 62 36 68 59 97 98 50 98 52 72 41 98 26 97 37 62 39 42 42 32Z", 274, 344],
  95:["l", "M43 21L55 22 62 32 67 41 87 96 49 98 16 96 37 44 50 54 63 41 58 36 48 47 37 39Z", 274, 344],
  96:["d", "M35 29L50 57 60 30 85 38 90 74 77 94 78 100 18 99 12 71 21 37Z", 274, 344],
  97:["l", "M39 57L48 63 61 52 69 64 94 72 99 100H1L10 78Z", 461, 555],
  98:["d", "M37 60L55 63 73 43 86 45 99 69 99 100H22L29 81 35 79Z", 461, 555],
  99:["l", "M35 48L50 56 58 44 80 43 95 93 94 99H8L2 76 17 50Z", 461, 555],
  103:["l", "M34 38L48 45 58 33 73 39 82 61 77 89 68 91 65 81 30 78 25 87 21 82 22 45Z", 358, 461],
  104:["m", "M39 33L50 58 63 29 78 43 85 61 79 75 84 99H25L31 76 16 67 25 42Z", 358, 461],
  105:["d", "M30 26L47 34 61 31 82 43 90 67 79 84 79 92 27 94 29 83 16 69 22 40Z", 358, 461],
  106:["d", "M37 22L62 23 70 31 80 42 87 75 79 79 72 77 72 83 29 83 24 77 12 72 22 40Z", 358, 461],
  107:["d", "M43 24L56 26 79 38 89 74 83 80 77 81 73 100H30L29 79 15 62 22 40Z", 358, 461],
  108:["m", "M37 29L42 38 57 35 66 28 79 38 91 70 81 86 69 88 63 86 66 48 50 47 52 87 26 86 11 62 21 36Z", 358, 461],
  109:["m", "M34 28L47 35 58 29 76 36 86 70 78 83 68 85 30 83 18 78 16 58 22 38Z", 358, 461],
  110:["m", "M42 24L55 31 71 33 76 60 83 95 21 97 29 67 24 36Z M42 80L61 77 64 84 53 87Z", 358, 461],
  111:["d", "M36 24L51 31 66 24 84 41 91 68 79 92 67 91 33 90 18 70 26 43Z", 358, 461],
  112:["d", "M43 23L53 46 60 26 80 34 86 75 81 92 28 92 26 79 11 63 24 37Z M28 65L39 67 36 71 28 71Z M68 67L81 65 78 70 68 70Z", 359, 480],
  113:["l", "M42 18L55 18 64 24 71 39 61 45 61 73 34 73 35 47 28 41 31 26Z M39 43L56 40 56 48 43 48Z", 358, 480],
  114:["m", "M28 41L42 32 55 43 65 34 85 41 79 82 83 99 23 99 27 69Z", 359, 480],
  115:["d", "M32 26L55 35 72 26 91 46 98 67 77 88 77 95 25 95 23 86 5 66 14 42Z", 359, 478],
  116:["d", "M37 27L45 37 44 93 19 97 8 66 16 39Z M59 28L85 39 93 74 87 97 57 96 55 37Z", 358, 478],
  117:["d", "M36 26L51 35 63 25 83 37 95 68 86 80 82 90 26 90 18 71 26 42Z M25 57L35 35 44 32 45 46 34 58Z", 359, 478],
  118:["m", "M37 30L49 36 65 31 79 43 88 72 81 95 31 94 17 79 24 48Z", 359, 480],
  119:["d", "M40 15L54 19 60 20 71 42 61 50 66 86 57 86 48 56 42 87 32 87 35 49 26 37 33 23Z", 358, 480],
  120:["m", "M30 33L49 26 76 36 81 64 79 96 24 96 28 79 36 48Z", 359, 480],
  121:["d", "M37 21L50 40 63 24 79 40 82 71 76 83 80 96 20 96 25 71 13 60 24 38Z", 371, 506],
  122:["d", "M34 31L48 39 64 29 83 42 94 71 82 92 70 94 25 93 15 86 5 62 16 41Z", 369, 506],
  123:["l", "M38 24L50 34 66 25 81 43 85 56 76 74 80 90 24 90 28 74 17 55 23 36Z", 370, 506],
  130:["m", "M43 14L50 20 60 13 67 24 60 26 70 60 37 60 42 30 37 26Z", 369, 461],
  131:["l", "M46 15L50 21 61 21 62 14 65 25 79 86 48 88 6 74 29 49 44 28Z", 369, 461],
  132:["m", "M41 18L51 29 62 18 74 38 65 48 69 88 35 88 39 45 31 39Z M38 35L52 41 63 33 57 42 48 45Z", 369, 461],
  133:["d", "M34 29L47 38 64 26 82 36 91 54 77 58 72 52 78 95 24 95 29 59 21 61 20 45Z", 369, 446],
  134:["l", "M33 26L48 40 61 27 81 36 90 58 78 60 74 52 77 81 46 86 23 81 27 62 20 61 23 41Z", 369, 446],
  135:["l", "M39 42L60 43 64 62 52 65 48 57 46 65 41 65Z", 369, 446],
  136:["m", "M41 20L58 19 72 22 66 26 75 70 20 70 38 50 43 24Z", 369, 481],
  137:["m", "M37 24L49 32 62 23 74 32 79 48 70 52 67 69 31 69 31 51 22 49 28 32Z", 369, 481],
  138:["l", "M43 19L54 24 58 19 67 20 71 33 65 36 64 67 51 67 50 56 46 67 37 67 36 35 31 33 37 21Z", 369, 481],
  139:["m", "M46 17L56 20 62 17 66 36 71 83 48 86 49 55 43 84 18 79 39 37Z", 370, 523],
  140:["l", "M41 24L52 31 60 24 82 33 85 57 72 66 75 97 24 96 29 69 15 52 22 33Z M32 66L50 64 64 68 52 75 39 72Z", 370, 523],
  141:["m", "M39 19L44 20 45 28 58 28 57 18 61 20 66 39 65 87 53 87 49 52 40 88 24 88 41 41Z", 369, 523]
};
const previewTones={Black:[31,29,33],Navy:[27,49,87],Ivory:[241,228,201],Burgundy:[117,24,49],Blush:[229,168,167]};
let previewNumber=0;
function colourView(p,colour){
  const [lighting,panel,width,height]=garmentPanels[p.id];
  const key='shade'+(++previewNumber);
  // Product pages set a base URL for assets. SVG resources refer to the document itself.
  const here=escapeHTML((location.href||"").split("#")[0].replaceAll("(","%28").replaceAll(")","%29"));
  const url=id=>"url("+here+"#"+key+id+")";
  const target=previewTones[colour];
  const bright=target[0]>180;
  // Map studio shadows, folds and highlights into the selected colour.
  const curves={
    d:bright?[.16,.85,.96,1,1,1,1,1,1]:[0,1,1.55,1.9,2.3,2.8,3.3,4,5],
    m:bright?[.23,.55,.76,.89,.97,1,1,1,1]:[0,.4,.8,1.1,1.45,1.9,2.6,3.5,5],
    l:bright?[.03,.2,.4,.57,.69,.8,.91,.98,1]:[0,.1,.2,.32,.47,.72,1,1.52,3.6]
  };
  const stops=curves[lighting];
  const channels=target.map((byte,index)=>{
    const table=stops.map((level,k)=>Math.min(1,byte/255*level+(k===8?.11:0)).toFixed(3)).join(" ");
    return `<feFunc${"RGB"[index]} type="table" tableValues="${table}"/>`;
  }).join("");
  const asset=escapeHTML(p.image);
  return `<svg class="shade-preview" data-colour="${colour}" role="img" aria-label="${escapeHTML(p.name+" in "+colour+", digital preview")}" width="${width}" height="${height}" viewBox="0 0 100 100" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
    <defs><clipPath id="${key}mask"><path clip-rule="evenodd" d="${panel}"/></clipPath>
    <filter id="${key}tone" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
      <feColorMatrix type="saturate" values="0"/><feComponentTransfer>${channels}</feComponentTransfer>
    </filter></defs>
    <image href="${asset}" width="100" height="100" preserveAspectRatio="none"/>
    <g clip-path="${url("mask")}"><image href="${asset}" width="100" height="100" preserveAspectRatio="none" filter="${url("tone")}" opacity=".95"/></g>
  </svg>`;
}
function itemImage(p, priority = false, colour=p.colours[0]) {
  if (colour!==p.colours[0] && p.colours.includes(colour) && garmentPanels[p.id] && previewTones[colour])return colourView(p,colour);
  const loading = priority ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<img src="${escapeHTML(p.image)}" data-colour="${escapeHTML(p.colours[0])}" ${loading} decoding="async" alt="${escapeHTML(productInfo(p).alt)}">`;
}
function updatePreview(p,form,container,label){
  const shade=form.elements.colour?.value||p.colours[0];
  const current=$(container+" [data-colour]");
  if (current?.dataset && current.dataset.colour!==shade)current.outerHTML=itemImage(p,true,shade);
  const caption=$(label);
  if(caption)caption.textContent=(shade===p.colours[0]?"AI illustration in ":"Digital colour preview in ")+shade+". Ask for a photo to confirm the shade.";
  const link=$(container);
  if(link?.tagName==="A")link.href=selectionLink(p,shade,form.elements.size?.value);
  const quickDetails=$("#quick-details");
  if(quickDetails)quickDetails.href=selectionLink(p,shade,form.elements.size?.value);
}
function selectionLink(p,colour,size){
  const v=selectionOf(p,colour,size), link=productLink(p);
  if(v)return link+(directFile?"&":"?")+"sku="+v.sku;
  return colour && p.colours.includes(colour) && colour!==p.colours[0] ? link+(directFile?"&":"?")+"colour="+encodeURIComponent(colour) : link;
}
function chooseOptions(form,p,shade,size){
  for(const key of ["colour","size"]){
    const selected=key==="colour"?shade:size;
    const values=key==="colour"?p.colours:p.sizes;
    if(values.includes(selected))for(const input of $$('[name="'+key+'"]',form))input.checked=input.value===selected;
  }
}

function heart(p) {
  const active = saved.includes(p.id);
  return `<button type="button" class="icon-btn favourite" data-save="${p.id}" aria-pressed="${active}" aria-label="Wishlist, ${escapeHTML(p.name)}">${icon("heart")}</button>`;
}
function canBuyNow(p) {
  return !!p && productInfo(p).verified && p.availability === "InStock" &&
    p.colours.length > 0 && p.sizes.length > 0;
}
function card(p,choice) {
  const selected=choice?.colour && p.colours.includes(choice.colour) ? choice : null;
  const shade=selected?.colour || p.colours[0], size=selected?.size || "";
  const to=selectionLink(p,shade,size);
  const label=selected ? [shade,size].filter(Boolean).join(" · ") : (p.colours.length>1?p.colours.length+" colours":"");
  const style = p.styleCode ? `<small class="style-code">${p.category} · ${escapeHTML(p.styleCode)}</small>` : "";
  const action = canBuyNow(p) ?
    `<button class="btn quick-buy" type="button" data-buy="${p.id}" data-shade="${escapeHTML(shade)}" data-fit="${escapeHTML(size)}" aria-label="Buy ${escapeHTML(p.name)} now" aria-haspopup="dialog">Buy now</button>` : "";
  return `<article class="card">
    <a href="${to}">
      <div data-piece="${p.id}" class="card-photo${p.styleCode ? " signed-photo" : ""}">${itemImage(p,false,shade)}</div>
      ${style}<h3>${escapeHTML(p.name)}</h3>
      ${label ? '<small class="choice-note">'+escapeHTML(label)+'</small>' : ''}
      ${productInfo(p).verified
        ? productPriceHTML(p)
        : `<span data-nosnippet>${money(p.price)} · Sample</span>`}
      <span data-rating="${p.id}">${ratingMarkup(p.id)}</span>
    </a>${heart(p)}${action}</article>`;
}
function cards(list) {
  return list.map(card).join("");
}

// Buy now skips the bag page, but keeps the rest of the shopper's bag intact.
// Every checkout still uses the same product IDs and server-checked prices.
document.addEventListener("click", event => {
  const button = event.target.closest("[data-buy]");
  if (!button) return;
  const p = productById(button.dataset.buy);
  if (!canBuyNow(p)) return;
  const single = p.sizes.length === 1;
  const multiColour = p.colours.length > 1;
  const label = p.category === "Kids" ? "Size in years" : p.category === "Footwear" ? "Size (India / UK)" : "Size";
  modal(single ? "Review your selection" : "Choose your size", `
    <a class="suggestion" id="quick-image" href="${productLink(p)}">${itemImage(p)}
      <div><strong>${escapeHTML(p.name)}</strong><small id="quick-caption" role="status">${p.category} · Shown in ${escapeHTML(p.colours[0])}</small>
      ${productPriceHTML(p)}</div>
    </a>
    <form id="quick-order">
      ${multiColour ? `<fieldset><legend>Colour</legend>
        <div class="choices">${variants("colour",p.colours)}</div>
      </fieldset>` : ""}
      ${single ? `<p>${escapeHTML(p.sizes[0])}</p>` : `<fieldset><legend>${label}</legend>
        <div class="choices">${variants("size",p.sizes,true)}</div>
      </fieldset>`}
      <p id="quick-description">${escapeHTML(p.description)}</p>
      <small>AI illustration · <a id="quick-details" href="${productLink(p)}">View product details</a></small>
      ${buyingTerms()}
      <small id="quick-stock" role="status"></small>
      ${cart.length ? "<p>Your other bag items will also be included at checkout.</p>" : ""}
      <div class="stack">
        <button class="btn" type="submit" value="checkout">Continue to checkout</button>
        <button class="btn outline" type="submit" value="bag">Add to bag</button>
      </div>
    </form>`, "quick-order");
  const form = $("#quick-order");
  if (form.elements) {
    chooseOptions(form,p,button.dataset.shade,button.dataset.fit);
    form.onchange=()=>{
      stockMessage(p,form,$("#quick-stock"));
      updatePreview(p,form,"#quick-image","#quick-caption");
      const colour=form.elements.colour?.value||p.colours[0];
      $("#quick-description").textContent=colour===p.colours[0]?p.description:p.features.join(" · ");
    };
    form.onchange();
    requestStock(p,form);
  }
  form.onsubmit = e => {
    e.preventDefault();
    const size = single ? p.sizes[0] : form.elements.size.value;
    const colour = multiColour ? form.elements.colour.value : p.colours[0];
    if (!p.sizes.includes(size) || !p.colours.includes(colour)) return;
    $("#dialog").close();
    addSelection(p, colour, size, e.submitter?.value === "checkout");
  };
});

function empty(title, message) {
  return `<section class="empty"><h2>${title}</h2><p>${message}</p><a class="btn" href="shop.html">Explore the shop</a></section>`;
}
function showSaved() {
  $("#saved").innerHTML = saved.length ? `<div class="product-grid">${cards(saved.map(productById))}</div>` :
    empty("Your wishlist is empty", "Tap a heart to save a piece for later.");
}
function showHistory() {
  $("#recent").innerHTML = recent.length ? `<div class="product-grid">${cards(recent.map(productById))}</div>` :
    empty("No pieces viewed yet", "Products you explore will appear here.");
  $("#clear-history").hidden = !recent.length;
  $("#clear-history").onclick = () => {
    recent = [];
    save("recent", recent);
    showHistory();
  };
}
document.addEventListener("click", e => {
  const button = e.target.closest("[data-save]");
  if (!button) return;
  const id = Number(button.dataset.save);
  const add = !saved.includes(id);
  saved = add ? [id, ...saved] : saved.filter(n => n !== id);
  save("wishlist", saved);
  $$("[data-save]").filter(b => Number(b.dataset.save) === id).forEach(b => b.setAttribute("aria-pressed", add));
  updateBadges();
  toast(add ? "Saved to your wishlist" : "Removed from your wishlist");
  if (page === "wishlist") showSaved();
});

// Manual carousel. There is no timer moving text while someone is reading.
function home() {
  if($("#boutique"))$("#boutique").innerHTML=cards([148,160,172,196].map(productById));
  $("#featured").innerHTML = cards(products.filter(p => p.featured));
  const slides = [
    ["New Collection","The Royal <em>Edit</em>","Luxury fashion for men, women &amp; kids.","Shop the Collection","shop.html"],
    ["Bridal collection","The Wedding <em>Edit</em>","Rich silks and intricate embroidery for your day.","Shop wedding wear","shop.html?collection=The+Wedding+Edit"],
    ["Accessories","Finishing <em>Touches</em>","Evening bags, jewellery and statement shoes.","Explore accessories","accessories.html"]
  ];
  let index = 0;
  function displaySlide(n) {
    index = (n + slides.length) % slides.length;
    $$(".slides img").forEach((img, i) => {
      if (i === index) img.hidden = false;
      img.classList.toggle("active", i === index);
    });
    $$(".slide-nav button").forEach((b, i) => b.setAttribute("aria-pressed", i === index));
    const [label, title, description, action, url] = slides[index];
    $(".hero-copy").innerHTML = `<p class="eyebrow">${label}</p><h1>${title}</h1><p class="intro">${description}</p><a class="btn gold" href="${url}">${action}</a>`;
  }
  $$(".slide-nav button").forEach((b, i) => b.onclick = () => displaySlide(i));
  let start;
  $(".hero").addEventListener("touchstart", e => start = e.touches[0], {passive:true});
  $(".hero").addEventListener("touchend", e => {
    if (!start) return;
    const dx = start.clientX - e.changedTouches[0].clientX;
    const dy = start.clientY - e.changedTouches[0].clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) displaySlide(index + Math.sign(dx));
  });
}

// Shop filters can be combined and shared in a URL.
function matchesSearch(item, search) {
  if (/^RR-\d{3}-\d{2}-\d{2}$/i.test(search.trim())) {
    return inventoryFor(item).some(v=>v.sku===search.trim().toUpperCase());
  }
  const season = winterIds.includes(item.id) ? "winter collection winterwear" :
    summerIds.includes(item.id) ? "summer collection summerwear" : "";
  const text = [item.name, item.category, item.collection, season, item.styleCode, item.tags,
    "RR-" + item.id, ...item.colours, item.description].join(" ").toLowerCase();
  return search.trim().toLowerCase().replace(/[’']s\b/g,"").split(/\s+/)
    .every(word => word === "men" ? item.category === "Men" : text.includes(word));
}
function shop() {
  const originalTitle = document.title;
  // Clearing filters stays within the current season.
  const season = document.body.dataset.season;
  const seasonal = Object.hasOwn(seasons,season);
  const catalogue = seasonal ? seasons[season].items : products;
  const womenList = params.get("view")==="selection" && document.body.dataset.category==="Women";
  const initialCategory = document.body.dataset.category || "";
  const defaultCanonical = $('link[rel="canonical"]').href;
  const fields = {q:$("#query"), category:$("#category"), collection:$("#collection"), size:$("#size"), colour:$("#colour"), price:$("#price"), sort:$("#sort")};
  function options(field, title, items) {
    fields[field].add(new Option(title, ""));
    items.forEach(item => fields[field].add(new Option(item, item)));
  }
  options("category","All categories",categories);
  const seasonNames = Object.values(seasons).map(s => s.name + " Collection");
  const collections = unique(catalogue.map(p => p.collection)).filter(name => !seasonNames.includes(name));
  if (!seasonal) collections.unshift(...seasonNames);
  options("collection","All collections",["New Arrivals",...collections]);
  options("colour","All colours",unique(catalogue.flatMap(p => p.colours)).sort());
  options("size","All sizes",unique(catalogue.flatMap(p => p.sizes)));
  const limit = seasonal ? catalogue.length : 24;
  // Category pages link to every design, including those below the first 24.
  let shown = initialCategory && !womenList ? Math.max(limit, products.filter(p => p.category === initialCategory).length) : limit;
  function render() {
    const state = new URLSearchParams();
    for (const [key, field] of Object.entries(fields)) if (field.value) state.set(key,field.value);
    const {q = "", category, collection, colour, size, price, sort} = Object.fromEntries(state);
    const seasonalFilter = !seasonal && Object.values(seasons).find(s => collection === s.name + " Collection");
    const matches = (seasonalFilter ? seasonalFilter.items : catalogue).filter(p => {
      const tier = p.price < 50000 ? 1 : p.price < 100000 ? 2 : p.price < 300000 ? 3 : 4;
      return matchesSearch(p, q) && (!category || p.category === category)
        && (!collection || seasonalFilter || (collection === "New Arrivals" ? p.newArrival : p.collection === collection))
        && (!colour || p.colours.includes(colour)) && (!size || p.sizes.includes(size))
        && (!price || tier === Number(price));
    });
    if (sort === "low") matches.sort((a,b) => a.price - b.price);
    if (sort === "high") matches.sort((a,b) => b.price - a.price);
    if (sort === "new") matches.sort((a,b) => Number(b.newArrival) - Number(a.newArrival) || b.id-a.id);
    const title = [category, collection].filter(Boolean).join(" · ") || "Shop the Collection";
    if (!seasonal) $(".page-title h1").textContent = title;
    const sameCategory = (category || "") === initialCategory;
    document.title = seasonal || (sameCategory && !collection) ? originalTitle : title + " | Royal Ranch India";
    const destination = seasonal ? season + ".html" : category ? categoryLink(category) : "shop.html";
    $('link[rel="canonical"]').href = seasonal || sameCategory ? defaultCanonical : storeURL + destination;
    if ($(".category-intro")) $(".category-intro").hidden = !sameCategory;
    $$(".browse a, .desktop-menu a").forEach(a => {
      const current = a.hasAttribute("data-group") ? a.dataset.group === (category || "") : a.getAttribute("href") === destination;
      if (current) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
    const canReset = [...state.keys()].some(k=>k!=="category"||category!==initialCategory);
    if(womenList)state.set("view","selection");
    if(!seasonal && !sort && !seasonalFilter)matches.sort((a,b)=>(a.id>=148?(a.id-148)%12:12)-(b.id>=148?(b.id-148)%12:12));
    const rank=new Map(matches.map((p,i)=>[p.id,i]));
    const rows=womenList ? womensSelection().filter(v=>rank.has(v.p.id) && (!colour || colour===v.colour) && (!size || size===v.size) && (!q || v.p.name.toLowerCase().includes(q.toLowerCase()) || matchesSearch({...v.p,colours:[v.colour]},q)))
      .sort((a,b)=>sort ? rank.get(a.p.id)-rank.get(b.p.id) : 0) : matches;
    const visible=rows.slice(0, seasonalFilter && !womenList ? rows.length : shown);
    const filteredCard=p=>card(p,colour||size?{colour:colour||p.colours[0],size}:null);
    // Some browsers restrict history changes for local files.
    // Named categories have their own URLs, titles and sharing images.
    if (!directFile) {
      if (!seasonal) state.delete("category");
      history.replaceState(null, "", destination + (state.size ? "?" + state : ""));
    }
    const html = womenList ? visible.map(v=>card(v.p,v)).join("") : seasonal && !sort ? seasonalGridHTML(visible,filteredCard,season) : visible.map(filteredCard).join("");
    $("#catalogue").innerHTML = html || '<p class="no-results">No matching pieces. Try a different filter or clear your search.</p>';
    const count = rows.length;
    $("#results").textContent = count + (womenList ? (count===1?" selection":" selections") : count===1?" piece":" pieces");
    $("#more").hidden = count <= visible.length;
    if(womenList){
      $(".category-intro").textContent="Browse 300 size and colour combinations from 48 styles. Select a piece to see all its available options.";
      $(".page-title h1").textContent="Women’s selection";
      fields.category.disabled=true;
      $("#styles-mode").removeAttribute("aria-current");
      $("#selection-mode").setAttribute("aria-current","page");
    }
    $("#reset-filters").hidden = !canReset;
    const active = [category,collection,colour,size,price].filter(Boolean).length;
    $("#filter-toggle").innerHTML = icon("filter") + " Filters" + (active ? " (" + active + ")" : "");

  }
  for (const [key, field] of Object.entries(fields)) {
    field.value = params.get(key) || (key === "category" ? initialCategory : "");
    if (field.selectedIndex === -1) field.selectedIndex = 0;
    if(womenList && key==="category")field.value="Women";
    field.oninput = () => { shown = limit; render(); };
  }
  $("#filter-toggle").onclick = () => {
    $("#filters").hidden = !$("#filters").hidden;
    $("#filter-toggle").setAttribute("aria-expanded", !$("#filters").hidden);
  };
  $("#reset-filters").onclick = () => {
    Object.values(fields).forEach(field => field.value = "");
    fields.category.value=initialCategory;
    shown = limit;
    render();
  };
  $("#more").onclick = () => { shown += limit; render(); };
  render();
}

function sizeGuide() {
  return `<h3>Clothing</h3><p>Approximate chest or bust in inches. Wrap the tape around the fullest part without pulling it tight.</p>
    <table><thead><tr><th>Size</th><th>Men</th><th>Women</th></tr></thead><tbody>
    ${["XS","S","M","L","XL","XXL"].map((size, i) => `<tr><th>${size}</th><td>${34+i*2}–${35+i*2}</td><td>${30+i*2}–${31+i*2}</td></tr>`).join("")}</tbody></table>
    <h3>Kids</h3><p>Each size is an age range in years. Please share the child’s height for a more precise fit.</p>
    <h3>Footwear &amp; accessories</h3><p>Shoes use Indian / UK sizes. Belts use waist size in inches. For one-size items, ask us for dimensions.</p>`;
}
// Require an explicit selection where shoppers have a choice of sizes.
function variants(field, list, requireChoice = false) {
  return list.map((option,i) =>
    `<label><input type="radio" name="${field}" value="${escapeHTML(option)}" ${requireChoice ? "required" : i === 0 ? "checked" : ""}><span>${escapeHTML(option)}</span></label>`).join("");
}
// Share the selected size and colour. Only catalogue links leave the shop.
async function sharePiece(p,shade,size) {
  const choice=selectionOf(p,shade,size);
  const url=productInfo(p).url+(choice?"?sku="+choice.sku:"?colour="+encodeURIComponent(shade));
  const text=p.name+" in "+shade+(size?" · "+size:"")+" · "+money(p.price);
  try {
    if(navigator.share)return await navigator.share({title:"Royal Ranch",text,url});
    await navigator.clipboard.writeText(url);
    toast("Product link copied.");
  } catch(error) {
    if(error.name!=="AbortError")modal("Share this selection",'<input aria-label="Product link" readonly value="'+escapeHTML(url)+'">');
  }
}
function productPage() {
  const p = productById(document.body.dataset.productId ?? params.get("id") ?? 1);
  const area = $("#product-view");
  if (!p) {
    document.title = "Design unavailable | Royal Ranch India";
    $('meta[name="robots"]').content = "noindex,follow";
    $("#product-schema")?.remove();
    area.innerHTML = empty("Piece unavailable","This product may have moved or been removed.");
    return;
  }
  // Keep older product.html?id= links and static product pages in sync.
  const info = productInfo(p);
  document.title = info.title;
  $('meta[name="description"]').content = info.description;
  $('link[rel="canonical"]').href = info.url;
  $('meta[property="og:url"]').content = info.url;
  $('meta[property="og:type"]').content = "product";
  $('meta[name="twitter:card"]').content = "summary";
  const tags = {title:info.title, description:info.description, image:info.shareImage, "image:alt":info.alt};
  for (const [key, value] of Object.entries(tags)) {
    $('meta[property="og:' + key + '"]').content = value;
    $('meta[name="twitter:' + key + '"]').content = value;
  }
  if (!document.body.dataset.productId) {
    $$('meta[property="og:image:width"],meta[property="og:image:height"],meta[property="og:image:type"]').forEach(m => m.remove());
  }
  if (!info.verified) $('meta[name="robots"]').content = "noindex,follow";
  const schema = $("#product-schema") || document.createElement("script");
  schema.id = "product-schema";
  schema.type = "application/ld+json";
  schema.textContent = JSON.stringify(info.schema);
  if (!schema.isConnected) document.head.append(schema);
  const previous = recent.filter(id => id !== p.id);
  recent = [p.id, ...previous].slice(0,8);
  save("recent", recent);
  const related = products.filter(q => q.category === p.category && q.id !== p.id);
  related.sort((a,b) => Number(b.collection===p.collection)-Number(a.collection===p.collection) || Math.abs(a.id-p.id)-Math.abs(b.id-p.id));
  area.innerHTML = `
    <nav class="crumb"><a href="shop.html">Shop</a> / <a href="${categoryLink(p.category)}">${p.category}</a> / ${escapeHTML(p.name)}</nav>
    <section class="product-main">
      <button class="zoom${p.styleCode ? " signed-photo" : ""}" aria-label="Zoom product photo">${itemImage(p, true)}<span>${icon("zoom")}</span></button>
      <div class="product-info">
        <a class="eyebrow" href="${p.styleCode ? (summerIds.includes(p.id) ? "summer.html" : "winter.html") : "shop.html?collection=" + encodeURIComponent(p.collection)}">${p.collection}</a>
        <h1>${escapeHTML(p.name)}</h1>
        <button id="rating-jump" class="plain text-link" type="button" data-rating="${p.id}" hidden></button>
        <p class="price">${productPriceHTML(p)}</p><h2 class="description-heading">Product description</h2><p id="design-description">${escapeHTML(p.description)}</p>
        ${highlightHTML(p,escapeHTML)}
        ${buyingTerms()}
        <small class="sample-note">${info.verified ? {InStock:"", OutOfStock:"Out of stock", PreOrder:"Available for pre-order"}[p.availability] : "Sample design and price · For preview only"}</small>
        <form id="select-product">
          <fieldset><legend>Colour</legend><div class="choices">${variants("colour", p.colours)}</div></fieldset>
          <small id="colour-caption" aria-live="polite">AI illustration in ${escapeHTML(p.colours[0])}. Ask a stylist for actual photos.</small>
          <div class="row"><span>${p.category === "Footwear" ? "Size (India / UK)" : p.category === "Kids" ? "Size in years" : "Size"}</span><button type="button" class="text-link" id="size-chart">Size guide</button></div>
          <div class="choices" role="group" aria-label="Select size">${variants("size",p.sizes,p.sizes.length > 1)}</div>
          <small id="stock-note" role="status"></small>
          ${canBuyNow(p) ? `<button class="btn buy-now" type="submit" value="checkout">Buy now</button>
            ${cart.length ? "<small>Checkout includes all items in your bag.</small>" : ""}` : ""}
          <div class="buy"><button class="btn" type="submit">${icon("bag")} Add to bag</button>${heart(p)}</div>
          <a target="_blank" rel="noopener noreferrer" class="btn outline" id="ask">${icon("whatsapp")} Ask a stylist</a>
        </form>
        <details><summary>Shipping &amp; returns</summary><p>Share your PIN code for a delivery estimate. Easy returns within 7 days of delivery. No exchanges. <a href="shipping.html">Shipping</a> · <a href="returns.html">Return information</a></p></details>
        <button type="button" id="share-product" class="text-link">Share this selection</button>
        ${detailsHTML(p,escapeHTML)}
      </div>
    </section>
    ${reviewSection(p)}
    <section class="section"><h2 class="ornament">You May Also Like</h2><div class="product-grid">${cards(related.slice(0,4))}</div></section>
    ${previous.length ? `<section class="section"><h2 class="ornament">Recently Viewed</h2><div class="product-grid">${cards(previous.slice(0,4).map(productById))}</div></section>` : ""}`;
  if (info.verified && !directFile) productReviews(p.id);
  $(".zoom").onclick = () => modal(p.name, itemImage(p,true,form.elements.colour.value), "photo-view");
  $("#size-chart").onclick = () => modal("Size Guide", sizeGuide());
  const form = $("#select-product");
  const requested=inventoryFor(p).find(v=>v.sku===params.get("sku"));
  chooseOptions(form,p,requested?.colour || params.get("colour"),requested?.size);
  if (info.verified && p.availability === "OutOfStock") {
    const buy = $(".buy .btn", form);
    buy.textContent = "Out of stock";
    buy.disabled = true;
  }
  form.onchange = () => {
    updatePreview(p,form,".zoom","#colour-caption");
    const currentShade=form.elements.colour.value;
    const description=$("#design-description");
    if(description)description.textContent=currentShade===p.colours[0] ? p.description :
      currentShade+" option. "+p.features.join(" · ")+". Original illustration in "+p.colours[0]+".";
    const share=$("#share-product");
    if(share)share.onclick=()=>sharePiece(p,currentShade,form.elements.size.value);
    stockMessage(p,form,$("#stock-note"));
    const sizeNote = form.elements.size.value ? ", size " + form.elements.size.value : "";
    $("#ask").href = waLink("I’m interested in " + p.name + " (RR-" + p.id + "), " + form.elements.colour.value + sizeNote + ". Can you confirm the fit and availability?");
    $(".floating").href = $("#ask").href;
  };
  form.onchange();
  requestStock(p,form);
  form.onsubmit = e => {
    e.preventDefault();
    if (info.verified && p.availability === "OutOfStock") return toast("This piece is out of stock.");
    const {colour, size} = Object.fromEntries(new FormData(form));
    addSelection(p, colour, size, e.submitter?.value === "checkout");
  };
}

// The displayed quantity is advisory. Checkout checks the current stock again.
const availableUnits = new Map();
function unitsFor(p,colour,size) {
  const v=selectionOf(p,colour,size);
  return v ? (availableUnits.get(v.sku) ?? v.units) : 0;
}
function stockMessage(p,form,note) {
  if (!note || !p.stock) return;
  const v=selectionOf(p,form.elements.colour?.value || p.colours[0],form.elements.size?.value || p.sizes[0]);
  const blocked=!canBuyNow(p) || (v && availableUnits.get(v.sku)===0 &&
    (p.sizes.length===1 || !!form.elements.size?.value));
  form.querySelectorAll?.('button[type="submit"]').forEach(button=>button.disabled=!!blocked);
  if (!v || (p.sizes.length>1 && !form.elements.size?.value)) {
    note.textContent="Choose a size to check availability.";
    return;
  }
  const count=unitsFor(p,v.colour,v.size);
  const text=availableUnits.has(v.sku) ? (count ? count+" available" : "Sold out") : "Stock checked at checkout";
  note.textContent=v.sku+" · "+text;
}
async function requestStock(p,form) {
  if (directFile || typeof fetch!=="function") return;
  try {
    const data=await paymentAPI("inventory?id="+p.id);
    for(const v of inventoryFor(p)){
      const count=data.stock?.[v.sku];
      if(Number.isInteger(count) && count>=0 && count<=v.units) availableUnits.set(v.sku,count);
    }
    if(form.isConnected)form.onchange();
  } catch { /* Never promise availability if the live count cannot be loaded. */ }
}
function addSelection(p, colour, size, checkoutNow) {
  if (!p.colours.includes(colour) || !p.sizes.includes(size)) return toast("Please choose a valid colour and size.");
  if (checkoutNow && !canBuyNow(p)) return toast("This piece is unavailable.");
  const match = cart.find(row => row.id === p.id && row.size === size && row.colour === colour);
  const limit=unitsFor(p,colour,size);
  if ((match?.qty||0) >= limit) return toast(limit ? "Maximum "+limit+" for this size and colour." : "Sold out. Choose another option.");
  if (match) match.qty++;
  else cart.push({id:p.id,colour,size,qty:1});
  saveCart();
  countAction("bag",p.id);
  if (checkoutNow) {
    if (JSON.stringify(loadCart()) !== JSON.stringify(cart)) {
      cart = loadCart();
      updateBadges();
      return toast("Enable browser storage to continue to checkout.");
    }
    location.href = new URL("checkout.html",document.baseURI).href;
    return;
  }
  modal("Added to your bag", `<div class="suggestion">${itemImage(p,false,colour)}<div>${p.name}<small>${colour} · ${size}</small>${productPriceHTML(p)}</div></div>
    <div class="stack"><a class="btn" href="cart.html">View bag</a><a class="btn outline" href="shop.html">Continue shopping</a></div>`);
}

// Cart and checkout share one total calculation. Discounts round to whole rupees.
function saveCart() {
  if (!cart.length) {
    gift = false;
    giftNote = "";
    promo = "";
    save("promo", promo);
    save("gift", gift);
    save("note", "");
  }
  save("cart", cart);
  updateBadges();
}
function totals() {
  return bagTotals(cart, promo, products);
}
function lineInfo(line) {
  return `${line.colour} · ${line.size === "One size" ? line.size : "Size " + line.size}`;
}
function summary(isBag) {
  const {subtotal, productSavings, discount, total} = totals();
  const codeApplied = Object.hasOwn(COUPONS,promo);
  const codPlan = paymentPlan(total,"cod");
  const lines = cart.map(line => {
    const p = productById(line.id);
    const sale = p.originalPrice ? ` · ${p.discountPercent}% off` : "";
    return `<div class="summary-line">${itemImage(p,false,line.colour)}<div>${p.name} × ${line.qty}<small>${lineInfo(line)}${sale}</small></div><span>${money(p.price * line.qty)}</span></div>`;
  }).join("");
  return `<div class="panel order-summary">
    <h2>Order summary</h2>
    ${buyingTerms()}
    ${isBag ? "" : lines + (gift ? "<p>Gift wrapping requested</p>" : "")}
    ${productSavings ? `<div class="row"><span>Original subtotal</span><span>${money(subtotal + productSavings)}</span></div>
    <div class="row savings"><span>Product discounts</span><span>−${money(productSavings)}</span></div>` : ""}
    <div class="row"><span>${productSavings ? "Sale subtotal" : "Subtotal"}</span><span>${money(subtotal)}</span></div>
    ${codeApplied ? `<div class="row"><span>${escapeHTML(promo)} ${isBag ? '<button id="remove-code" class="text-link">Remove</button>' : ""}</span><span>${discount ? "−" : ""}${money(discount)}</span></div>` : ""}
    ${isBag || codeApplied ? `<small>${codeApplied && !discount ? "Every item is already at the 30% limit. No further discount applies." : "ROYAL10 gives up to 10% extra off sale prices. Total savings are limited to 30% per item."}</small>` : ""}
    ${isBag && !codeApplied ? `<form class="inline" id="promo"><input name="code" placeholder="Discount code" aria-label="Discount code" required maxlength="32"><button>Apply</button></form><small role="alert" id="promo-error"></small>` : ""}
    <div class="row total"><span>Total</span><strong>${money(total)}</strong></div>
    ${productSavings ? `<p class="savings">You save ${money(productSavings + discount)}</p>` : ""}
    ${isBag ? `<p class="pay-hint"><strong>Choose a payment method at checkout.</strong></p>
    <p class="pay-cod">${codPlan ?
      "Cash on delivery · " + paiseText(codPlan.now) + " non-refundable advance (20%) and " + paiseText(codPlan.delivery) + " in cash on delivery." :
      "Full payment is required before dispatch."}</p>
    <p class="pay-cod">For personal shopping, choose WhatsApp concierge at checkout.</p>` : ""}
    ${!canOrder(cart,products) ? "<small>Review the sizes and quantities in your bag. An item is unavailable or exceeds stock.</small>" : ""}
    ${isBag ? '<a class="btn" href="checkout.html">Proceed to checkout</a>' : '<a class="text-link" href="cart.html">Edit bag or apply a discount code</a>'}
  </div>`;
}
function renderBag() {
  const view = $("#bag-view");
  if (!cart.length) {
    view.innerHTML = empty("Your bag is empty", "Choose a piece from the collection to get started.");
    return;
  }
  const rows = cart.map((line, i) => {
    const p = productById(line.id);
    return `<article class="bag-item">
      <a href="${selectionLink(p,line.colour,line.size)}">${itemImage(p,false,line.colour)}</a>
      <div>
        <h3><a href="${selectionLink(p,line.colour,line.size)}">${p.name}</a></h3>
        <small>${lineInfo(line)}</small>
        <div class="line-price">${productPriceHTML(p, line.qty)}</div>
        <div class="line-actions">
          <div class="quantity">
            <button data-row="${i}" data-action="minus" aria-label="Decrease quantity of ${p.name}" ${line.qty===1?"disabled":""}>−</button>
            <output>${line.qty}</output>
            <button data-row="${i}" data-action="plus" aria-label="Increase quantity of ${p.name}" ${line.qty>=unitsFor(p,line.colour,line.size)?"disabled":""}>+</button>
          </div>
          <button class="text-link" data-row="${i}" data-action="remove" aria-label="Remove ${p.name}">Remove</button>
        </div>
      </div></article>`;
  }).join("");
  view.innerHTML = `<div class="columns">
    <div>${rows}
      <label class="check"><input type="checkbox" id="gift" ${gift ? "checked" : ""}>Request premium gift wrapping</label>
      <label id="note-label" ${gift ? "" : "hidden"}>Gift message (optional)<textarea id="gift-note" rows="2" maxlength="180"></textarea></label>
      <a href="shop.html" class="text-link">Continue shopping</a>
    </div>
    <aside>${summary(true)}</aside></div>`;
  $("#gift-note").value = giftNote;
  $("#gift-note").oninput = e => {
    giftNote = e.target.value;
    save("note", giftNote);
  };
  $("#gift").onchange = e => {
    gift = e.target.checked;
    save("gift", gift);
    $("#note-label").hidden = !gift;
  };
  $$("[data-row]").forEach(button => button.onclick = () => {
    const {row, action} = button.dataset;
    if (action === "remove") cart.splice(Number(row), 1);
    else {
      const line=cart[row];
      if(action==="plus" && line.qty>=unitsFor(productById(line.id),line.colour,line.size))return;
      line.qty += action === "plus" ? 1 : -1;
    }
    saveCart();
    renderBag();
    $(`[data-row="${row}"][data-action="${action}"]`)?.focus({preventScroll:true});
  });
  if ($("#promo")) $("#promo").onsubmit = e => {
    e.preventDefault();
    const code = e.target.elements.code.value.trim().toUpperCase();
    if (!Object.hasOwn(COUPONS, code)) {
      $("#promo-error").textContent = "This code is not recognised.";
      return;
    }
    promo = code;
    save("promo", promo);
    renderBag();
  };
  if ($("#remove-code")) $("#remove-code").onclick = () => {
    promo = "";
    save("promo", promo);
    renderBag();
  };
}
// Only request the Razorpay script for an enabled, real checkout.
function paiseText(amount) {
  const digits = amount % 100 ? 2 : 0;
  return "₹" + (amount / 100).toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
async function paymentAPI(path, data) {
  const result = await fetch("/api/payments/" + path, {
    method: data ? "POST" : "GET", cache: "no-store",
    headers: data ? {"Content-Type":"application/json"} : {},
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(20000)
  });
  if (result.status===409) throw Object.assign(Error("Check stock and your payment reference."),{conflict:true});
  if (!result.ok || !result.headers.get("content-type")?.includes("application/json")) throw Error("Checkout unavailable");
  return result.json();
}
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    const timeout = setTimeout(() => reject(Error("Checkout unavailable")), 15000);
    script.onload = () => { clearTimeout(timeout); window.Razorpay ? resolve() : reject(Error("Checkout unavailable")); };
    script.onerror = () => { clearTimeout(timeout); reject(Error("Checkout unavailable")); };
    document.head.append(script);
  });
}
// The part after # stays out of HTTP addresses, social previews and referrers.
// The server reads it in a same-origin POST and looks up the bank details.
function transferLink(reference) {
  return "https://royalranchluxury.shop/pay#" + encodeURIComponent(reference);
}
function transferEmail(reference) {
  const subject = encodeURIComponent("Royal Ranch transfer" + (reference ? " " + reference : ""));
  const text = encodeURIComponent("Order or invoice reference " + (reference || "") + "\nRazorpay payment ID or bank transaction reference (UTR) ");
  return `mailto:${escapeHTML(STORE.email)}?subject=${subject}&amp;body=${text}`;
}
function transferPage() {
  const lookup = $("#transfer-lookup"), form = $("#transfer-open");
  const status = $("#transfer-status"), info = $("#transfer-info");
  let requestNumber = 0;
  function readKey(value) {
    const key = value.trim();
    if (/^[a-f0-9]{48}$/.test(key) || /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(key)) return key;
    return "";
  }
  async function show(value) {
    const request = ++requestNumber;
    const key = readKey(value);
    info.hidden = true;
    info.replaceChildren();
    lookup.hidden = Boolean(key);
    status.hidden = !value;
    status.textContent = "";
    if (!value) return;
    if (!key || location.protocol !== "https:") {
      lookup.hidden = false;
      status.textContent = directFile ? "Open your payment link on the live Royal Ranch website." :
        "Please paste the full Royal Ranch link or the reference from your bank transfer request.";
      return;
    }
    status.textContent = "Loading payment details…";
    try {
      const result = await paymentAPI("link", {key});
      if (request !== requestNumber) return;
      const order = result.kind === "order";
      if (!result.beneficiary?.account || (order ? result.reference !== key ||
          !Number.isSafeInteger(result.now) || result.now <= 0 : result.kind !== "invoice")) throw Error();
      const reference = order ? result.reference : "";
      const heading = order ? "Order total" : "Confirmed invoice";
      const title = order ? paiseText(result.now) : "Pay your invoice amount";
      const instructions = order ?
        `Order reference <strong>${escapeHTML(reference)}</strong>. Check the total against your order before paying.` :
        "Use the amount on the invoice confirmed by Royal Ranch. If you don’t have a confirmed invoice, contact us before sending money.";
      info.innerHTML = `<div class="transfer-beneficiary">${bankPanel(result.beneficiary, order ? result.now : null)}</div>
        <div class="transfer-steps stack">
          <div class="transfer-amount"><p>${heading}</p><h2>${title}</h2><p>${instructions}</p></div>
          <section class="stack">
            <h2>How to pay</h2>
            <ol>
              <li>${result.beneficiary.upi ? "Use one payment method shown here and save the payment reference." : "Transfer using the account number and IFSC shown here."}</li>
              <li>Check the recipient and full amount before confirming. If your UPI limit is lower, use a bank transfer.</li>
              <li>Send your order reference and Razorpay payment ID or bank transaction number (UTR) to customer care. We’ll confirm receipt.</li>
            </ol>
            <a class="btn" href="${transferEmail(reference)}">Email transaction reference</a>
            <a class="btn outline" href="${waLink("Hello Royal Ranch, please verify payment for " + (reference || "my invoice") + ". My payment ID or UTR is ")}" target="_blank" rel="noopener noreferrer">Share payment reference on WhatsApp</a>
            <p class="transfer-help">Already paid? Call ${phoneLink()} before trying again. Never share a PIN or OTP. Confirm the amount with the boutique if you are unsure.</p>
          </section>
        </div>`;
      enableBankCopy(info);
      status.hidden = true;
      info.hidden = false;
      form.reset();
      if (document.activeElement !== document.body) info.focus({preventScroll:true});
    } catch {
      if (request !== requestNumber) return;
      lookup.hidden = false;
      status.textContent = "We couldn’t open those payment details. Check the link or contact customer care before paying.";
    }
  }
  form.onsubmit = event => {
    event.preventDefault();
    let key = $("#payment-reference").value.trim();
    if (/^https:\/\/(www\.)?royalranchluxury\.shop\/pay(?:\.html)?#/i.test(key)) key = key.slice(key.indexOf("#")+1);
    if (readKey(key) && !directFile) history.replaceState(null,"","#" + key);
    show(key);
  };
  const openLink = () => show(location.hash.slice(1));
  window.addEventListener("hashchange",openLink);
  window.addEventListener("pageshow", event => { if (event.persisted) openLink(); });
  openLink();
}

// Full bank details arrive only after the server accepts an eligible request.
function bankPanel(bank, amount = null) {
  const row = (label,value,copy = false) => `<div><dt>${label}</dt>
    <dd><strong>${escapeHTML(value)}</strong>${copy ?
      `<button class="text-link" type="button" aria-label="Copy ${label}" data-copy>Copy</button>` : ""}</dd></div>`;
  const scan = bank.qr && /^iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(bank.qr) &&
    typeof bank.upi === "string" && /^[\w.-]+@[a-zA-Z0-9]+$/.test(bank.upi);
  // Only use amounts returned by the order server. General invoice links have no preset amount.
  const priced = Number.isSafeInteger(amount) && amount > 0;
  const upi = scan ? "upi://pay?pa=" + bank.upi + "&pn=" + encodeURIComponent(bank.payee) +
    "&cu=INR" + (priced ? "&am=" + (amount / 100).toFixed(2) : "") : "";
  const hosted = priced && bank.paymentPage==="https://razorpay.me/@royalranchluxury";
  return `<section class="bank-details">
    ${hosted ? `<div class="hosted-pay">
      <h3>Pay on Razorpay</h3>
      <p>Enter <strong>${paiseText(amount)}</strong> on the payment page for <strong>Royalranchluxury</strong>. Razorpay shows the methods available for this amount.</p>
      <a class="btn" href="${bank.paymentPage}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open Razorpay</a>
      <p>Save the payment ID and share it with your Royal Ranch order reference. Your order stays pending until we verify receipt. Pay only once.</p>
      </div>` : ""}
    <h3>${scan ? "Pay by UPI" : "Beneficiary details"}</h3>
    ${scan ? `<div class="upi-options">
      <p>Check that your app shows <strong>${escapeHTML(bank.payee)}</strong> before you pay.</p>
      <a class="btn upi-pay" href="${escapeHTML(upi)}">Open UPI app${priced ? " · " + paiseText(amount) : ""}</a>
      <img class="bank-qr" width="264" height="264" alt="UPI payment QR for ${escapeHTML(bank.payee)}" src="data:image/png;base64,${bank.qr}">
      <p>If you scan the QR, enter <strong>${priced ? paiseText(amount) : "the full invoice amount"}</strong>. If your app cannot open, copy the UPI ID or use bank transfer.</p>
      <dl>${row("UPI ID",bank.upi,true)}</dl>
    </div><h3>Bank transfer</h3>` : ""}
    <dl>${row("Account holder",bank.payee,true)}
      ${row("Bank",bank.name)}${row("Branch",bank.branch)}
      ${row("Account number",bank.account,true)}${row("IFSC",bank.ifsc,true)}</dl>
    <small role="status" id="copy-note"></small>
    <p>Pay only once. If the recipient or amount differs, stop and call customer care. For amounts above your UPI limit, use a bank transfer.</p>
  </section>`;
}
function enableBankCopy(root) {
  for (const button of $$("[data-copy]",root)) button.onclick = async () => {
    const value = button.previousElementSibling;
    const note = $("#copy-note",root);
    try {
      await navigator.clipboard.writeText(value.textContent);
      note.textContent = button.getAttribute("aria-label").slice(5) + " copied.";
    } catch {
      note.textContent = "Select the number or code and use your device’s Copy option.";
    }
  };
}

function checkout() {
  const view = $("#checkout-view");
  if (!cart.length) {
    view.className = "";
    view.innerHTML = empty("Nothing to check out","Add a product to your bag to continue.");
    return;
  }
  $("#summary").innerHTML = summary(false);
  const {subtotal, productSavings, discount, total} = totals();
  const form = $("#order");
  const {phone,address,method,consent} = form.elements;
  const notice = $("#payment-notice"), status = $("#payment-status");
  const pay = $("#pay"), ask = $("#ask-order");
  const delivery = $("#delivery-details"), splitBox = $("#payment-split");
  const waNote = $("#wa-note");
  const available = canOrder(cart, products);
  const online = $("#online"), transfer = $("#transfer");
  // Start a fresh checkout with Razorpay first. A customer's later choice takes priority.
  online.disabled = false;
  method.value = "online";
  // A preview can show the bank option, but only a verified order can request a link.
  transfer.disabled = available;
  let canTransfer = false;
  let hasUPI = false;
  let mode = "off";
  let busy = false;
  let attempt;
  const waHelp = STORE.whatsapp ? "Review the draft and tap Send in WhatsApp. An enquiry does not confirm an order." :
    "WhatsApp will ask you to choose a contact. Check the recipient before sending.";
  if (gift) {
    $("#order-privacy", form).insertAdjacentHTML("beforebegin",
      '<label>Gift message (optional)<textarea name="giftMessage" rows="2" maxlength="180" placeholder="Write the message for the gift card"></textarea></label>');
    form.elements.giftMessage.value = giftNote;
    form.elements.giftMessage.oninput = event => {
      giftNote = event.target.value;
      save("note", giftNote);
    };
  }
  // Switching the plan requires fresh consent. The server checks it independently.
  const cod = $("#cod");
  $("#cod-choice").hidden = !COD_ENABLED;
  cod.disabled = !paymentPlan(total, "cod");
  if (!cod.disabled) $("#cod-hint").textContent = "Pay a non-refundable 20% advance via Razorpay and 80% in cash on delivery.";
  if (cod.disabled) {
    $("#cod-hint").textContent = COD_ENABLED ? "Available up to ₹50,000 after discounts. This order requires payment in full." :
      "Currently paused. Please pay in full before dispatch.";
  }
  function updateChoice(resetConsent = true) {
    const concierge = method.value === "concierge";
    const split = method.value === "cod" && !cod.disabled;
    const bank = method.value === "transfer" && !transfer.disabled;
    $("#advance-terms").hidden = !split;
    if (resetConsent || !split) consent.checked = false;
    consent.disabled = !split;
    consent.required = split;
    if (resetConsent) $(".draft",form)?.remove();
    // A disabled fieldset stays out of validation and the submitted form.
    delivery.hidden = delivery.disabled = concierge;
    notice.hidden = concierge;
    splitBox.hidden = $("#payment-links").hidden = concierge;
    $("#ask-label").textContent = concierge ? "Chat with a personal shopper" : "Ask on WhatsApp";
    waNote.textContent = (concierge ? "Your draft includes your bag and total only. " :
      "Your draft includes your delivery details. ") + waHelp;
    pay.hidden = concierge || (bank ? !canTransfer : mode === "off");
    pay.type = pay.hidden ? "button" : "submit";
    ask.classList.toggle("outline", !pay.hidden);
    if (concierge) {
      splitBox.innerHTML = "";
      return;
    }
    const plan = paymentPlan(total, split ? "cod" : "online");
    if (!plan) return;
    splitBox.innerHTML = split ?
      `<div class="row"><span>20% advance online</span><strong>${paiseText(plan.now)}</strong></div>
       <div class="row"><span>80% cash on delivery</span><strong>${paiseText(plan.delivery)}</strong></div>` :
      `<div class="row"><span>${bank ? "Total due" : "Full payment via Razorpay"}</span><strong>${paiseText(plan.now)}</strong></div>`;
    pay.textContent = (mode === "test" ? "Test payment · " : split ? "Pay advance · " : "Pay via Razorpay · ") + paiseText(plan.now);
    if (bank) pay.textContent = (hasUPI ? "Continue to payment · " : "Get payment link · ") + paiseText(plan.now);
  }
  for (const option of method) option.onchange = () => updateChoice();
  form.addEventListener("input", () => { $(".draft",form)?.remove(); });
  updateChoice();
  if (available) $("#bank-info").textContent = "Direct bank transfer is currently unavailable.";
  notice.textContent = available ? "Online payment is unavailable. Ask the boutique for assistance." :
    "An item is unavailable or exceeds stock. Edit your bag or ask us on WhatsApp. No payment will be collected.";
  if (available && !directFile && location.protocol === "https:") {
    notice.textContent = "Checking available payment methods…";
    $("#bank-info").textContent = "Checking payment options…";
    paymentAPI("config").then(config => {
      if (["live","test"].includes(config.mode)) mode = config.mode;
      $("#bank-info").textContent = "Bank transfers are currently unavailable.";
      if (config.transfer === true && mode !== "test") {
        canTransfer = true;
        transfer.disabled = false;
        hasUPI = config.qr === true;
        if (hasUPI) $("#bank-title").textContent = "UPI QR or bank transfer";
        $("#bank-info").textContent = hasUPI ?
          "Open your UPI app, scan the QR or use bank transfer. You’ll also receive a private payment link." :
          "Get a private payment link with your total and IndusInd Bank details.";
        if(config.hostedLink===true){
          $("#bank-title").textContent=hasUPI?"Razorpay link, UPI or bank transfer":"Razorpay link or bank transfer";
          $("#bank-info").textContent="Enter the exact order total on Royalranchluxury’s Razorpay page. Card and net banking availability depends on Razorpay. We verify payment before confirming your order.";
        }
        if (mode === "off") {
          if (method.value !== "concierge") method.value = "transfer";
          online.disabled = true;
          $("#online-choice").hidden = true;
          cod.disabled = true;
          $("#online-info").textContent = "Card payments and net banking through Razorpay are currently unavailable.";
          if (COD_ENABLED) $("#cod-hint").textContent = "Cash on delivery requires an online advance through Razorpay, which is currently unavailable.";
          notice.textContent = config.hostedLink===true ? "Enter your delivery details and continue to get an order reference and payment options." : hasUPI ? "Enter your delivery details and tap Continue to payment to see the UPI QR and bank details." :
            "Enter your delivery details to get a bank transfer link.";
        }
      }
      if (mode === "test") notice.textContent = "Razorpay test mode. Use test details only. No money will be collected.";
      if (mode === "live") notice.textContent = "";
      if (mode === "off" && transfer.disabled) notice.textContent = "Payments are unavailable. Ask the boutique for assistance.";
      // A slow configuration response must not clear a buyer's COD consent.
      updateChoice(false);
    }).catch(() => {
      $("#bank-info").textContent = "Reload this page to check payment options again.";
      notice.textContent = "Payment options could not load. Refresh the page or ask the boutique for help on WhatsApp.";
    });
  }
  phone.oninput = () => phone.setCustomValidity("");
  address.oninput = () => address.setCustomValidity("");

  function inform(text) {
    status.hidden = !text;
    status.textContent = text;
    if (text) status.focus();
  }
  function lock(active) {
    busy = active;
    for (const el of form.elements) {
      if (active && !el.disabled) { el.disabled = true; el.dataset.locked = "yes"; }
      else if (!active && el.dataset.locked) { el.disabled = false; delete el.dataset.locked; }
    }
  }
  // Never treat a browser callback as proof of payment.
  async function verify(order, response) {
    inform("Checking your payment with Razorpay…");
    try {
      const result = await paymentAPI("verify", {reference: order.reference, ...response});
      if (!result.captured || result.reference !== order.reference ||
          result.now !== order.now || result.delivery !== order.delivery || result.mode !== mode) throw Error();
      view.className = "panel stack pay-result";
      view.innerHTML = `<h2>${mode === "test" ? "Test completed · No charge" : result.delivery ? "Advance received" : "Payment received"}</h2>
        <p>Order reference <strong>${escapeHTML(result.reference)}</strong></p>
        <p>${mode === "test" ? "Test amount" : "Paid online"} · ${paiseText(result.now)}</p>
        ${result.delivery ? `<p>${mode === "test" ? "Test balance" : "Cash due on delivery"} · ${paiseText(result.delivery)}</p>` : ""}
        <a class="btn" href="shop.html">Continue shopping</a>`;
      if (mode === "live" && JSON.stringify(cart) === JSON.stringify(loadCart()) && promo === read("promo","")) {
        cart = [];
        saveCart();
      }
      view.scrollIntoView({block:"start"});
    } catch {
      inform("Payment confirmation is pending. Please don’t pay again. Save reference " + order.reference + " and check with customer care.");
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "text-link";
      retry.textContent = "Check payment again";
      retry.onclick = () => verify(order, response);
      status.append(document.createElement("br"),retry);
    }
  }
  function orderDetails(data) {
    const details = {
      cart, promo, method:data.method, consent:data.consent === "on",
      customer:data.customer.trim(), phone:data.phone.trim(), address:data.address.trim(),
      gift, note:gift ? data.giftMessage.trim() : "", expectedTotal:total,
      mode:data.method === "transfer" ? "transfer" : mode
    };
    // Reuse a reference if a request is retried without any changes.
    const snapshot = JSON.stringify(details);
    if (attempt?.snapshot !== snapshot) attempt = {snapshot, reference:crypto.randomUUID()};
    return {...details, reference:attempt.reference};
  }
  async function startTransfer(data, plan) {
    lock(true);
    inform("Checking your order…");
    try {
      const details = orderDetails(data);
      const order = await paymentAPI("transfer", details);
      if (order.reference !== details.reference || order.status !== "pending" ||
          order.now !== plan.now || order.delivery !== 0 || !order.beneficiary?.account) throw Error();
      const reference = escapeHTML(order.reference);
      const link = transferLink(order.reference);
      const html = `<p class="eyebrow">${order.beneficiary.paymentPage?"Awaiting payment confirmation":"Awaiting bank confirmation"}</p>
        <h2>Amount due · ${paiseText(order.now)}</h2>
        <p>Save your order reference <strong>${reference}</strong>. We’ll confirm your order after verifying receipt.</p>
        ${bankPanel(order.beneficiary, order.now)}
        <div class="transfer-links">
          <a class="text-link" href="${link}" target="_blank" rel="noopener noreferrer">Open payment link</a>
          <button type="button" class="text-link" id="copy-transfer">Copy payment link</button>
          <small id="transfer-feedback" role="status"></small>
        </div>
        <p>After paying, send your order reference and transaction number (UTR) to customer care.</p>
        <a class="btn" href="${waLink("Hello Royal Ranch, please verify payment for order " + order.reference + ". My payment ID or UTR is ")}" target="_blank" rel="noopener noreferrer">Share payment reference on WhatsApp</a>
        <a class="btn" href="${transferEmail(order.reference)}">Email transaction reference</a>
        <p>Already paid? Call ${phoneLink()} before trying again. Never share your PIN or OTP.</p>`;
      form.className = "stack bank-result";
      form.innerHTML = html;
      form.onsubmit = event => event.preventDefault();
      enableBankCopy(form);
      $("#copy-transfer",form).onclick = async () => {
        const feedback = $("#transfer-feedback",form);
        try {
          await navigator.clipboard.writeText(link);
          feedback.textContent = "Payment link copied. Share only with the person paying this order.";
        } catch {
          feedback.textContent = link;
        }
      };
      form.tabIndex = -1;
      form.focus();
      form.scrollIntoView({block:"start"});
    } catch (error) {
      lock(false);
      if(error.conflict) return inform("Stock or order details changed. Check your bag. If already debited, contact us before retrying.");
      inform("We couldn’t load the bank details. Please contact the boutique before sending any money.");
    }
  }
  async function startPayment(data, plan) {
    lock(true);
    inform("Preparing secure checkout…");
    let checking = false;
    try {
      await loadRazorpay();
      const details = orderDetails(data);
      const order = await paymentAPI("order", details);
      if (order.now !== plan.now || order.delivery !== plan.delivery || order.reference !== attempt.reference ||
          order.mode !== mode || !order.orderId || !order.keyId) throw Error();
      const options = {
        key: order.keyId, order_id: order.orderId, currency: "INR", amount: order.now,
        name: "Royal Ranch", description: plan.delivery ? "20% non-refundable advance" : "Full payment",
        prefill: { name: details.customer, contact: "+91" + details.phone.replace(/\D/g,"").slice(-10) },
        theme: { color: "#141310" },
        timeout: 720,
        // Razorpay decides which enabled methods are eligible for this order.
        config: { display: {
          blocks: { preferred: { name: "Pay online", instruments: [
            {method:"upi"}, {method:"card"}, {method:"netbanking"}
          ] } },
          sequence:["block.preferred"], preferences:{show_default_blocks:false}
        } },
        handler(response) {
          checking = true;
          verify(order, response);
        },
        modal: { ondismiss() {
          if (checking) return;
          lock(false);
          inform("Checkout closed. If you were debited, contact us before retrying. Reference " + order.reference);
        }}
      };
      inform("Order reference " + order.reference);
      new window.Razorpay(options).open();
    } catch (error) {
      lock(false);
      if(error.conflict) return inform("Stock or order details changed. Check your bag. If already debited, contact us before retrying.");
      inform("Checkout could not start. Review your bag or ask the boutique for help. If already debited, please don’t retry.");
    }
  }
  function bagForWhatsApp() {
    const lines = cart.map((line,i) => {
      const p = productById(line.id);
      const sale = p.originalPrice ? ` · ${p.discountPercent}% off` : "";
      return `${i+1}. ${p.name} (RR-${p.id}) · ${lineInfo(line)}${sale} · ${line.qty} × ${money(p.price)} = ${money(line.qty*p.price)}`;
    });
    if (productSavings) lines.push("Product savings included " + money(productSavings));
    if (discount) lines.push("Subtotal " + money(subtotal), "Discount " + promo + " −" + money(discount));
    lines.push("Total " + money(total));
    return lines.join("\n");
  }
  form.onsubmit = e => {
    e.preventDefault();
    if (busy) return;
    // The concierge never reads the delivery form, creates an order or calls a payment API.
    if (method.value === "concierge") {
      const message = [
        "Hello Royal Ranch, I’d like help from a personal shopper.",
        available ? "Please advise me on fit, availability and how to complete my purchase." :
          "This is a catalogue enquiry only. Please confirm availability and pricing.",
        "", bagForWhatsApp(), "", "No order placed or payment made through this enquiry."
      ].join("\n");
      return openWhatsApp(message, form);
    }
    const data = Object.fromEntries(new FormData(form));
    const digits = data.phone.replace(/[\s()+-]/g,"");
    if (!/^(?:91|0)?[6-9]\d{9}$/.test(digits)) {
      phone.setCustomValidity("Enter a 10-digit Indian mobile number, optionally with +91.");
      return phone.reportValidity();
    }
    if (data.address.trim().length < 8) {
      address.setCustomValidity("Please include your full delivery address.");
      return address.reportValidity();
    }
    const plan = paymentPlan(total, data.method);
    if (!plan || (data.method === "cod" && !consent.checked)) return inform("Please review your payment choice.");
    if (e.submitter === pay) {
      if (!available || pay.hidden) return inform("Payment is unavailable for this bag. Choose WhatsApp concierge for help.");
      if (data.method === "transfer") {
        if (!canTransfer || transfer.disabled) return inform("Bank transfer is unavailable for this bag.");
        return startTransfer(data,plan);
      }
      if (mode === "off") return inform("Razorpay is unavailable. Choose WhatsApp concierge for help.");
      return startPayment(data,plan);
    }
    const message = [
      available ? "Hello Royal Ranch, please help with this order." : "Royal Ranch catalogue enquiry only. Please confirm availability.", "", bagForWhatsApp(), "",
      data.method === "transfer" ? "Preference: full payment by " + (hasUPI ? "UPI or " : "") + "bank transfer for " + paiseText(plan.now) :
      plan.delivery ? "Preference: 20% non-refundable advance online " + paiseText(plan.now) +
        " and 80% cash on delivery " + paiseText(plan.delivery) : "Preference: full payment via Razorpay " + paiseText(plan.now),
      "No payment made through this request.",
      gift ? "Gift wrapping requested. " + data.giftMessage.trim() : null, "",
      "Name: " + data.customer.trim(), "Phone: " + data.phone.trim(),
      "Address: " + data.address.trim(), "",
      "Please confirm availability, shipping and the final amount."
    ].filter(line => line !== null).join("\n");
    openWhatsApp(message, form);
  };
}

// Concierge forms create drafts instead of claiming that a booking is confirmed.
function contact() {
  const form = $("#enquiry");
  const {topic, date, message} = form.elements;
  const businessTopics = {
    investors: "Tell us about yourself or your organisation and the company information you need. Please leave out documents and ID numbers.",
    franchise: "Include your city, retail experience and any location you have in mind. Please leave out documents and ID numbers."
  };
  const hint = $("#topic-hint");
  if ([...topic.options].some(o => o.value === params.get("topic"))) topic.value = params.get("topic");
  topic.onchange = () => {
    const appointment = topic.value === "appointment";
    hint.textContent = businessTopics[topic.value] || "";
    hint.hidden = !hint.textContent;
    $(".draft", form)?.remove();
    $("#appointment").hidden = !appointment;
    date.required = appointment;
    date.disabled = !appointment;
    date.min = new Date(Date.now()+330*60000).toISOString().slice(0,16);
  };
  topic.onchange();
  form.addEventListener("input", () => $(".draft", form)?.remove());
  message.oninput = () => message.setCustomValidity("");
  form.onsubmit = e => {
    e.preventDefault();
    if (!message.value.trim()) {
      message.setCustomValidity("Please add a short message.");
      return message.reportValidity();
    }
    const time = date.disabled ? "" : "\nPreferred time: " + date.value.replace("T"," ") + " IST";
    openWhatsApp("Hello Royal Ranch, this is " + form.elements.customer.value.trim() +
      ".\n" + topic.selectedOptions[0].textContent + time + "\n" + message.value.trim(), form);
  };
  $("#contacts").innerHTML = `
    <a class="text-link" href="${waLink("Hello Royal Ranch, I have a question.")}" target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
    <p>Phone · ${phoneLink() || "Coming soon"}</p>
    <p>Email · ${emailLink() || "Coming soon"}</p>
    <nav class="contact-social" aria-label="Social"><h3>Social</h3><div class="social-grid">${socialLinks()}</div></nav>
    ${STORE.whatsapp ? "" : "<small>Preview mode · WhatsApp opens the contact picker until the boutique number is connected.</small>"}`;
}
function tracking() {
  $("#track").onsubmit = e => {
    e.preventDefault();
    openWhatsApp("Hello Royal Ranch, please send an order update and tracking link for " + e.target.elements.reference.value.trim() + ".", e.target);
  };
}

// Page entry point. All scripts load after the HTML is ready.
function syncState() {
  cart = loadCart();
  saved = readList("wishlist").filter(id => productById(id));
  recent = readList("recent").filter(id => productById(id));
  promo = read("promo", "");
  gift = read("gift", false) === true;
  giftNote = String(read("note", ""));
  updateBadges();
  $$("[data-save]").forEach(b => b.setAttribute("aria-pressed", saved.includes(Number(b.dataset.save))));
  if (page === "cart") renderBag();
  if (page === "wishlist") showSaved();
  if (page === "account") showHistory();
}
// Optional first-party visit counts. Only event names and product IDs leave the
// page, never a visitor ID, page address, search words or checkout form fields.
let countAction = () => {};
function storeMeasurements() {
  if (directFile || location.protocol!=="https:" || ["review-admin","pay"].includes(page)) return;
  const browserOff = navigator.globalPrivacyControl || navigator.doNotTrack==="1";
  const optOut = $("#activity-choice");
  if (optOut) {
    optOut.checked = browserOff || read("noActivity",false);
    optOut.disabled = !!browserOff;
    optOut.onchange = () => { save("noActivity",optOut.checked); location.reload(); };
  }
  if(browserOff || read("noActivity",false)) return;
  const shown = new Set(), queue=[];
  let timer;
  function send(){
    clearTimeout(timer);
    if(read("noActivity",false)) { queue.length=0; return; }
    while(queue.length) {
      const body=JSON.stringify({events:queue.splice(0,24)});
      fetch("/api/store/metrics",{method:"POST",headers:{"Content-Type":"application/json"},
        body,keepalive:true,credentials:"omit",referrerPolicy:"origin"}).catch(()=>{});
    }
  }
  countAction = (kind,id=0) => {
    queue.push([kind,id]);
    if (queue.length>=24 || kind==="click" || kind==="bag") send();
    else { clearTimeout(timer); timer=setTimeout(send,450); }
  };
  const now=Date.now();
  try{
    const previous=Number(sessionStorage.getItem("royal.lastPage"));
    if(!previous || now-previous>1800000) countAction("visit");
    sessionStorage.setItem("royal.lastPage",String(now));
  }catch { /* A blocked session store still allows anonymous page counts. */ }
  countAction("page");
  const product=page==="product" && productById(document.body.dataset.productId ?? params.get("id") ?? 1);
  if(product) countAction("view",product.id);
  window.addEventListener("pagehide",send);
  document.addEventListener("visibilitychange",()=>{ if(document.hidden) send(); });
  document.addEventListener("click",event=>{
    const el=event.target.closest("[data-buy],a[href]");
    if(!el)return;
    const id=Number(el.dataset.buy || el.getAttribute("href")?.match(/(?:products\/rr-|product\.html\?id=)(\d+)/)?.[1]);
    if(byId.has(id))countAction("click",id);
  },true);
  if(!("IntersectionObserver" in window))return;
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const id=Number(entry.target.dataset.piece);
      if(entry.intersectionRatio<.5 || document.hidden || shown.has(id)) continue;
      shown.add(id);
      countAction("impression",id);
      observer.unobserve(entry.target);
    }
  },{threshold:.5});
  function scan(){
    observer.disconnect();
    for(const tile of $$("[data-piece]")) if(!shown.has(Number(tile.dataset.piece))) observer.observe(tile);
  }
  const changes=new MutationObserver(scan);
  for(const area of $$("#catalogue,#saved,#recent")) changes.observe(area,{childList:true});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)scan();});
  scan();
}

navigation();
footer();
homeScreenNavigation();
syncState();
$$("[data-icon]").forEach(el => el.innerHTML = icon(el.dataset.icon));
if (page === "index") home();
if (page === "shop") shop();
if (page === "product") productPage();
if (page === "checkout") checkout();
if (page === "pay") transferPage();
if (page === "contact") contact();
if (page === "tracking") tracking();
if (page === "size-guide") $("#sizes").innerHTML = sizeGuide();
loadRatings();
storeMeasurements();

// Back navigation and other tabs may bring back a cached page.
function refresh() {
  if (page === "checkout") {
    if (JSON.stringify(cart) !== JSON.stringify(loadCart()) || promo !== read("promo","") ||
      gift !== read("gift",false) || giftNote !== read("note","")) location.reload();
  } else syncState();
}
window.addEventListener("pageshow", event => { if (event.persisted) refresh(); });
window.addEventListener("storage", e => { if (e.key?.startsWith("royal.")) refresh(); });
