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
  cin: "U74101JH2024PTC022913",
  gstin: "20AAICE2786L1ZG",
  // Profile links used by navigation, contact and footer. Keep explore.html in sync.
  social: {
    Facebook: "https://www.facebook.com/profile.php?id=61587482413194",
    Instagram: "https://www.instagram.com/royal_ranch76/",
    LinkedIn: "https://www.linkedin.com/in/ayush-kumar-sharma-456253329/",
    X: "https://x.com/ElysianLimited",
    YouTube: "https://www.youtube.com/@royal_ranch",
    Pinterest: "https://www.pinterest.com/elysianthreadsprivatelimited/",
    Threads: "https://www.threads.com/@royal_ranch76",
    WhatsApp: "https://wa.me/919973010775"
  },
  offer: "5% to 30% off every style · Shop the offers"
};

// Helpers shared by every page. No server, importing or setup is needed.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
let boutiqueEvent=null;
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
// A direct purchase carries only an approved stock code and quantity.
// Rebuild the order from our catalogue. Never accept prices in a URL.
const solo = page==="checkout" && params.has("buy");
function directPurchase(query) {
  const sku=query.get("buy")||"", qty=Number(query.get("qty"));
  const p=productById(sku.split("-")[1]);
  const variant=p && inventoryFor(p).find(v=>v.sku===sku);
  if(!variant || !canBuyNow(p) || !Number.isInteger(qty) || qty<1 || qty>variant.units)return [];
  return [{id:p.id,size:variant.size,colour:variant.colour,qty}];
}
function loadCart() {
  if(solo)return directPurchase(params);
  return loadBag();
}
function loadBag() {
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
let gift = !solo && read("gift", false) === true;
let giftNote = "";

// Inline line icons scale cleanly on phones and work off-line.
const symbols = {
  bank:'<path d="M2 9h20L12 3 2 9zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20"/>',
  lock:'<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>',
  hosted:'<path d="M11 7l2-2a5 5 0 1 1 7 7l-3 3M13 17l-2 2a5 5 0 1 1-7-7l3-3m1 7 8-8"/>',
  youtube:'<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor"/>',
  pinterest:'<circle cx="12" cy="12" r="10"/><path d="M9 21l3-12M8 13C4 6 18 3 17 12c-.5 5-6 5-6 1"/>',
  threads:'<path d="M20 8C18 0 3 0 4 13s17 10 16 3c0-5-11-6-11-1 0 4 7 3 7-4 0-5-6-6-7-2"/>',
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
  dialog.onkeydown=null;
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
// These destinations and their exact profile addresses also work on Explore without scripts.
function socialLinks() {
  return Object.entries(STORE.social).map(([name,url])=>{
    const label=name==="LinkedIn"?"LinkedIn · Founder":name;
    return `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" aria-label="${label} (opens in a new tab)" title="${label}">${icon(name.toLowerCase())}<span>${label}</span></a>`;
  }).join("");
}
function storeAccess() {
  return `<a href="account.html">My Account</a>
    <a href="investors.html">Investors</a><a href="franchise.html">Franchise</a>
    <a href="admin.html#portal">Partner portal</a>`;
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
  if(page==="utility")return;
  const links = [["Home","index.html"],["Shop","shop.html"],["Winter","winter.html"],["Summer","summer.html"],...categories.map(c => [c,categoryLink(c)])];
  let current = page === "index" ? "Home" : "";
  if (page === "shop") current = params.get("category") || document.body.dataset.category || "Shop";
  current = seasons[document.body.dataset.season]?.name || current;
  const edits=`<a href="collections.html">Luxury Collections</a><a href="collections.html#unisex">Unisex</a><a href="designers.html">Designer directory</a><a href="offers.html">Special Offers</a><a href="shop.html?group=Handbags">Handbags</a><a href="shop.html?collection=New+Arrivals">New Arrivals</a><a href="compare.html">Compare</a><a href="mens-sneakers.html">Men’s Sneakers</a><a href="womens-footwear.html">Women’s Footwear</a>`;
  const explore=`<a href="explore.html"${page==="explore"?' aria-current="page"':""}>Explore</a>`;
  const menu = links.map(([text, url]) => `<a href="${url}" ${current === text ? 'aria-current="page"' : ""}>${text}</a>`).join("");
  $("#masthead").innerHTML = `
    <div class="announcement"><a href="shop.html?collection=Special+Offers">${escapeHTML(STORE.offer)}</a></div>
    <div class="bar">
      <div class="mobile-tools">
        <button class="icon-btn" id="menu" aria-label="Open menu">${icon("menu")}</button>
        <button class="icon-btn search-trigger" aria-label="Search">${icon("search")}</button>
      </div>
      ${logo()}
      <nav class="desktop-menu" aria-label="Main navigation">${menu}<details class="mega"><summary>Explore</summary>
        <div class="mega-body"><div><strong>Collections</strong>${edits}</div>
        <div><strong>Services</strong><a href="support.html">Support centre</a>${explore}<a href="contact.html?topic=appointment">Private appointments</a><a href="tracking.html">Track order</a><a href="size-guide.html">Size guide</a><a href="product-care.html">Product care</a><a href="wholesale.html">Wholesale</a></div>
        <a href="offers.html"><img src="images/campaign-2.webp" width="1396" height="555" alt="Black handbag and gold accessories" loading="lazy">The Accessories Edit</a></div></details></nav>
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
    <nav class="drawer-links drawer-grid" aria-label="Shop and services">${menu}${edits}
      <a href="shop.html?collection=New+Arrivals">New Arrivals</a><a href="womens-footwear.html">Women’s footwear</a><a href="mens-sneakers.html">Men’s sneakers</a>
      <a href="support.html">Support centre</a><a href="lookbook.html">Collections</a><a href="about.html">About Us</a><a href="contact.html">Contact Us</a>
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
  if (/\b(staff|admin)\b/.test(q))return "Team members can sign in using the private management link supplied by the owner.";
  if (/\binvestors?\b/.test(q))return link("investors.html","Investor information and enquiries");
  if (/\bfranchise\b/.test(q))return link("franchise.html","Franchise terms, documents and enquiries");
  if (/\b(account|login|sign in)\b/.test(q))return link("account.html","My Account")+" lets you check your orders and delivery updates.";
  if (/\b(return\w*|refund\w*|exchange\w*)\b/.test(q))return "Easy returns are available within 7 days of delivery for every item. We do not offer exchanges. "+link("contact.html?topic=delivery","Start a return");
  if (/\b(cod|pay on delivery|cash on delivery)\b/.test(q))return "Pay on Delivery is unavailable for all items. Pay in full at checkout before dispatch.";
  if (/\b(payment\w*|pay|upi|cards?|net ?banking|razorpay|debited)\b/.test(q))return "Save your order reference before paying. Razorpay shows eligible methods on its payment page. For manual payments, send the payment ID or UTR to customer care for verification. If debited, contact us before trying again. "+link("faq.html#payments","Payment help");
  if (/\b(offers?|discount\w*|coupons?|royal10)\b/.test(q))return "Use ROYAL10 for up to 10% off eligible items. Combined savings are capped at 30% per item. "+link("cart.html","Open bag");
  if (/\b(track\w*|order\w*|deliver\w*|ship\w*)\b/.test(q))return "Sign in to see your orders, or use your order reference to ask the team. "+link("account.html","My Account")+" · "+link("tracking.html","Track an order");
  if (/\b(siz\w*|fit|measure\w*)\b/.test(q))return "Select a size on the product page to check stock. Shoes use India / UK sizing. "+link("size-guide.html","See the size guide");
  if (/\b(social|facebook|instagram|linkedin|twitter|x)\b/.test(q))return "Find us on Facebook, Instagram, LinkedIn and X. "+link("explore.html#profiles-title","Social profiles");
  if (/\b(stock|availability)\b/.test(q))return "Select your size to check stock. "+link("shop.html","Find a style");
  const term=q.replace(/^(show me|show|find|search for|search|i want|i need|do you have)\s+/,"").replace(/[?!]+$/,"").trim();
  if(term.length>=2) {
    const hits=products.filter(p=>matchesSearch(p,term));
    if (hits.length) return "You might like"+hits.slice(0,3).map(p=>`<br>${link(productLink(p),p.name)} · ${money(p.price)}`).join("")+
      (hits.length>3?"<br>"+link("shop.html?q="+encodeURIComponent(term),"See all "+hits.length+" matches"):"");
  }
  return "Try a product name, colour or stock code, or ask about sizing, delivery or returns. For personal assistance, choose WhatsApp below.";
}

// On-device product search. Index verified catalogue text, no tokens or customer uploads.
const translations=[
 [/महिलाओं|महिला|लेडीज|महिलाएं|औरत/g,"women"],[/पुरुषों|पुरुष|आदमी/g,"men"],[/बच्चों|बच्चे/g,"kids"],
 [/साड़ी|साडी/g,"saree"],[/जूते|जूता/g,"shoes"],[/जैकेट/g,"jacket"],[/गाउन/g,"gown"],[/ड्रेस/g,"dress"],[/शादी/g,"wedding"],
 [/काले|काला|काली|noir|negro/g,"black"],[/नीले|नीली|नीला|azul|bleu/g,"blue"],[/लाल|rouge|rojo/g,"red"],[/सफेद|blanc|blanco/g,"white"],
 [/से कम|तक|moins de|menos de/g,"under"],[/जाड़े|सर्दी/g,"winter"],[/गर्मी/g,"summer"],
 [/\b(zapatos|chaussures)\b/g,"shoes"],[/\b(robes?|vestidos?)\b/g,"dress"],[/\b(femme|mujer)\b/g,"women"],[/\b(homme|hombre)\b/g,"men"]];
function languageQuery(q){
  return translations.reduce((v,[p,w])=>v.replace(p," "+w+" "),q.toLowerCase()).trim();
}
// Small nearest-neighbour model trained from the approved style names. Use only
// for a likely typo with no exact match. Prices, sizes and policies never come from it.
function typoMatches(query){
  if(!/^[a-zA-Z]{5,24}$/.test(query))return [];
  const trigrams=word=>new Set((" "+word+" ").match(/(?=(...))/g)?.map((_,i)=>(" "+word+" ").slice(i,i+3))||[]);
  const sample=trigrams(query.toLowerCase());
  const score=word=>{
    const features=trigrams(word);
    return [...features].filter(part=>sample.has(part)).length/Math.sqrt(features.size*sample.size);
  };
  return products.map(p=>({p,weight:Math.max(...p.name.toLowerCase().split(/\W+/).filter(w=>w.length>=4).map(score))}))
    .filter(x=>x.weight>=.57).sort((a,b)=>b.weight-a.weight).map(x=>x.p);
}

function budgetSearch(input){
  const q=languageQuery(input).replace(/[,₹]/g,"");
  const budget=q.match(/(?:under|below|budget|up to|max)\s*(\d+(?:\.\d+)?)\s*(lakhs?|lakh|k)?\b/i)||q.match(/(\d+(?:\.\d+)?)\s*(lakhs?|k)?\s*under/);
  const max=budget?Number(budget[1])*(budget[2]==="k"?1000:budget[2]?100000:1):Infinity;
  const words=q.replace(budget?.[0]||"","").replace(/[’']s\b/g,"").split(/[^a-z0-9-]+/).filter(w=>w.length>1&&!/^(show|me|for|my|like|something|with|need|want|find|looking|the|please|wear|would|suggest|style|recommend|in|up|to|can|you|and|rupees|under|rs|inr)$/.test(w));
  const selected=words.map(w=>({mens:"men",womens:"women",ladies:"women",shoes:"footwear",shoe:"footwear",trainers:"sneakers",bags:"bag",dresses:"dress",jackets:"jacket",sarees:"saree"}[w]||w));
  if(!selected.length&&!budget)return [];
  return products.filter(p=>{
    if(p.price>max)return false;
    const text=[p.name,p.collection,p.category,p.tags,p.tier,...p.colours,p.specs?.Upper].join(" ").toLowerCase();
    return selected.every(w=>w==="footwear"?p.category==="Footwear":w==="men"||w==="women"?shoeDepartment(p).toLowerCase()===w:text.includes(w));
  }).sort((a,b)=>Number(recent.includes(b.id))-Number(recent.includes(a.id))||a.price-b.price);
}
// Voice input is initiated only by a shopper. Some browsers send speech to their provider.
function voiceButton(button,input,submit,lang){
  const Recognizer=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognizer){button.hidden=true;return;}
  button.onclick=()=>{
    const r=new Recognizer();r.lang=lang.value||"en-IN";
    r.onresult=e=>{input.value=e.results[0][0].transcript;submit();};
    r.onerror=()=>toast("Speech unavailable. Please type your search.");
    r.onend=()=>button.disabled=false;
    button.disabled=true;
    try{r.start();}catch{button.disabled=false;}
  };
}
function speechMarkup(){
  return `<div class="voice-row"><select aria-label="Speech language"><option value="en-IN">English</option><option value="hi-IN">हिन्दी</option><option value="fr-FR">Français</option><option value="es-ES">Español</option></select><button type="button" class="text-link voice">Voice search</button></div>`;
}
function assistantReply(query,item){
  const hi=/[\u0900-\u097f]/.test(query);
  if(hi){
    if(/रिटर्न|वापस|वापसी|बदल/.test(query))return 'डिलीवरी के 7 दिनों के भीतर वापसी उपलब्ध है। एक्सचेंज उपलब्ध नहीं है। <a href="returns.html">वापसी नीति</a>';
    if(/ऑर्डर|डिलीवरी|ट्रैक/.test(query))return '<a href="tracking.html">अपना ऑर्डर यहाँ देखें</a>। ऑर्डर नंबर और मोबाइल नंबर केवल सुरक्षित फ़ॉर्म में डालें।';
    if(/साइज|साइज़|माप/.test(query))return '<a href="size-guide.html">साइज़ गाइड देखें</a>। उपलब्धता जानने के लिए उत्पाद पर अपना साइज़ चुनें।';
    if(/ऑफर|छूट/.test(query))return 'हर उत्पाद पर 5% से 30% तक छूट। ROYAL10 के साथ भी कुल छूट अधिकतम 30% है।';
    if(/पेमेंट|भुगतान/.test(query))return 'डिस्पैच से पहले पूरा भुगतान करना होता है। कैश ऑन डिलीवरी उपलब्ध नहीं है।';
  }
  if(/track(ing)?|order status/i.test(query))return '<a href="tracking.html">Track your order and print a summary</a>. Enter your details on the secure tracking page.';
  if(/compare|तुलना/i.test(query))return '<a href="compare.html">Compare saved choices</a> · Choose Compare on up to four pieces.';
  if(/appointment|stylist|अपॉइंटमेंट/i.test(query))return '<a href="contact.html?topic=appointment">Request a private appointment</a>';
  if(/cart|shopping bag|basket/i.test(query))return '<a href="cart.html">Open your bag</a> to review quantities and savings.';
  if(/\b(pin|otp|password|cvv)\b|\d{9,}/i.test(query))return shopAnswer(query,item);
  const candidates=budgetSearch(query);
  const hits=(candidates.length?candidates:typoMatches(query)).slice(0,3);
  if(!hits.length && /under|budget|below|से कम|तक/.test(query))return hi?"इस बजट में कोई मेल नहीं मिला।":"No matches for those details. Try a different budget, colour or style.";
  if(hits.length){
    const links=hits.map(p=>`<br><a href="${productLink(p)}">${escapeHTML(p.name)}</a> · ${money(p.price)} <span data-lookup="${p.id}"></span>`).join("");
    return (hi?"आपके लिए चुने गए विकल्प":"Pieces to consider")+links+"<br>"+(hi?"साइज़ चुनने के लिए उत्पाद खोलें।":escapeHTML(highlights(hits[0])[1]));
  }
  return hi?'रंग, बजट या उत्पाद बताइए। हमारी टीम से बात करने के लिए WhatsApp चुनें।':shopAnswer(query,item);
}
async function stockAnswers(answer){
  if(directFile)return;
  for(const label of $$("[data-lookup]",answer)){
    try{
      const p=productById(label.dataset.lookup);
      const res=await fetch("/api/payments/inventory?id="+p.id,{cache:"no-store"});
      if(!res.ok)continue;
      const {stock}=await res.json();
      const sizes=inventoryFor(p).filter(v=>stock[v.sku]>0).map(v=>v.size);
      label.textContent=sizes.length?" · "+sizes.join(", "):" · Sold out";
    }catch{/* The product page can retry a stock check. */}
  }
}
// Find close colour matches using the middle of a photo. No camera images leave this tab.
async function imageMatches(file,results){
  if(!file)return;
  if(file.size>10000000||!["image/png","image/webp","image/jpeg"].includes(file.type)){results.textContent="Choose a JPEG, PNG or WebP smaller than 10 MB.";return;}
  try{
    const source=await createImageBitmap(file);
    const c=document.createElement("canvas");c.width=c.height=32;
    const ctx=c.getContext("2d");ctx.drawImage(source,0,0,32,32);source.close();
    const bytes=ctx.getImageData(10,10,12,12).data,rgb=[0,0,0];
    for(let i=0;i<bytes.length;i+=4)for(let k=0;k<3;k++)rgb[k]+=bytes[i+k]/144;
    const colours={black:[22,22,24],white:[249,250,250],ivory:[242,230,205],gold:[203,165,77],silver:[188,192,195],blue:[50,80,176],navy:[26,40,76],camel:[170,118,71],tan:[189,132,85],red:[180,32,43],burgundy:[95,20,36],brown:[101,60,43],grey:[115,116,120],pink:[218,140,166],green:[46,106,78],emerald:[10,94,62],beige:[211,189,155],cream:[246,231,195],champagne:[220,194,150],purple:[122,64,146]};
    const distance=p=>Math.min(...Object.entries(colours).filter(([key])=>p.colours[0].toLowerCase().includes(key)).map(([,tone])=>tone.reduce((a,v,k)=>a+(v-rgb[k])**2,0)));
    const picks=products.filter(p=>isFinite(distance(p))).sort((a,b)=>distance(a)-distance(b)).slice(0,6);
    results.innerHTML='<p>Approximate matches by colour</p>'+picks.map(p=>`<a class="suggestion" href="${productLink(p)}">${itemImage(p)}<span>${escapeHTML(p.name)} · ${escapeHTML(p.colours[0])}</span></a>`).join("");
  }catch{results.textContent="Unable to read that photo. Try a different image.";}
}
// The directory identifies postal areas only. Live courier responses are optional.
let pinRead=0;
// A PIN is specific to this browsing tab. Never save a street or contact here.
const sessionPinKey="royal.deliveryPin";
function sessionPin(){
  try{
    const code=sessionStorage.getItem(sessionPinKey);
    return validPin(code)?code:"";
  }catch{return "";}
}
function rememberPin(code){
  try{
    if(validPin(code))sessionStorage.setItem(sessionPinKey,code);
    else sessionStorage.removeItem(sessionPinKey);
  }catch{/* Checkout still works without browser storage. */}
}
function pinControl(){
  if(page==="checkout")return $("#order")?.elements.pin;
  return $(({product:"#postcode",cart:"#bag-pin",compare:"#compare-pin"})[page]||"#postcode");
}
function changePin(result){
  const button=result.querySelector(".change-pin");
  if(button)button.onclick=()=>{
    const input=pinControl();
    if(!input)return;
    input.value="";
    input.dispatchEvent(new Event("input",{bubbles:true}));
    input.focus();
  };
}
function restorePin(){
  if(!["product","cart","compare","checkout"].includes(page))return;
  const input=pinControl(),pin=sessionPin();
  if(!input||input.value===pin)return;
  // Don't silently change a shopper's existing delivery address on back navigation.
  if(page==="checkout"&&$("#order").elements.address.value)return;
  input.value=pin;input.dispatchEvent(new Event("input",{bubbles:true}));
}
// Keep only short-lived postal results in memory. No street addresses or personal data.
const postalCache=new Map();
function fillLocation(data,reset=false){
  const fields=$("#order")?.elements;
  if(!fields?.city)return;
  for(const [key,value] of Object.entries({city:data.city,district:data.district,region:data.state})){
    const input=fields[key];
    if(reset||!input.value||input.value===input.dataset.suggested){
      input.value=input.dataset.suggested=value&&!value.includes(" / ")?value:"";
    }
  }
}
function completeStreet(data){
  // Saved addresses may already contain the city, district and state.
  let street=data.address.trim();
  for(const place of [data.city,data.district,data.region]){
    if(place?.trim()&&!street.toLowerCase().split(/[,;\n]+/).some(x=>x.trim()===place.trim().toLowerCase()))street+=", "+place.trim();
  }
  return street;
}
// Only a category and an approved product identifier leave the browser.
// Never forward error messages, input values, private codes, URLs or PINs.
const reportedIssues=new Set();
function reportShoppingIssue(kind,id=0){
  if(directFile||location.protocol!=="https:"||typeof fetch!=="function")return;
  const product=productById(id||document.body.dataset.productId)?.id||0;
  const area=["shop","product","checkout","cart","tracking","account","index","pay","compare"].includes(page)?page:"other";
  const key=kind+"-"+product;
  if(reportedIssues.has(key)||reportedIssues.size>=6)return;
  reportedIssues.add(key);
  const send=async retry=>{
    try{
      const r=await fetch("/api/report",{method:"POST",credentials:"omit",referrerPolicy:"origin",
        headers:{"X-Store-Report":"1","Content-Type":"application/json"},
        body:JSON.stringify({kind,area,product}),keepalive:true});
      if(r.status<500)return;
    }catch{/* Retry once. Never interrupt a purchase. */}
    if(retry)setTimeout(()=>send(false),4000);
  };
  send(true);
}
if(typeof window!=="undefined"&&typeof window.addEventListener==="function"){
  window.addEventListener("error",event=>{
    if(event.target?.tagName==="IMG"&&event.target.closest("main")){
      reportShoppingIssue("image",event.target.closest("[data-product-id]")?.dataset.productId);
    }else if(event.target===window&&["product","cart","checkout"].includes(page))reportShoppingIssue(page);
  },true);
}

async function showPin(code,result){
  const seq=++pinRead;
  code=code.trim();
  if(!result)return;
  rememberPin(code);
  if(page==="compare")$$("[data-time-cell],[data-shipping-cell],[data-eta-cell]").forEach(el=>el.textContent="Check your PIN above");
  if(result.id==="delivery-check"&&result.dataset.lastPin!==code){
    if(result.dataset.lastPin?.length===6)fillLocation({},true);
    result.dataset.lastPin=code;
  }
  if(!validPin(code)){if(code.length===6)reportShoppingIssue("pin");result.textContent=code.length===6?"PIN not listed. Contact us to check delivery.":"Enter a six-digit Indian PIN.";return;}
  result.textContent="Looking up the postal area…";
  try{
    const cached=postalCache.get(code);
    const d=cached&&cached.until>Date.now()?cached.value:await customerTool("delivery",{pin:code});
    if(seq!==pinRead)return;
    if(!d||d.pin!==code)throw new Error("PIN unavailable");
    if(d.source==="directory"&&d.prepaid===null&&cached?.value!==d)postalCache.set(code,{value:d,until:Date.now()+120000});
    if(result.id==="delivery-check")fillLocation(d);
    const answer=v=>v===true?"Available":v===false?"Unavailable":"Confirm with us";
    const date=v=>v?new Date(v+"T12:00:00+05:30").toLocaleDateString("en-IN",{month:"short",day:"numeric",year:"numeric",timeZone:"Asia/Kolkata"}):"To confirm";
    const confirmed=d.source!=="directory"&&d.prepaid===true&&d.standard!==false&&d.remote!==true;
    const rows=[
      ["Postal PIN","Valid"],["City or town",d.city||"Confirm manually"],["District",d.district||"Confirm manually"],
      ["State",d.state],["Country",d.country],["Standard delivery",answer(d.standard)],["Remote-area restrictions",d.remote===true?"Contact the boutique":d.remote===false?"None reported":"To confirm"],
      ["Courier",confirmed?d.source:"To confirm"],["Prepaid delivery",answer(d.prepaid)],["Cash on delivery","Unavailable"],
      ["Estimated dispatch",date(confirmed&&d.dispatch)],["Estimated delivery",date(confirmed&&d.eta)],
      ["Duration",!confirmed||d.days==null?"To confirm":d.days===0?"Today":d.days+" day"+(d.days===1?"":"s")],
      ["Shipping",d.charge===0?"Included":d.charge>0?money(d.charge)+" · Contact us":"Confirm before paying"],
      ["Express delivery",answer(d.express)],["Return pickup",answer(d.pickup)]];
    if(d.prepaid===false||d.standard===false)reportShoppingIssue("shipping");
    const held=d.remote===true||d.standard===false||d.prepaid===false||d.charge>0;
    const status=d.prepaid===false||d.standard===false?"Delivery is unavailable for this PIN. Try a different PIN.":held?"Contact customer care to confirm delivery restrictions or charges.":confirmed?"Prepaid delivery available":"Delivery availability cannot currently be confirmed. Check with us before paying.";
    if(page==="compare"){
      $$("[data-time-cell]").forEach(cell=>cell.textContent=rows.find(r=>r[0]==="Duration")[1]);
      $$("[data-eta-cell]").forEach(cell=>cell.textContent=date(confirmed&&d.eta));
      $$("[data-shipping-cell]").forEach(cell=>cell.textContent=rows.find(r=>r[0]==="Shipping")[1]);
    }
    result.innerHTML=`<span class="pin-panel"><strong>${escapeHTML(d.area)}, ${escapeHTML(d.state)} · ${code}</strong>
      <button type="button" class="change-pin">Change PIN</button><span>${status} · ${d.source==="directory"?"Postal directory only":escapeHTML(d.source)}</span>
      ${rows.map(([label,value])=>`<span class="pin-line"><span>${label}</span><b>${escapeHTML(value)}</b></span>`).join("")}
      <a class="text-link" target="_blank" rel="noopener" href="${waLink("Please confirm delivery, shipping charges and pickup for PIN "+code+".")}">Confirm delivery with Royal Ranch</a></span>`;
  }catch{
    if(seq!==pinRead)return;
    reportShoppingIssue("shipping");
    result.innerHTML='<span class="pin-panel">PIN listed. Delivery availability cannot currently be confirmed. Please contact us before paying. <button type="button" class="change-pin">Change PIN</button></span>';
  }
  changePin(result);
}

// Group by audience and product use before ranking. Similar colours alone
// never allow two different kinds of product into the same comparison.
function comparisonFamily(p){
  const audience=shoeDepartment(p);
  let group=styleGroup(p);
  if(p.category==="Footwear"){
    if(/sneakers/i.test(group))group="Sneakers";
    if(audience==="Women"&&["Juttis & mojaris","Flats & Mary Janes"].includes(group))group="Flat shoes";
    if(audience==="Women"&&["Sandals","Heels & pumps"].includes(group))group="Heels and sandals";
  }
  if(p.category==="Accessories"){
    if(group==="Scarves, hats & gloves")group=/glove/i.test(p.name)?"Gloves":/hat|cap|beanie/i.test(p.name)?"Hats":"Scarves";
    if(group==="Jewellery & cufflinks")group=/earring|jhumka/i.test(p.name)?"Earrings":/pendant|choker/i.test(p.name)?"Necklaces":/cufflink/i.test(p.name)?"Cufflinks":"Wrist jewellery";
  }
  if(["Hoodies & sweatshirts","Sweaters & cardigans"].includes(group))group="Sweaters and sweatshirts";
  return [p.category,audience,group].join("|");
}
function compareLabel(p){
  const [,audience,group]=comparisonFamily(p).split("|");
  return ["Women","Men","Kids"].includes(audience)?audience+" · "+group:group;
}
function eligiblePair(a,b){
  return !!(a&&b&&a.id!==b.id&&comparisonFamily(a)===comparisonFamily(b));
}
function comparisonSelection(){
  const ids=unique(readList("compare").map(Number)).filter(id=>productById(id)?.verified);
  if(!ids.length)return [];
  const first=productById(ids[0]);
  return ids.filter(id=>id===first.id||eligiblePair(first,productById(id))).slice(0,4);
}
function styleSimilarity(a,b){
  const tokens=p=>new Set([p.name,...p.features].join(" ").toLowerCase().match(/[a-z]{3,}/g)||[]);
  const left=tokens(a),right=tokens(b);
  const common=[...left].filter(word=>right.has(word)).length;
  const shape=styleGroup(a)===styleGroup(b)?9:0;
  const priceFit=8*Math.min(a.price,b.price)/Math.max(a.price,b.price);
  const design=6*common/Math.max(left.size,right.size,1)+(a.collection===b.collection?2:0);
  const fabric=p=>p.specs?.Upper||p.specs?.Material||p.name.match(/\b(?:silk|velvet|leather|linen|cotton|suede|denim|wool|cashmere|satin)\b/i)?.[0].toLowerCase();
  const material=fabric(a)&&fabric(a)===fabric(b)?6:0;
  const details=["Closure","Sole","Toe","Pattern","Occasion","Insole"].filter(k=>a.specs?.[k]&&a.specs[k]===b.specs?.[k]).length;
  return shape+priceFit+design+material+details+(a.colours[0]===b.colours[0]?1:0);
}
function similarStyles(anchor,excluded=[anchor.id]){
  return products.filter(p=>p.verified&&!excluded.includes(p.id)&&eligiblePair(anchor,p)&&p.availability==="InStock"&&stockLabel(p,"")!=="Out of stock")
    .map(p=>({p,score:styleSimilarity(anchor,p)}))
    .sort((a,b)=>b.score-a.score||a.p.id-b.p.id).map(v=>v.p);
}
function comparisonChoices(items,title){
  if(!items.length)return "";
  return `<section class="compare-picks"><h2>${title}</h2><div>${items.map(p=>`<article>
    <a href="${productLink(p)}">${itemImage(p)}<span><small>${escapeHTML(compareLabel(p))}</small><strong>${escapeHTML(p.name)}</strong>${money(p.price)}</span></a>
    <button type="button" class="text-link" data-compare="${p.id}" aria-label="Add ${escapeHTML(p.name)} to compare">Add to Compare</button>
    </article>`).join("")}</div></section>`;
}
function comparisonStart(){
  const seeds=[["Men","Sneakers"],["Women","Heels & pumps"],["Accessories","Handbags"],["Women","Sarees"]];
  return seeds.map(([who,group])=>products.find(p=>shoeDepartment(p)===who&&styleGroup(p)===group&&p.verified&&
    p.availability==="InStock"&&stockLabel(p,"")!=="Out of stock"&&similarStyles(p).length)).filter(Boolean);
}
function comparePage(){
  const area=$("#comparison");
  const ids=comparisonSelection(),list=ids.map(productById);
  const oldList=readList("compare");
  if(JSON.stringify(ids)!==JSON.stringify(oldList))save("compare",ids);
  if(!list.length){
    area.innerHTML=`<div class="compare-start"><p>Choose a first style. We’ll suggest similar options from the same collection of products.</p>
      <a href="shop.html" class="btn outline">Browse the shop</a></div>${comparisonChoices(comparisonStart(),"Start with a style")}`;
    return;
  }
  const picks=list.length<4?similarStyles(list[0],ids).slice(0,4):[];
  const choices=comparisonChoices(picks,"Similar styles to compare");
  if(list.length===1){
    const p=list[0];
    area.innerHTML=`<div class="compare-first"><a href="${productLink(p)}">${itemImage(p)}</a>
    <div><p class="eyebrow">${escapeHTML(compareLabel(p))}</p><h2>${escapeHTML(p.name)}</h2><p>${money(p.price)} · ${escapeHTML(p.colours[0])}</p>
    <button type="button" class="text-link" data-compare="${p.id}">Remove</button></div></div>
    ${choices||'<p class="compare-start">No similar styles are currently available. Remove this selection to start again.</p>'}`;
    return;
  }

  const specs=list.map(p=>Object.fromEntries(specifications(p)));
  const sizes=list.map(p=>inventoryFor(p).filter(v=>availableUnits.get(v.sku)>0));
  const known=list.map(p=>inventoryFor(p).every(v=>availableUnits.has(v.sku)));
  const rows=[];
  function field(label,read){
    const values=list.map((p,i)=>String(read(p,specs[i],i)||"Not specified"));
    const different=!["Style ID","Size and SKU","Product description"].includes(label)&&new Set(values).size>1;
    rows.push(`<tr class="${different?"different":"same"}"><th scope="row">${escapeHTML(label)}</th>${values.map(v=>`<td${label==="Delivery duration"?" data-time-cell":label==="Shipping charges"?" data-shipping-cell":label==="Estimated delivery"?" data-eta-cell":""}>${escapeHTML(v)}</td>`).join("")}</tr>`);
  }
  field("Brand",()=>"Royal Ranch");field("Product category",p=>[shoeDepartment(p),styleGroup(p)].join(" · "));field("Style ID",p=>"RR-"+p.id);
  field("Selling price",p=>money(p.price));field("MRP",p=>money(p.originalPrice));
  field("Discount",p=>p.discountPercent+"%");field("Savings",p=>money(p.originalPrice-p.price));
  field("Available sizes",(p,s,i)=>known[i]?sizes[i].map(v=>v.size).join(", ")||"Sold out":"Check sizes");
  field("Stock availability",(p,s,i)=>known[i]?sizes[i].length?"In stock":"Out of stock":"Check on product page");
  field("Product colour",p=>p.colours[0]);
  field("Material",(p,s)=>s.Material||s.Upper||s.Composition);
  const specific=[
    ["Upper material","Upper"],["Sole material","Sole"],["Inner material","Lining"],["Closure type","Closure"],["Toe shape","Toe"],["Heel type","Heel"],
    ["Insole","Insole"],["Pattern","Pattern"],["Weight","Weight"],["Dimensions","Dimensions"],["Comfort features","Comfort"],["Occasion","Occasion"],
    ["Country of origin","Origin"],["Care instructions","Care"],["Warranty","Warranty"]];
  for(const [label,key] of specific)field(label,(p,s)=>s[key]||s[label]);
  field("Product specifications",p=>p.features.join(" · "));
  field("Product description",p=>p.description);
  const covered=new Set(["Category","Style","Colour","Sizes","Brand","Material","Composition","Composition and origin",...specific.flat()]);
  for(const key of [...new Set(specs.flatMap(s=>Object.keys(s)))].filter(k=>!covered.has(k)))field(key,(_,s)=>s[key]);
  field("Customer ratings · Verified reviews",p=>{const r=verifiedRatings.get(p.id);return r?r.average.toFixed(1)+" / 5 · "+r.count+" reviews":"No verified rating shown";});
  field("Delivery duration",()=>"Check your PIN above");field("Shipping timeline",()=>"Shipping Within 7 Days · Dispatch target after payment and courier confirmation");
  field("Estimated delivery",()=>"Check your PIN above");field("Shipping charges",()=>"Confirm before payment");
  field("Return eligibility",()=>"Within 7 days of delivery");field("Exchanges",()=>"Unavailable");
  field("Size and SKU",p=>inventoryFor(p).map(v=>v.size+" · "+v.sku).join("\n"));
  const heading=list.map((p,i)=>`<th scope="col"><a href="${productLink(p)}">${itemImage(p)}<strong>${escapeHTML(p.name)}</strong></a>
    <button class="text-link" type="button" data-inspect="${p.id}" aria-label="Zoom in on ${escapeHTML(p.name)}">Zoom</button>
    <button class="text-link" data-compare="${p.id}" aria-label="Remove ${escapeHTML(p.name)}">Remove</button></th>`);
  const actions=list.map((p,i)=>known[i]&&!sizes[i].length?`<td><a class="text-link" href="${productLink(p)}">Size alerts</a></td>`:
    `<td><button class="btn" data-buy="${p.id}">Buy now</button><button type="button" class="btn outline" data-preview="${p.id}" data-bag-first="true">Add to cart</button></td>`);
  const checked=area.querySelector?.("#only-differences")?.checked;
  const old=area.querySelector?.(".compare-scroll")?.scrollLeft||0;
  const top=area.querySelector?.(".compare-scroll")?.scrollTop||0;
  const remembered=area.querySelector?.("#compare-pin")?.value??sessionPin();
  const expanded=area.querySelector?.(".compare-delivery")?.open??Boolean(remembered);
  area.innerHTML=`<div class="compare-bar"><strong>${escapeHTML(compareLabel(list[0]))} · ${list.length} of 4</strong><label class="check"><input id="only-differences" type="checkbox" ${checked?"checked":""} ${list.length<2?"disabled":""}>Only differences</label>
    <button type="button" class="text-link" id="clear-comparison">Clear all</button>
    ${choices?'<a href="#more-styles" class="text-link">Add a similar style</a>':'<a href="shop.html" class="text-link">Continue shopping</a>'}</div>
    <details class="compare-delivery"><summary>Delivery for all selected styles</summary><label>Delivery PIN<input id="compare-pin" inputmode="numeric" maxlength="6" placeholder="Six-digit PIN"></label><small role="status"></small></details>
    <p class="compare-tip">Scroll across to compare. Gold highlights show differences.</p>
    <div class="compare-scroll" tabindex="0" role="region" aria-label="Comparison of selected styles">
    <table class="compare-table"><thead><tr><th scope="col">Comparison parameter</th>${heading.join("")}</tr></thead>
    <tbody><tr><th scope="row">Shop</th>${actions.join("")}</tr>${rows.join("")}</tbody></table></div><div id="more-styles">${choices}</div>`;
  for(const button of $$("[data-inspect]"))button.onclick=()=>{
    const p=productById(Number(button.dataset.inspect));
    inspectPhotos(p,{src:new URL(p.detailImage||p.image,document.baseURI).href,alt:p.name+" in "+p.colours[0]});
  };
  const control=$("#only-differences"),scroller=$(".compare-scroll");
  control.onchange=()=>scroller.classList.toggle("show-changes",control.checked);
  control.onchange();scroller.scrollLeft=old;scroller.scrollTop=top;
  $("#clear-comparison").onclick=()=>{save("compare",[]);comparePage();};
  const inp=$("#compare-pin");
  $(".compare-delivery").ontoggle=e=>{if(e.target.open&&inp.value.length===6&&!$(".compare-delivery [role=status]").textContent)inp.oninput();};
  inp.oninput=()=>showPin(inp.value,$(".compare-delivery [role=status]"));
  if(remembered){inp.value=remembered;$(".compare-delivery").open=!!expanded;if(expanded)inp.oninput();}
}

function compareClick(e){
  const button=e.target.closest("[data-compare]");
  if(!button)return;
  const id=Number(button.dataset.compare),list=comparisonSelection(),p=productById(id);
  if(!p?.verified)return;
  const removing=list.includes(id);
  if(!removing&&list.length&&!eligiblePair(productById(list[0]),p)){
    if($("#dialog")?.open)$("#dialog").close();
    modal("Start a new comparison?",`<p>You’re comparing ${escapeHTML(compareLabel(productById(list[0])))}. Compare ${escapeHTML(p.name)} with similar styles in a new list.</p>
      <div class="stack"><button type="button" class="btn" id="replace-comparison">Start new comparison</button>
      <a class="text-link" href="compare.html">Keep current comparison</a></div>`);
    $("#replace-comparison").onclick=()=>{
      save("compare",[id]);$("#dialog").close();
      if(page==="compare")comparePage();else location.href="compare.html";
    };
    return;
  }
  if(!removing&&list.length>=4){
    if($("#dialog")?.open)$("#dialog").close();
    modal("Compare four pieces",'<p>Remove one item before adding another.</p><a class="btn" href="compare.html">View comparison</a>');return;}
  save("compare",removing?list.filter(n=>n!==id):[...list,id]);
  if(page==="compare"&&(!button.closest||button.closest("#comparison")))return comparePage();
  for(const other of $$(`[data-compare="${id}"]`)){
    other.setAttribute("aria-pressed",String(!removing));other.textContent=removing?"Compare":"Remove";
    other.setAttribute("aria-label",(removing?"Add to compare":"Remove from comparison")+" · "+p.name);
  }
  if(page==="compare")comparePage();
  if($("#dialog")?.open&&button.closest?.("#suggestions")){
    const result=$("#search-saved");if(result)result.innerHTML=`${removing?"Removed":"Added"} · <a class="text-link" href="compare.html">Compare ${readList("compare").length} of 4</a>`;
    return;
  }
  if(removing){button.textContent="Compare";return toast("Removed from comparison");}
  button.textContent="Remove";
  if($("#dialog")?.open)$("#dialog").close();
  modal("Added to comparison",`<p>${escapeHTML(productById(id).name)} · ${list.length+1} of 4</p><div class="stack"><a class="btn" href="compare.html">View comparison</a><button type="button" class="btn outline" id="more-compare">Continue shopping</button></div>`);
  $("#more-compare").onclick=()=>$("#dialog").close();
}
// Calendar artwork changes only the editorial banner. Paid offers always
// come from the server and take precedence over the regular seasonal edit.
function seasonalEdit(stamp){
  const m=Number(stamp.slice(5,7)),d=Number(stamp.slice(8,10));
  const winter=["Winter Collection","berry","winter.html","Knitwear, coats and layers for cooler days."];
  if(m===12 && d>=12 || m===1 && d<=2)return ["Christmas & New Year","onyx","shop.html?collection=After+Dark","Evening tailoring and luminous details for the turn of the year."];
  if(m===1 && d>=13 && d<=26)return ["Republic Day","ivory","collections.html","Explore Indian occasionwear and contemporary tailoring."];
  if(m===2 && d<=14)return ["Valentine’s Day","berry","accessories.html","Discover the finishing touches for a thoughtful gift."];
  if(m===8 && d<=15)return ["Independence Day","royal","collections.html","Discover Indian silhouettes for every generation."];
  if(m===12||m<=2)return winter;
  if(m>=3 && m<=6)return ["Summer Collection","ivory","summer.html","Discover light layers, sun hats and relaxed silhouettes."];
  if(m>=9 && m<=11)return ["Festive Collection","jade","shop.html?collection=The+Wedding+Edit","A celebration of embroidery and colour."];
  return ["Luxury Collections","royal","collections.html","Browse the house by silhouette or occasion."];
}
function setSeason(sale=null){
  const stamp=new Date(Date.now()+19800000).toISOString().slice(0,10);
  const [title,palette,link,copy]=sale?[sale.title,sale.theme,"offers.html",`Up to ${sale.rate}% extra for ${sale.scope==="All"?"eligible pieces":sale.scope}. Savings capped at 30%.`]:seasonalEdit(stamp);
  const block=$("#house-calendar");
  if(!block)return;
  // Rotate the editorial trim every 17 days, leaving all product pixels untouched.
  const themeList=["onyx","ivory","royal","berry","jade"];
  const rotation=themeList[Math.floor(Date.parse(stamp)/86400000/17)%themeList.length];
  block.dataset.palette=palette;
  document.body.dataset.edit=sale?palette:rotation;
  $("h2",block).textContent=title;
  $(".occasion-copy",block).textContent=copy;
  const action=$("a",block);
  action.href=link;
  action.textContent=sale?"Shop the offer":"Explore the edit";
}
async function loadEvent(){
  let sale,now;
  try{
    const response=await fetch("/api/commerce/event",{cache:"no-store",signal:AbortSignal.timeout(4000)});
    if(response.ok)({sale,now}=await response.json());
  }catch{/* Checkout still checks server totals on submission. */}
  if(sale && sale.ends>now){
    boutiqueEvent={...sale,localEnd:Date.now()+sale.ends-now};
    document.body.dataset.theme=sale.theme;
    if(page==="index")setSeason(sale);
    const line=$(".announcement a");
    line.href="offers.html";
    const clock=()=>{
      const t=Math.ceil((boutiqueEvent.localEnd-Date.now())/1000);
      if(t<=0){clearInterval(tick);if(page==="checkout"){line.textContent="Offer ended · Reload for current totals";delete document.body.dataset.theme;}else location.reload();return;}
      line.textContent=`${sale.title} · Up to ${sale.rate}% extra · ${sale.scope} · ${Math.floor(t/3600)}h ${Math.floor(t/60)%60}m ${t%60}s`;
    };
    const tick=setInterval(clock,1000);clock();
    if(page==="cart")renderBag();
  }
  if(page==="checkout"){await syncAvailability();checkout();}
  if(page==="offers"){
    const list=products.filter(p=>!sale||["All",p.category,"RR-"+p.id].includes(sale.scope)).sort((a,b)=>b.discountPercent-a.discountPercent);
    if(sale){
      const heading=$("#occasion-title");
      heading.textContent=sale.title+" · Up to "+sale.rate+"% extra at checkout";
      const terms=document.createElement("p");
      terms.textContent="Applies to "+sale.scope+" until "+new Date(sale.ends).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST. The best eligible promotion applies to each sale price. Total savings are capped at 30%.";
      heading.after(terms);
    }
    $("#offer-products").innerHTML=cards(list);
  }
}


function shoppingChat() {
  const item=page==="product" && productById(document.body.dataset.productId ?? params.get("id") ?? 1);
  const topics=[item?"This item":"Winter","Discounts","Size guide","Payment","Returns","Track order"];
  modal("Royal Ranch AI Concierge",`<p><small>Catalogue assistant · English and हिन्दी. Voice recognition may use your browser’s speech service. Leave out private details.</small></p>${speechMarkup()}
    <div class="help-log" role="log" aria-label="Conversation"><p>${item?"What would you like to know about the "+escapeHTML(item.name)+"?":"What can I help you find?"}</p></div>
    <div class="help-choices">${topics.map(t=>`<button type="button">${t}</button>`).join("")}</div>
    <form id="help-form" class="inline"><input aria-label="Your question" type="text" autocomplete="off" maxlength="120" placeholder="Try “black shoes under 50000”" required><button class="btn">Send</button></form>
    <a class="text-link" target="_blank" rel="noopener noreferrer" href="${waLink(item?"Hello Royal Ranch, I have a question about "+item.name+" (RR-"+item.id+").":"Hello Royal Ranch, I’d like personal shopping help.")}">Talk to a person on WhatsApp</a>`,"shopping-chat");
  const log=$(".help-log"), input=$("#help-form input");
  function reply(query) {
    if(!query.trim())return;
    const question=document.createElement("p"), answer=document.createElement("p");
    question.className="asked";
    question.textContent=query;
    answer.innerHTML=assistantReply(query,item);stockAnswers(answer);
    log.append(question,answer);
    while(log.children.length>21)log.firstElementChild.remove();
    log.scrollTop=log.scrollHeight;
    input.value="";
  }
  voiceButton($(".voice"),input,()=>reply(input.value),$(".voice-row select"));
  $("#help-form").onsubmit=e=>{e.preventDefault();reply(input.value);};
  $$(".help-choices button").forEach(b=>b.onclick=()=>reply(b.textContent));
}

function showSearch() {
  modal("Search", `<form class="inline" action="shop.html">
    <input name="q" type="search" aria-label="Find a product" placeholder="Try saree, gold or loafers" required maxlength="100">
    <button class="btn" aria-label="Submit search">${icon("search")}</button></form>${speechMarkup()}<label class="image-input">Match a colour from a photo <input id="image-match" type="file" accept="image/png,image/webp,image/jpeg"></label><small>Photo analysis stays on your device. Speech may use your browser’s speech service.</small><div id="suggestions"></div><div role="status" id="search-saved"></div>`);
  const input = $("#dialog input");
  // Set the URL explicitly so the query is preserved even when opened from disk.
  input.form.onsubmit = event => {
    event.preventDefault();
    location.href = "shop.html?q=" + encodeURIComponent(input.value.trim());
  };
  voiceButton($(".voice"),input,()=>input.oninput(),$(".voice-row select"));
  $("#image-match").onchange=e=>imageMatches(e.target.files[0],$("#suggestions"));
  input.focus();
  input.oninput = () => {
    const close=budgetSearch(input.value);
    const suggestions=close.length?close:typoMatches(input.value);
    const hits = (suggestions.length?suggestions:products.filter(p => matchesSearch(p, input.value))).slice(0,4);
    $("#suggestions").innerHTML=hits.map(p=>`<div class="search-hit">
      <a class="suggestion" href="${productLink(p)}">${itemImage(p)}<span>${escapeHTML(p.name)}<small>${money(p.price)}</small></span></a>
      ${compareButton(p)}</div>`).join("")||"<p>No matching pieces. Try another name or colour.</p>";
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
// Fixed partner destinations. Never append an order number, phone or AWB to a URL.
const carriers=[
  ["Delhivery","images/carriers/delhivery.webp","https://www.delhivery.com/tracking"],
  ["Safexpress","images/carriers/safexpress.webp","https://www.safexpress.com/"],
  ["VRL Logistics","images/carriers/vrl.svg","https://www.vrlgroup.in/Tracking/TrackShipment"],
  ["DTDC","",""]
];
function partnerMark([name,file]){
  return file?`<img loading="lazy" decoding="async" src="${file}" alt="${name}" width="125" height="40">`:`<span>${name}</span>`;
}
function partnerFooter(){
  return `<section class="shipping-partners" aria-label="Courier partners"><div><h3>Courier partners</h3>
    <a href="tracking.html">Track your order <span aria-hidden="true">↗</span></a></div>
    <nav aria-label="Choose a courier">${carriers.map((row,i)=>`<a aria-label="Tracking help for ${row[0]}" href="tracking.html?carrier=${i}#carrier">${partnerMark(row)}</a>`).join("")}</nav></section>`;
}
function trackingHelp(){
  const box=$("#carrier");
  if(!box)return;
  box.innerHTML=`<p class="eyebrow">Courier partners</p><h2>Track a shipment</h2>
    <p>Use the air waybill (AWB) or consignment number from your dispatch message. Select your courier to see where to enter it.</p>
    <div class="carrier-grid">${carriers.map((row,i)=>`<button type="button" data-shipper="${i}" aria-pressed="false">${partnerMark(row)}<small>${row[0]}</small></button>`).join("")}</div>
    <label>AWB or consignment number<input id="awb" autocomplete="off" maxlength="50" spellcheck="false" placeholder="From your dispatch message"></label>
    <button class="text-link" type="button" id="copy-awb">Copy number</button>
    <span id="copy-feedback" role="status"></span><div id="carrier-next" aria-live="polite"></div>`;
  const choose=i=>{
    const [name,,link]=carriers[i];
    $$("[data-shipper]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.shipper)===i)));
    $("#carrier-next").innerHTML=link?`<p>Paste your number into ${name}’s ${i===1?"homepage tracking form":"tracking page"} to see the latest scans.</p>
      <a class="btn" target="_blank" rel="noopener noreferrer" href="${link}">Open ${name} tracking ↗</a>`:
      `<p>Use the DTDC link in your dispatch message. For help, contact Royal Ranch with your order reference.</p>
      <a class="btn" href="contact.html">Contact client care</a>`;
  };
  $$("[data-shipper]").forEach(b=>b.onclick=()=>choose(Number(b.dataset.shipper)));
  const initial=params.get("carrier");
  if(/^[0-3]$/.test(initial||""))choose(Number(initial));
  const input=$("#awb"),message=$("#copy-feedback");
  input.oninput=()=>message.textContent="";
  $("#copy-awb").onclick=async()=>{
    const value=input.value.trim();
    if(!/^[A-Za-z0-9][A-Za-z0-9/-]{3,49}$/.test(value)){message.textContent="Check the number on your dispatch message.";input.focus();return;}
    try{await navigator.clipboard.writeText(value);message.textContent="Copied. Paste it on the courier’s website.";}
    catch{input.focus();input.select();message.textContent="Use your device’s copy command.";}
  };
  window.addEventListener("pagehide",()=>{input.value="";message.textContent="";});
}
function parcelStatus(o){
  if(!o.courier)return "";
  const i=carriers.findIndex(([name])=>name.toLowerCase()===o.courier.trim().toLowerCase()||(name==="VRL Logistics"&&/^vrl$/i.test(o.courier)));
  const scan=o.shipment;
  return `<section class="parcel-state"><p>${escapeHTML(o.courier)} · ${escapeHTML(o.tracking||"Awaiting dispatch number")}</p>
    ${scan?`<strong>Courier update · ${escapeHTML(scan.status)}</strong>
    <p>Checked ${new Date(scan.checkedAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST${scan.eta?" · Estimated delivery "+escapeHTML(scan.eta):""}</p>`:
    "<p>This is the store record. A live courier update is currently unavailable.</p>"}
    ${i>=0?`<a class="text-link" href="tracking.html?carrier=${i}#carrier">Courier tracking help</a>`:""}</section>`;
}


function footer() {
  const group=(title,items)=>`<nav aria-label="${title}"><h3>${title}</h3>${items.map(([name,url])=>`<a href="${url}">${name}</a>`).join("")}</nav>`;
  const utility=page==="utility";
  $("#footer").innerHTML = `<div class="wrap rr-foot">
    <div class="rr-signature">
      <div>${logo()}<p>Luxury fashion for the whole family.</p></div>
      <form id="newsletter">
        <label for="mailing">Collection letters</label>
        <p>Receive news of new collections and private previews.</p>
        <div class="rr-mail"><input id="mailing" aria-label="Email address for collection letters" type="email" name="email" autocomplete="email" placeholder="Email address" required maxlength="150"><button type="submit">Subscribe</button></div>
        <div class="rr-mail-tools"><button type="submit" value="leave">Unsubscribe</button>
        <a href="${waLink("Please subscribe me to Royal Ranch collection updates on WhatsApp. I can reply STOP to unsubscribe.")}" target="_blank" rel="noopener noreferrer">Request WhatsApp updates</a></div>
        <p role="status"></p>
      </form>
    </div>
    <div class="rr-links">
      ${group("Shop",[["Shop all","shop.html"],["Luxury Collections","collections.html"],["Unisex","collections.html#unisex"],["New arrivals","shop.html?collection=New+Arrivals"],["Women","women.html"],["Men","men.html"],["Kids","kids.html"],["Footwear","footwear.html"],["Accessories","accessories.html"],["Collections","collections.html"],["Special offers","offers.html"]])}
      ${group("Client care",[["Support centre","support.html"],["My account","account.html"],["Wishlist","wishlist.html"],["Compare","compare.html"],["Track an order","tracking.html"],["Size guide","size-guide.html"],["Shipping","shipping.html"],["Returns &amp; refunds","returns.html"],["Cancellations","cancellation.html"],["Product care","product-care.html"]])}
      ${group("Explore",[["Designer directory","designers.html"],["About us","about.html"],["Lookbook","lookbook.html"],["Investors","investors.html"],["Franchise","franchise.html"],["Business partnerships","partnerships.html"],["Wholesale","wholesale.html"],["Partner portal","admin.html#portal"],["Careers","careers.html"],["Company profile","investors.html#company"]])}
      <div class="rr-service">
        <h3>Stay in touch</h3>
        ${phoneLink("Customer care · +91 ")}${emailLink()}
        <a href="contact.html">Contact us</a>
        <a href="contact.html?topic=appointment">Private appointments</a>
        <a href="faq.html">Frequently asked questions</a>
        <nav aria-label="Social media" class="rr-networks"><h3>Social media</h3><div>${socialLinks()}</div></nav>
      </div>
    </div>
    ${partnerFooter()}
    <div class="rr-pay">
      <h3>${icon("lock")} Secure Checkout</h3>
      <div>${[["qr","UPI"],["bank","Bank Transfer"],["hosted","Razorpay Payment Link"]].map(([symbol,name])=>`<a href="payment-policy.html#${symbol}">${icon(symbol)}${name}</a>`).join("")}</div>
    </div>
    <nav class="rr-quick" aria-label="Quick navigation">
      <a href="privacy.html">Privacy Policy</a><a href="terms.html">Terms &amp; Conditions</a>
      <a href="payment-policy.html">Secure Payments</a><a href="grievance.html">Grievance Redressal</a>
      <button type="button" id="back-top">Back to Top</button>
    </nav>
    <div class="rr-company">
      <span>© ${new Date().getFullYear()} Royal Ranch. All Rights Reserved.</span><span>Marketed by Elysian Threads Private Limited</span>
      <span>CIN: ${escapeHTML(STORE.cin)}</span><span>GSTIN: ${STORE.gstin}</span>
    </div>
  </div>
  ${utility?"":`<a class="floating" target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" href="${waLink("Hello Royal Ranch, I’d like help with the collection.")}">${icon("whatsapp")}</a>
    <button type="button" class="shop-help" aria-label="Ask Royal Ranch" aria-haspopup="dialog">${icon("chat")} Ask Royal Ranch</button>
    <dialog id="dialog"></dialog><div id="notice" role="status"></div>`}`;
  $("#back-top").onclick=()=>{
    const start=$("#masthead")||$("#content")||$("main:not([hidden])");
    if(start){start.tabIndex=-1;start.focus({preventScroll:true});}
    window.scrollTo({top:0,behavior:window.matchMedia?.("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  };
  if(!utility)$(".shop-help").onclick = shoppingChat;
  $("#newsletter").onsubmit=async event=>{
    event.preventDefault();
    const form=event.currentTarget,msg=$("[role=status]",form),buttons=$$("button",form);
    buttons.forEach(b=>b.disabled=true);
    try{
      const leaving=event.submitter?.value==="leave";
      await customerTool(leaving?"unsubscribe":"subscribe",{email:form.elements.email.value.trim(),consent:true});
      form.reset();
      msg.textContent=leaving?"You have been unsubscribed from collection emails.":"Thank you. Your newsletter request is saved.";
    }catch{msg.textContent="We couldn’t save your request. Please try the live store or contact customer care.";}
    finally{buttons.forEach(b=>b.disabled=false);}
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
  const count = (solo?loadBag():cart).reduce((sum, item) => sum + item.qty, 0);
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
  if (directFile || !["shop","index","product","wishlist","account","compare"].includes(page)) return;
  try {
    const {ratings} = await reviewRequest("summary");
    verifiedRatings.clear();
    for (const row of ratings) verifiedRatings.set(row.product_id,row);
    $$("[data-rating]").forEach(el => { el.innerHTML = ratingMarkup(Number(el.dataset.rating)); });
    if(page==="compare"&&document.activeElement!==$("#compare-pin"))comparePage();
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
function itemImage(p, priority = false) {
  const loading = priority ? 'fetchpriority="high"' : 'loading="lazy"';
  // Keep the tile economical and leave the full source available to the viewer.
  const responsive=p.photos?.length&&!priority?` srcset="${escapeHTML(p.image)} 420w, ${escapeHTML(p.detailImage)} 1080w" sizes="(max-width:600px) 45vw, (max-width:990px) 31vw, 23vw"`:"";
  return `<img src="${escapeHTML(priority ? p.detailImage : p.image)}"${responsive} data-colour="${escapeHTML(p.colours[0])}" ${loading} decoding="async" alt="${escapeHTML(productInfo(p).alt)}">`;
}
function updatePreview(p,form,container,label){
  const shade=form.elements.colour?.value||p.colours[0];
  const current=$(container+" [data-colour]");
  if (current?.dataset && current.dataset.colour!==shade)current.outerHTML=itemImage(p,true,shade);
  const caption=$(label);
  if(caption)caption.textContent=p.market ? "Royal Ranch photograph · "+shade : "AI illustration in "+shade+". Request actual photos before ordering.";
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
function compareButton(p){
  const added=comparisonSelection().includes(p.id);
  return `<button type="button" data-compare="${p.id}" aria-label="${added?"Remove from comparison":"Add to compare"} · ${escapeHTML(p.name)}" aria-pressed="${added}">${added?"Remove":"Compare"}</button>`;
}
function card(p,choice) {
  const selected=choice?.colour && p.colours.includes(choice.colour) ? choice : null;
  const shade=selected?.colour || p.colours[0], size=selected?.size || "";
  const to=selectionLink(p,shade,size);
  const label=selected ? [shade,size].filter(Boolean).join(" · ") : p.colours[0];
  const style = p.market ? `<small class="style-code">Men’s sneakers</small>` : p.styleCode ? `<small class="style-code">${p.category} · ${escapeHTML(p.styleCode)}</small>` : "";
  const action = canBuyNow(p) ?
    `<button class="btn quick-buy" type="button" data-buy="${p.id}" ${stockLabel(p,size)==="Out of stock"?"disabled":""} data-shade="${escapeHTML(shade)}" data-fit="${escapeHTML(size)}" aria-label="Buy ${escapeHTML(p.name)} now" aria-haspopup="dialog">Buy now</button>
       <button class="btn outline quick-cart" type="button" data-preview="${p.id}" data-bag-first="true" data-shade="${escapeHTML(shade)}" data-fit="${escapeHTML(size)}" ${stockLabel(p,size)==="Out of stock"?"disabled":""} aria-label="Add ${escapeHTML(p.name)} to cart" aria-haspopup="dialog">Add to cart</button>` : "";
  return `<article class="card">
    <a href="${to}">
      <div data-piece="${p.id}" class="card-photo${p.styleCode ? " signed-photo" : ""}">${itemImage(p,false,shade)}</div>
      ${style}<h3>${escapeHTML(p.name)}</h3>
      ${label ? '<small class="choice-note">'+escapeHTML(label)+'</small>' : ''}
      ${productInfo(p).verified
        ? productPriceHTML(p)
        : `<span data-nosnippet>${money(p.price)} · Sample</span>`}
      <small class="stock-flag" data-item-stock="${p.id}" data-size="${escapeHTML(size)}">${stockLabel(p,size)}</small>
      <span data-rating="${p.id}">${ratingMarkup(p.id)}</span>
    </a>${heart(p)}<div class="card-tools"><button data-preview="${p.id}" type="button" data-quick="true" data-fit="${escapeHTML(size)}" data-shade="${escapeHTML(shade)}">Quick view</button>${compareButton(p)}</div>${action}</article>`;
}
function cards(list) {
  return list.map(card).join("");
}

// Buy now skips the bag page, but keeps the rest of the shopper's bag intact.
// Every checkout still uses the same product IDs and server-checked prices.
document.addEventListener("click", event => {
  const button = event.target.closest("[data-buy]") || event.target.closest("[data-preview]");
  if (!button) return;
  const p = productById(button.dataset.buy||button.dataset.preview);
  if (!canBuyNow(p)) return;
  const single = p.sizes.length === 1;
  const label = p.category === "Kids" ? "Size in years" : p.category === "Footwear" ? "Size (India / UK)" : "Size";
  modal(button.dataset.quick?"Quick view":single ? "Review your selection" : "Choose your size", `
    <a class="suggestion" id="quick-image" href="${productLink(p)}">${itemImage(p)}
      <div><strong>${escapeHTML(p.name)}</strong><small id="quick-caption" role="status">${p.category} · Shown in ${escapeHTML(p.colours[0])}</small>
      ${productPriceHTML(p)}</div>
    </a>
    <form id="quick-order">
      <input type="hidden" name="colour" value="${escapeHTML(p.colours[0])}">
      ${single ? `<p>${escapeHTML(p.sizes[0])}</p>` : `<fieldset><legend>${label}</legend>
        <div class="choices">${variants("size",p.sizes,true)}</div>
      </fieldset>`}
      <label class="count-field">Quantity <input type="number" min="1" step="1" max="${Math.max(...p.stock[0])}" name="qty" value="1"></label>
      <p id="quick-description">${escapeHTML(p.description)}</p>
      <small>${p.market?"Product photograph":"AI illustration"} · <a id="quick-details" href="${productLink(p)}">View product details</a></small>
      ${buyingTerms()}
      <small id="quick-stock" role="status"></small><div class="stock-options"></div>
      ${cart.length ? "<p>Buy now checks out this piece only. Your other bag items stay saved.</p>" : ""}
      <div class="stack">
        <button class="btn" type="submit" value="checkout">Continue to checkout</button>
        <button class="btn outline" type="submit" value="bag">Add to bag</button>
      </div>
    </form>`, "quick-order");
  const form = $("#quick-order");
  if(button.dataset.bagFirst){
    const bag=form.querySelector('[value="bag"]'),pay=form.querySelector('[value="checkout"]');
    bag.className="btn";pay.className="btn outline";bag.textContent="Add to cart";pay.before(bag);
  }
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
    const colour = p.colours[0];
    if (!p.sizes.includes(size) || !p.colours.includes(colour)) return;
    $("#dialog").close();
    addSelection(p, colour, size, e.submitter?.value === "checkout",Number(form.elements.qty?.value||1));
  };
});

function empty(title, message) {
  return `<section class="empty"><h2>${title}</h2><p>${message}</p><a class="btn" href="shop.html">Explore the shop</a></section>`;
}
function showSaved() {
  $("#saved").innerHTML = saved.length ? `<div class="product-grid">${saved.map(id=>card(productById(id))).join("")}</div>` :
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
  if(!directFile && $("#trending"))customerTool("trending").then(({ids})=>{
    const picks=ids.map(productById).filter(Boolean);
    if(picks.length){$("#trending .product-grid").innerHTML=cards(picks);$("#trending").hidden=false;}
  }).catch(()=>{});
  setSeason();
  if(!directFile && $("#bestsellers"))customerTool("bestsellers").then(({ids})=>{
    const picks=ids.map(productById).filter(Boolean);
    if(picks.length){$("#bestsellers .product-grid").innerHTML=cards(picks);$("#bestsellers").hidden=false;}
  }).catch(()=>{});

  if($("#boutique"))$("#boutique").innerHTML=cards([148,160,172,196].map(productById));
  $("#featured").innerHTML = cards(products.filter(p => p.featured));
  const slides = [
    ["Royal Ranch · India","The Royal <em>Edit</em>","Discover occasionwear, tailoring and signature accessories.","Shop the Collection","shop.html"],
    ["Bridal collection","The Wedding <em>Edit</em>","Rich silks and intricate embroidery for your day.","Shop wedding wear","shop.html?collection=The+Wedding+Edit"],
    ["Accessories","Finishing <em>Touches</em>","Evening bags, jewellery and statement shoes.","Explore accessories","accessories.html"]
  ];
  let index = 0;
  const hero=$(".hero"),pause=$("#slide-pause");
  let rotation;
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  function rotate(active){
    clearInterval(rotation);
    pause.textContent=active?"Pause":"Play";
    pause.setAttribute("aria-label",pause.textContent+" slideshow");
    $(".hero-copy").setAttribute("aria-live",active?"off":"polite");
    if(active)rotation=setInterval(()=>{if(!document.hidden)displaySlide(index+1);},9000);
  }
  pause.onclick=()=>rotate(pause.textContent==="Play");
  hero.addEventListener("focusin",e=>{if(e.target!==pause)rotate(false);});
  hero.addEventListener("mouseenter",()=>rotate(false));
  motion.addEventListener?.("change",()=>rotate(false));
  rotate(!motion.matches);
  function displaySlide(n) {
    index = (n + slides.length) % slides.length;
    $$(".slides img").forEach((img, i) => {
      if (i === index) img.hidden = false;
      img.classList.toggle("active", i === index);
    });
    $$(".slide-nav button").forEach((b, i) => b.setAttribute("aria-pressed", i === index));
    $("#folio").textContent="0"+(index+1)+" / 03";
    const [label, title, description, action, url] = slides[index];
    $(".hero-copy").innerHTML = `<p class="eyebrow">${label}</p><h1>${title}</h1><p class="intro">${description}</p><a class="btn gold" href="${url}">${action}</a>`;
  }
  $$(".slide-nav button").forEach((b, i) => b.onclick = () => {rotate(false);displaySlide(i);});
  let start;
  $(".hero").addEventListener("touchstart", e => start = e.touches[0], {passive:true});
  $(".hero").addEventListener("touchend", e => {
    if (!start) return;
    rotate(false);
    const dx = start.clientX - e.changedTouches[0].clientX;
    const dy = start.clientY - e.changedTouches[0].clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) displaySlide(index + Math.sign(dx));
  });
}

// Shop filters can be combined and shared in a URL.
function matchesSearch(item, search) {
  if (/^RR-\d{3,8}-\d{2}-\d{2}$/i.test(search.trim())) {
    return inventoryFor(item).some(v=>v.sku===search.trim().toUpperCase());
  }
  const season = winterIds.includes(item.id) ? "winter collection winterwear" :
    summerIds.includes(item.id) ? "summer collection summerwear" : "";
  const text = [item.name, shoeDepartment(item), item.tier, item.category, item.collection, season, item.styleCode, item.tags,
    "RR-" + item.id, ...item.colours, item.description].join(" ").toLowerCase();
  return search.trim().toLowerCase().replace(/[’']s\b/g,"").split(/\s+/)
    .every(word => ["men","women"].includes(word) ? shoeDepartment(item).toLowerCase()===word : text.includes(word));
}
function shop() {
  const originalTitle = document.title;
  // Clearing filters stays within the current season.
  const season = document.body.dataset.season;
  const seasonal = Object.hasOwn(seasons,season);
  const catalogue = seasonal ? seasons[season].items : products;
  const initialCategory = document.body.dataset.category || "";
  const defaultCanonical = $('link[rel="canonical"]').href;
  const fields = {group:$("#group"),material:$("#material"),q:$("#query"), category:$("#category"), collection:$("#collection"), size:$("#size"), colour:$("#colour"), price:$("#price"), sort:$("#sort")};
  function options(field, title, items) {
    fields[field].add(new Option(title, ""));
    items.forEach(item => fields[field].add(new Option(item, item)));
  }
  options("group","All styles",unique(catalogue.map(styleGroup)).sort());
  const materials=p=>[p.specs?.Upper,p.specs?.Material,p.specs?.Composition,p.specs?.Sole,p.specs?.Lining].filter(Boolean);
  options("material","All materials",unique(catalogue.flatMap(materials)).sort());
  options("category","All categories",categories);
  const seasonNames = Object.values(seasons).map(s => s.name + " Collection");
  const collections = unique(catalogue.flatMap(p => [p.collection,p.tier+" Collection"])).filter(name => !seasonNames.includes(name));
  if (!seasonal) collections.unshift(...seasonNames);
  const byEdit={
    "Luxury edit":p=>p.verified&&p.price>=32999&&p.price<=9954999,
    "All sneakers":p=>p.category==="Footwear"&&/sneaker/i.test(styleGroup(p)),
    "Casual footwear":p=>p.category==="Footwear"&&/sneaker|casual|loafer|sandal/i.test(styleGroup(p)),
    "Formal footwear":p=>p.category==="Footwear"&&styleGroup(p)==="Formal shoes",
    "Luxury footwear":p=>p.category==="Footwear",
    "Unisex":p=>p.audience==="Unisex"||p.specs?.Gender==="Unisex"||[45,69,126,127,128,145,147,199,200,201,205,207].includes(p.id),
    "Footwear accessories":p=>p.category==="Accessories"&&/shoe care|shoe bag|socks|insoles|shoelaces/i.test(p.name),
  };
  const editKeys=Object.keys(byEdit).filter(k=>catalogue.some(byEdit[k]));
  options("collection","All collections",unique(["New Arrivals","Special Offers",...editKeys,...collections]));
  options("colour","All colours",unique(catalogue.flatMap(p => p.colours)).sort());
  options("size","All sizes",unique(catalogue.flatMap(p => p.sizes)));
  const limit = seasonal ? catalogue.length : 24;
  // Category pages link to every design, including those below the first 24.
  let shown = initialCategory ? Math.max(limit, catalogue.filter(p => p.category === initialCategory).length) : limit;
  function render() {
    const state = new URLSearchParams();
    for (const [key, field] of Object.entries(fields)) if (field.value) state.set(key,field.value);
    const {q = "", category, collection, colour, size, price, sort} = Object.fromEntries(state);
    const ranked=q&&(/[\d₹\u0900-\u097f]/.test(q)||/\b(under|find|suggest|show me)\b/.test(q))?new Set(budgetSearch(q)):null;
    const seasonalFilter = !seasonal && Object.values(seasons).find(s => collection === s.name + " Collection");
    const matches = (seasonalFilter ? seasonalFilter.items : catalogue).filter(p => {
      const tier = p.price < 50000 ? 1 : p.price < 100000 ? 2 : p.price < 300000 ? 3 : 4;
      return (!fields.group.value||styleGroup(p)===fields.group.value) && (!fields.material.value||materials(p).includes(fields.material.value))
        && (ranked?.size ? ranked.has(p) : matchesSearch(p,q)) && (!category || p.category === category)
        && (!collection || seasonalFilter || (Object.hasOwn(byEdit,collection)&&byEdit[collection](p)) || (collection==="Exclusive Collection" && p.tier==="Exclusive") || (collection==="Special Offers" && p.discountPercent>=5) || (collection === "New Arrivals" ? p.newArrival : p.collection === collection || p.tier+" Collection"===collection))
        && (!colour || p.colours.includes(colour)) && (!size || p.sizes.includes(size))
        && (!price || tier === Number(price));
    });
    if (sort === "low") matches.sort((a,b) => a.price - b.price);
    if (sort === "high") matches.sort((a,b) => b.price - a.price);
    if (sort === "saving") matches.sort((a,b)=>b.discountPercent-a.discountPercent);
    if (sort === "new") matches.sort((a,b) => Number(b.newArrival) - Number(a.newArrival) || b.id-a.id);
    const title = [category, fields.group.value, collection].filter(Boolean).join(" · ") || "Shop the Collection";
    if (!seasonal) $(".page-title h1").textContent = title;
    const sameCategory = (category || "") === initialCategory;
    document.title = seasonal || (sameCategory && !collection) ? originalTitle : title + " | Royal Ranch India";
    const destination = seasonal ? season + ".html" : category ? categoryLink(category) : "shop.html";
    $('link[rel="canonical"]').href = seasonal || sameCategory ? defaultCanonical : storeURL + destination.replace(/\.html$/,"");
    if ($(".category-intro")) $(".category-intro").hidden = !sameCategory;
    $$(".browse a, .desktop-menu a").forEach(a => {
      const current = a.hasAttribute("data-group") ? a.dataset.group === (category || "") : a.getAttribute("href") === destination;
      if (current) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
    const canReset = [...state.keys()].some(k=>k!=="category"||category!==initialCategory);
    if(!seasonal && !sort && !seasonalFilter)matches.sort((a,b)=>(a.path?13:a.id>=148?(a.id-148)%12:12)-(b.path?13:b.id>=148?(b.id-148)%12:12));
    const rows=matches;
    const visible=rows.slice(0, seasonalFilter ? rows.length : shown);
    const filteredCard=p=>card(p,colour||size?{colour:colour||p.colours[0],size}:null);
    // Some browsers restrict history changes for local files.
    // Named categories have their own URLs, titles and sharing images.
    if (!directFile) {
      if (!seasonal) state.delete("category");
      history.replaceState(null, "", destination + (state.size ? "?" + state : ""));
    }
    const html = seasonal && !sort ? seasonalGridHTML(visible,filteredCard,season) : visible.map(filteredCard).join("");
    $("#catalogue").innerHTML = html || '<p class="no-results">No matching pieces. Try a different filter or clear your search.</p>';
    const count = rows.length;
    $("#results").textContent = count + (count===1?" piece":" pieces");
    $("#more").hidden = count <= visible.length;
    $("#reset-filters").hidden = !canReset;
    const active = [category,collection,colour,size,price,fields.group.value,fields.material.value].filter(Boolean).length;
    $("#filter-toggle").innerHTML = icon("filter") + " Filters" + (active ? " (" + active + ")" : "");

  }
  for (const [key, field] of Object.entries(fields)) {
    field.value = params.get(key) || (key === "category" ? initialCategory : "");
    if (field.selectedIndex === -1) field.selectedIndex = 0;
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
    <h3>Footwear · India / UK</h3><p>Measure both feet while standing, from heel to longest toe. Share the longer measurement in centimetres with a stylist for guidance on a specific shoe.</p>
    <table><caption>Sizes to look for</caption><thead><tr><th>Collection</th><th>India / UK size</th></tr></thead>
    <tbody><tr><th>Women</th><td>3, 4, 5, 6, 7, 8</td></tr>
    <tr><th>Men</th><td>6, 7, 8, 9, 10 and selected 11</td></tr></tbody></table>
    <p>Each style has its own size run. Select a size on the product page to see live stock. Ask us for help if your size is missing.</p>
    <h3>Accessories</h3><p>Check your waist in inches at the point where you wear your belt. For one-size pieces, confirm dimensions with our team.</p>`;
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
    if(error.name!=="AbortError")modal("Share product",'<input aria-label="Product link" readonly value="'+escapeHTML(url)+'">');
  }
}
function productPage() {
  const p = productById(document.body.dataset.productId ?? params.get("id") ?? 1);
  const area = $("#product-view");
  if (!p) {
    reportShoppingIssue("product");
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
  const related=similarStyles(p).slice(0,4);
  area.innerHTML = `
    <nav class="crumb"><a href="shop.html">Shop</a> / <a href="${categoryLink(p.category)}">${p.category}</a> / ${escapeHTML(p.name)}</nav>
    <section class="product-main">
      <div class="shoe-gallery">
      <button class="zoom${p.styleCode ? " signed-photo" : ""}" aria-label="Zoom product photo">${itemImage(p, true)}<span>${icon("zoom")}</span></button>
      ${p.photos?`<div class="gallery-rail">${p.photos.map((f,i)=>`<a href="${f}" aria-label="Show photo ${i+1}" aria-current="${i===0}"><img src="${f}" loading="lazy" width="1080" height="1440" alt="${escapeHTML(p.name+" in "+p.colours[0])} · view ${i+1}"></a>`).join("")}</div>`:""}
      </div>
      <div class="product-info">
        <a class="eyebrow" href="${p.path ? "mens-sneakers.html" : p.styleCode ? (summerIds.includes(p.id) ? "summer.html" : "winter.html") : "shop.html?collection=" + encodeURIComponent(p.collection)}">${p.collection} · ${p.tier}</a>
        <h1>${escapeHTML(p.name)}</h1>
        <button id="rating-jump" class="plain text-link" type="button" data-rating="${p.id}" hidden></button>
        <p class="price">${productPriceHTML(p)}</p><h2 class="description-heading">Product description</h2><p id="design-description">${escapeHTML(p.description)}</p>
        ${highlightHTML(p,escapeHTML)}
        ${buyingTerms()}
        <small class="sample-note">${info.verified ? {InStock:"", OutOfStock:"Out of stock", PreOrder:"Available for pre-order"}[p.availability] : "Sample design and price · For preview only"}</small>
        <form id="select-product">
          <input type="hidden" name="colour" value="${escapeHTML(p.colours[0])}"><p>Colour · <strong>${escapeHTML(p.colours[0])}</strong></p>
          <small id="colour-caption" aria-live="polite">${p.market?"Royal Ranch product photography":"AI illustration. Ask a stylist for actual photos."}</small>
          <div class="row"><span>${p.category === "Footwear" ? "Size (India / UK)" : p.category === "Kids" ? "Size in years" : "Size"}</span><button type="button" class="text-link" id="size-chart">Size guide</button></div>
          <div class="choices" role="group" aria-label="Select size">${variants("size",p.sizes,p.sizes.length > 1)}</div>
          <label class="count-field">Quantity <input type="number" min="1" step="1" max="${Math.max(...p.stock[0])}" name="qty" value="1"></label>
          <small id="stock-note" role="status"></small><div class="stock-options"></div>
          ${canBuyNow(p) ? `<button class="btn buy-now" type="submit" value="checkout">Buy now</button>
            ${cart.length ? "<small>Buy now leaves other items in your bag.</small>" : ""}` : ""}
          <div class="buy"><button class="btn" type="submit">${icon("bag")} Add to cart</button>${heart(p)}</div>
          <a target="_blank" rel="noopener noreferrer" class="btn outline" id="ask">${icon("whatsapp")} Ask a stylist</a>
        </form>
        <div class="dispatch-note"><strong>Shipping Within 7 Days</strong>
          <span>Dispatch target after payment and courier confirmation. Arrival depends on your PIN.</span>
          <a href="payment-policy.html">${icon("lock")} Secure payment options</a></div>
        <form class="pin-form" id="postal-check"><label for="postcode">Check delivery PIN code</label>
          <div class="inline"><input id="postcode" name="pin" autocomplete="postal-code" inputmode="numeric" pattern="[1-9][0-9]{5}" maxlength="6" required placeholder="Six-digit PIN"><button>Check</button></div><small role="status"></small>
          <small>Postal directory · <a href="https://www.geonames.org/" rel="noopener" target="_blank">GeoNames</a> (CC BY 4.0)</small></form>
        <details><summary>Shipping &amp; returns</summary><p>Share your PIN code for a delivery estimate. Easy returns within 7 days of delivery. No exchanges. <a href="shipping.html">Shipping</a> · <a href="returns.html">Return information</a></p></details>
        <div class="style-links"><button type="button" id="share-product" class="text-link">Share product</button>${compareButton(p)}
        <a class="text-link" href="compare.html">View comparison</a>
        <a class="text-link" href="contact.html?topic=appointment">Private shopping appointment</a> <a class="text-link" href="support.html?topic=product&amp;item=${p.id}#complaint">Ask about this piece</a></div>
        ${detailsHTML(p,escapeHTML)}
      </div>
    </section>
    ${reviewSection(p)}
    ${related.length?`<section class="section"><h2 class="ornament">Similar styles</h2><div class="product-grid">${cards(related)}</div></section>`:""}
    ${previous.length ? `<section class="section"><h2 class="ornament">Recently Viewed</h2><div class="product-grid">${cards(previous.slice(0,4).map(productById))}</div></section>` : ""}`;
  if (info.verified && !directFile) productReviews(p.id);
  if($(".zoom img")?.tagName==="IMG")productGallery(p);
  else $(".zoom").onclick = () => modal(p.name, itemImage(p,true,form.elements.colour.value), "photo-view");
  $("#size-chart").onclick = () => modal("Size Guide", sizeGuide());
  const postal=$("#postal-check");
  const lookup=()=>showPin($("#postcode").value,$("[role=status]",postal));
  postal.onsubmit=e=>{e.preventDefault();lookup();};
  postal.oninput=lookup;
  if(sessionPin()){ $("#postcode").value=sessionPin();lookup(); }
  const form = $("#select-product");
  const requested=inventoryFor(p).find(v=>v.sku===params.get("sku"));
  if ((params.has("sku") && !requested) || (params.has("colour") && !p.colours.includes(params.get("colour")))) {
    const warning = document.createElement("p");
    warning.className="notice";
    warning.textContent="That selection is unavailable. Showing "+p.colours[0]+". Please check your choice before ordering.";
    form.prepend(warning);
  }
  chooseOptions(form,p,requested?.colour || params.get("colour"),requested?.size);
  if (info.verified && p.availability === "OutOfStock") {
    const buy = $(".buy .btn", form);
    buy.textContent = "Out of stock";
    buy.disabled = true;
  }
  form.onchange = () => {
    updatePreview(p,form,".zoom","#colour-caption");
    const currentShade=form.elements.colour.value;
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
    addSelection(p, colour, size, e.submitter?.value === "checkout",Number(form.elements.qty?.value||1));
  };
}

// The displayed quantity is advisory. Checkout checks the current stock again.
const availableUnits = new Map();
function cartReady(){
  return cart.every(line=>line.qty<=unitsFor(productById(line.id),line.colour,line.size));
}
function stockLabel(p,size){
  const choices=inventoryFor(p).filter(v=>!size||size===v.size);
  if(!choices.length || choices.some(v=>!availableUnits.has(v.sku)))return "";
  const total=choices.reduce((n,v)=>n+availableUnits.get(v.sku),0);
  return total?("In stock"+(size?" · "+total+" available":"")):"Out of stock";
}
// No customer records travel with this response. Final reservations are atomic.
async function syncAvailability(){
  if(directFile)return;
  try{
    const res=await fetch("/api/commerce/availability",{cache:"no-store",signal:AbortSignal.timeout(4500)});
    if(!res.ok)return;
    const {inventory}=await res.json();
    for(const p of products)for(const v of inventoryFor(p)){
      const n=inventory[v.sku];
      if(Number.isSafeInteger(n) && n>=0)availableUnits.set(v.sku,n);
    }
    for(const el of $$("[data-item-stock]")){
      const label=stockLabel(productById(el.dataset.itemStock),el.dataset.size);
      el.textContent=label;
      const quick=el.closest(".card")?.querySelector("[data-buy]");
      if(quick)quick.disabled=label==="Out of stock";
      const add=el.closest(".card")?.querySelector("[data-bag-first]");
      if(add)add.disabled=label==="Out of stock";
    }
    if(page==="compare"&&document.activeElement!==$("#compare-pin"))comparePage();
    if(page==="cart"){
      const proceed=$(".order-summary a.btn");
      if(cartReady()&&!proceed&&$(".order-summary [role=alert]")){
        $(".order-summary [role=alert]").outerHTML='<a href="checkout.html" class="btn">Proceed to checkout</a>';
      }
      if(!cartReady() && proceed)proceed.outerHTML='<p role="alert">Please remove unavailable items or lower the quantity.</p>';
      for(const btn of $$("[data-action=plus]")){
        const line=cart[Number(btn.dataset.row)];
        if(line)btn.disabled=line.qty>=unitsFor(productById(line.id),line.colour,line.size);
      }
    }
  }catch{/* The order server still validates stock. */ }
}
function unitsFor(p,colour,size) {
  const v=selectionOf(p,colour,size);
  return v ? Math.min(v.units,availableUnits.get(v.sku) ?? v.units) : 0;
}
function stockMessage(p,form,note) {
  if (!note || !p.stock) return;
  const sold=inventoryFor(p).filter(v=>availableUnits.get(v.sku)===0);
  for(const input of form.querySelectorAll?.('input[name=size]')||[]){
    input.disabled=sold.some(v=>v.size===input.value);
    if(input.disabled)input.checked=false;
  }
  const alerts=form.querySelector?.(".stock-options");
  if(alerts && alerts.dataset){
    alerts.innerHTML=sold.map(v=>`<button class="text-link" type="button" data-stock="${v.sku}">${escapeHTML(v.size)} sold out · Request an alert</button>`).join("");
    for(const b of alerts.querySelectorAll("button"))b.onclick=()=>alertForm(p,sold.find(v=>v.sku===b.dataset.stock));
  }
  const v=selectionOf(p,form.elements.colour?.value || p.colours[0],form.elements.size?.value || p.sizes[0]);
  const blocked=!canBuyNow(p) || sold.length===p.sizes.length || (v && availableUnits.get(v.sku)===0 &&
    (p.sizes.length===1 || !!form.elements.size?.value));
  form.querySelectorAll?.('button[type="submit"]').forEach(button=>button.disabled=!!blocked);
  if (!v || (p.sizes.length>1 && !form.elements.size?.value)) {
    note.textContent=sold.length===p.sizes.length?"All sizes are currently sold out.":"Choose an available size.";
    return;
  }
  const count=unitsFor(p,v.colour,v.size);
  if(form.elements.qty)form.elements.qty.max=Math.max(1,count);
  const text=availableUnits.has(v.sku) ? (count ? "In stock · "+count+" available per order" : "Sold out") : "Stock checked at checkout";
  note.textContent=v.sku+" · "+text;
}
function alertForm(p,option){
  modal("Size updates",`<p>${escapeHTML(p.name)} · ${escapeHTML(option.colour)} · ${escapeHTML(option.size)}</p>
    <form class="stack" id="request-size">
    <label>Email address<input type="email" name="email" maxlength="150" autocomplete="email" required></label>
    <label class="check"><input type="checkbox" name="consent" required>Contact me once by email if this size returns within 90 days.</label>
    <small>Our team reviews requests. No reservation or marketing subscription. <a href="privacy.html">Privacy</a></small>
    <button class="btn">Request an alert</button><p role="status"></p></form>`);
  const f=$("#request-size"), status=$("[role=status]",f), button=$("button",f);
  f.onsubmit=async e=>{
    e.preventDefault();
    button.disabled=true;
    try{
      await customerTool("restock",{email:f.elements.email.value.trim(),sku:option.sku,consent:f.elements.consent.checked});
      f.reset();
      status.textContent="Request saved. Your size will be checked by our team.";
    }catch{
      status.textContent="Couldn’t save this request. Refresh to check availability or contact a stylist.";
      button.disabled=false;
    }
  };
}
async function requestStock(p,form) {
  if (directFile || typeof fetch!=="function") return;
  try {
    const data=await paymentAPI("inventory?id="+p.id);
    for(const v of inventoryFor(p)){
      const count=data.stock?.[v.sku];
      if(Number.isInteger(count) && count>=0) availableUnits.set(v.sku,count);
    }
    if(page==="product" && form.id==="select-product"){
      const label=stockLabel(p,"");
      const tag=$("#product-schema");
      if(tag && label){
        const data=JSON.parse(tag.textContent);
        if(data.offers){
          data.offers.availability="https://schema.org/"+(label==="Out of stock"?"OutOfStock":"InStock");
          tag.textContent=JSON.stringify(data);
        }
      }
      const buy=$(".buy-now",form);
      if(buy && label)buy.textContent=label==="Out of stock"?"Out of stock":"Buy now";
    }
    if(form.isConnected)form.onchange();
  } catch { /* Never promise availability if the live count cannot be loaded. */ }
}
function addSelection(p, colour, size, checkoutNow,qty=1) {
  if (!p.colours.includes(colour) || !p.sizes.includes(size)) return toast("Please choose a valid colour and size.");
  if (checkoutNow && !canBuyNow(p)){reportShoppingIssue("buy",p.id);return toast("This piece is unavailable.");}
  const match = cart.find(row => row.id === p.id && row.size === size && row.colour === colour);
  const limit=unitsFor(p,colour,size);
  if (!Number.isInteger(qty)||qty<1||(checkoutNow ? 0 : match?.qty||0)+qty>limit){reportShoppingIssue(limit?"cart":"stock",p.id);return toast(limit ? "Maximum "+limit+" for this size and colour." : "Sold out. Choose another option.");}
  if(checkoutNow){
    const destination=new URL("checkout.html",document.baseURI);
    destination.searchParams.set("buy",selectionOf(p,colour,size).sku);
    destination.searchParams.set("qty",qty);
    countAction("bag",p.id);
    location.href=destination.href;
    return;
  }
  if (match) match.qty+=qty;
  else cart.push({id:p.id,colour,size,qty});
  saveCart();
  countAction("bag",p.id);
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
    save("remindAt",0);
  }
  save("cart", cart);
  updateBadges();
}
function totals() {
  return bagTotals(cart, promo, products, boutiqueEvent);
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
    <h2>${solo?"Buy now":"Order summary"}</h2>
    ${solo?'<p class="solo-note">This checkout includes only your selection. Your shopping bag stays saved.</p>':""}
    ${buyingTerms()}
    ${isBag ? "" : lines + (gift ? "<p>Gift wrapping requested</p>" : "")}
    ${productSavings ? `<div class="row"><span>Total MRP</span><span>${money(subtotal + productSavings)}</span></div>
    <div class="row savings"><span>Product discounts</span><span>−${money(productSavings)}</span></div>` : ""}
    <div class="row"><span>${productSavings ? "Sale subtotal" : "Subtotal"}</span><span>${money(subtotal)}</span></div>
    ${(codeApplied||discount) ? `<div class="row"><span>${boutiqueEvent?"Best applicable promotion "+escapeHTML(promo):escapeHTML(promo)} ${isBag && codeApplied ? '<button id="remove-code" class="text-link">Remove</button>' : ""}</span><span>${discount ? "−" : ""}${money(discount)}</span></div>` : ""}
    ${isBag || codeApplied ? `<small>${codeApplied && !discount ? "These items are at their lowest eligible price." : "Use ROYAL10 for up to 10% off eligible pieces. Total savings are capped at 30% per item."}</small>` : ""}
    ${isBag && !codeApplied ? `<form class="inline" id="promo"><input name="code" placeholder="Discount code" aria-label="Discount code" required maxlength="32"><button>Apply</button></form><small role="alert" id="promo-error"></small>` : ""}
    <div class="row"><span>Shipping charged at checkout</span><span>₹0</span></div>
    <small>Prices include applicable taxes. Confirm special delivery arrangements before payment.</small>
    <div class="row total"><span>Total</span><strong>${money(total)}</strong></div>
    ${productSavings ? `<p class="savings">You save ${money(productSavings + discount)}</p>` : ""}
    ${isBag ? `<p class="pay-hint"><strong>Choose a payment method at checkout.</strong></p>
    <p class="pay-cod">${codPlan ?
      "Cash on delivery · " + paiseText(codPlan.now) + " non-refundable advance (20%) and " + paiseText(codPlan.delivery) + " in cash on delivery." :
      "Full payment is required before dispatch."}</p>
    <p class="pay-cod">For personal shopping, choose WhatsApp concierge at checkout.</p>` : ""}
    ${!canOrder(cart,products)||!cartReady() ? "<small>Review the sizes and quantities in your bag. An item is unavailable or exceeds stock.</small>" : ""}
    ${isBag ? (cartReady()?'<a class="btn" href="checkout.html">Proceed to checkout</a>':'<p role="alert">Please remove unavailable items or lower the quantity.</p>') : `${solo?`<a class="text-link" href="${selectionLink(productById(cart[0].id),cart[0].colour,cart[0].size)}">Change size or quantity</a>`:'<a class="text-link" href="cart.html">Edit bag</a>'}
    <button class="text-link" type="button" id="checkout-code">${codeApplied?"Remove ROYAL10":"Apply ROYAL10"}</button><small role="status">Up to 10% extra on eligible pieces. Total savings are capped at 30%.</small>`}
  </div>`;
}
function renderBag() {
  const view = $("#bag-view");
  if (!cart.length) {
    view.innerHTML = empty("Your bag is empty", "Choose a piece from the collection to get started.");
    return;
  }
  const priorPin=$("#bag-pin")?.value||sessionPin();
  const rows = cart.map((line, i) => {
    const p = productById(line.id);
    return `<article class="bag-item">
      <a href="${selectionLink(p,line.colour,line.size)}">${itemImage(p,false,line.colour)}</a>
      <div>
        <h3><a href="${selectionLink(p,line.colour,line.size)}">${p.name}</a></h3>
        <small>${lineInfo(line)}</small><small data-item-stock="${p.id}" data-size="${escapeHTML(line.size)}">${stockLabel(p,line.size)}</small>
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
    <aside><form class="pin-form bag-pin" id="bag-postal"><label for="bag-pin">Check delivery for your bag</label>
      <div class="inline"><input id="bag-pin" inputmode="numeric" autocomplete="postal-code" maxlength="6" pattern="[1-9][0-9]{5}" required placeholder="Six-digit PIN"><button>Check</button></div>
      <small role="status">Enter your PIN for delivery and pickup information.</small></form>
      ${summary(true)}<label class="check bag-reminder"><input type="checkbox" id="remind" ${read("remindAt",0)>0?"checked":""}>Remind me about this bag on my next visit after 24 hours, on this browser only.</label></aside></div>`;
  const lookupBag=()=>showPin($("#bag-pin").value,$("#bag-postal [role=status]"));
  $("#bag-postal").onsubmit=e=>{e.preventDefault();lookupBag();};
  $("#bag-pin").oninput=lookupBag;
  if(priorPin){$("#bag-pin").value=priorPin;lookupBag();}
  $("#remind").onchange=e=>save("remindAt",e.target.checked?Date.now()+86400000:0);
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
      <p>Use a supported UPI app such as Google Pay, PhonePe, Paytm or BHIM.</p>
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
  let {subtotal, productSavings, discount, total} = totals();
  function summaryPanel(){
    $("#summary").innerHTML = summary(false);
    $("#checkout-code").onclick=()=>{
      if(busy)return;
      promo=promo==="ROYAL10"?"":"ROYAL10";
      save("promo",promo);
      ({subtotal,productSavings,discount,total}=totals());
      attempt=undefined;
      cod.disabled=!paymentPlan(total,"cod");
      summaryPanel();
      updateChoice();
      $("#checkout-code").focus();
      toast("Total due "+money(total));
    };
  }
  summaryPanel();
  const form = $("#order");
  const {phone,address,method,consent} = form.elements;
  if(form.elements.pin){
    form.elements.alternate.onchange=()=>{
      const enabled=form.elements.alternate.checked;
      $("#billing-note").hidden=form.elements.billing.disabled=!enabled;
      const billingSelect=$("#bill-picker select");
      if(billingSelect)billingSelect.disabled=!enabled;
      form.elements.billing.required=enabled;
    };
    form.elements.pin.oninput=e=>{
      e.target.setCustomValidity("");
      const hint=$("#delivery-check");
      if(hint)showPin(e.target.value,hint);
    };
    if(form.elements.notify)form.elements.notify.onchange=e=>{form.elements.email.required=e.target.checked;};
    const {invoiceRequested,business,buyerGstin}=form.elements;
    if(invoiceRequested){
      invoiceRequested.onchange=()=>{
        $("#gst-options").hidden=business.disabled=buyerGstin.disabled=!invoiceRequested.checked;
        buyerGstin.setCustomValidity("");
      };
      buyerGstin.oninput=()=>{buyerGstin.value=buyerGstin.value.toUpperCase().trim();buyerGstin.setCustomValidity("");};
      business.oninput=()=>buyerGstin.setCustomValidity("");
      invoiceRequested.onchange();
    }
    if(!form.elements.pin.value)form.elements.pin.value=sessionPin();
    if(form.elements.pin.value)showPin(form.elements.pin.value,$("#delivery-check"));
    savedDelivery(form);
  }
  const notice = $("#payment-notice"), status = $("#payment-status");
  const pay = $("#pay"), ask = $("#ask-order");
  const delivery = $("#delivery-details"), splitBox = $("#payment-split");
  const waNote = $("#wa-note");
  const available = canOrder(cart, products) && cartReady();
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
      for(const ch of ["sms","whatsapp"]){
        const field=form.elements[ch];
        if(field&&config.channels?.includes(ch)){field.disabled=false;field.closest("label").hidden=false;}
      }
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
      view.innerHTML = `<p>Royal Ranch · Elysian Threads Private Limited · GSTIN ${STORE.gstin} · CIN ${STORE.cin}</p><h2>${mode === "test" ? "Test completed · No charge" : result.delivery ? "Advance received" : "Payment received"}</h2>
        <p>Order reference <strong>${escapeHTML(result.reference)}</strong></p>
        ${mode==="live"?`<a class="text-link" href="tracking.html#${escapeHTML(result.reference)}">Track order &amp; print summary</a>`:""}
        <p>${mode === "test" ? "Test amount" : "Paid online"} · ${paiseText(result.now)}</p>
        ${result.delivery ? `<p>${mode === "test" ? "Test balance" : "Cash due on delivery"} · ${paiseText(result.delivery)}</p>` : ""}
        <a class="btn" href="shop.html">Continue shopping</a>`;
      if (!solo && mode === "live" && JSON.stringify(cart) === JSON.stringify(loadCart()) && promo === read("promo","")) {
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
      customer:data.customer.trim(), email:data.email?.trim()||undefined, sms:data.sms==="on"?true:undefined,whatsapp:data.whatsapp==="on"?true:undefined,notify:data.notify==="on"&&data.email?.trim()?true:undefined, phone:data.phone.trim(), address:data.address.trim(),pin:data.pin,billing:data.alternate==="on"?data.billing.trim():undefined,
      ...(data.invoiceRequested==="on"?{invoiceRequested:true,business:data.business?.trim()||undefined,buyerGstin:data.buyerGstin?.trim().toUpperCase()||undefined}:{}),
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
        <p>Royal Ranch · Elysian Threads Private Limited · GSTIN ${STORE.gstin} · CIN ${STORE.cin}</p><p>Save your order reference <strong>${reference}</strong>. We’ll confirm your order after verifying receipt.</p>
        <a class="text-link" href="tracking.html#${reference}">Track order &amp; print summary</a> <a class="text-link" href="support.html?topic=payment#complaint">Report a payment issue</a>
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
      reportShoppingIssue(error.conflict?"stock":"checkout");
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
            {method:"upi"}, {method:"card"}, {method:"netbanking"}, {method:"wallet"}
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
      const widget=new window.Razorpay(options);
      widget.on?.("payment.failed",()=>reportShoppingIssue("gateway"));
      widget.open();
    } catch (error) {
      lock(false);
      if(error.conflict) return inform("Stock or order details changed. Check your bag. If already debited, contact us before retrying.");
      reportShoppingIssue("gateway");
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
    if(!cartReady())return inform("Your selection is no longer available. Please check your size and quantity.");
    const data = Object.fromEntries(new FormData(form));
    if(boutiqueEvent && Date.now()>=boutiqueEvent.localEnd)return inform("The offer ended. Reload to review the current total.");
    if(form.elements.pin && !validPin(data.pin)){
      form.elements.pin.setCustomValidity("PIN not listed. Check the code or contact the boutique.");
      return form.elements.pin.reportValidity();
    }
    if(data.invoiceRequested==="on"&&(data.buyerGstin?.trim()||data.business?.trim())){
      if(!data.business?.trim()||!validTaxNumber(data.buyerGstin?.trim().toUpperCase())){
        form.elements.buyerGstin.setCustomValidity("Enter your business name and a valid 15-character GSTIN, or leave both blank.");
        return form.elements.buyerGstin.reportValidity();
      }
    }
    const digits = data.phone.replace(/[\s()+-]/g,"");
    if (!/^(?:91|0)?[6-9]\d{9}$/.test(digits)) {
      phone.setCustomValidity("Enter a 10-digit Indian mobile number, optionally with +91.");
      return phone.reportValidity();
    }
    if (data.address.trim().length < 8) {
      address.setCustomValidity("Please include your full delivery address.");
      return address.reportValidity();
    }
    if(form.elements.city){
      if(!data.city?.trim()||!data.region?.trim()){
        inform("Please check your city and state for delivery.");
        form.elements[!data.city?.trim()?"city":"region"].focus();return;
      }
      data.address=completeStreet(data);
      if(data.address.length>480)return inform("Please shorten the address, including city and state, to 480 characters.");
    }
    const plan = paymentPlan(total, data.method);
    if (!plan || (data.method === "cod" && !consent.checked)) return inform("Please review your payment choice.");
    if(data.remember==="on" && e.submitter===pay){
      const {customer,phone,address,pin}=data;
      customerTool("address",{customer,phone,address,pin}).catch(()=>toast("Couldn’t save the address for next time."));
    }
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
// Customer tools only request data on the hosted store. No address is saved on the device.
async function customerTool(path,data) {
  if(directFile)throw Error("Use the live store to continue.");
  const r=await fetch("/api/commerce/"+path,{method:data?"POST":"GET",credentials:"same-origin",cache:"no-store",
    headers:data?{"Content-Type":"application/json"}:{},body:data?JSON.stringify(data):undefined});
  if(!r.ok)throw Error("Service unavailable.");
  return r.json();
}
async function downloadInvoice(reference,phone){
  const r=await fetch("/api/commerce/invoice",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({phone,reference})});
  if(!r.ok||!r.headers.get("content-type")?.startsWith("application/pdf"))throw Error();
  const link=document.createElement("a");link.href=URL.createObjectURL(await r.blob());link.download="Royal-Ranch-"+reference+".pdf";link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function tracking() {
  trackingHelp();
  const form=$("#track"), out=$("#order-update");
  const ref=location.hash.slice(1);
  if(/^[a-f0-9-]{36}$/i.test(ref))form.elements.reference.value=ref;
  let timer,version=0;
  function reset(){version++;clearTimeout(timer);out.replaceChildren();}
  form.oninput=reset;
  window.addEventListener("pagehide",reset);
  form.onsubmit = async e => {
    e.preventDefault();
    reset();
    const current=version;
    const reference=form.elements.reference.value.trim(),phone=form.elements.phone.value;
    out.textContent="Looking up your order…";
    async function check(){
      if(current!==version)return;
      try{
        const o=await customerTool("track",{reference,phone});
        if(current!==version)return;
        const detail=o.items.map(i=>`<li><b>${escapeHTML(i.name)}</b> · ${escapeHTML(i.colour)} · ${escapeHTML(i.size)} × ${i.qty}<br>
          ${i.originalPrice>i.price?`<s>MRP ${money(i.originalPrice*i.qty)}</s> ${i.discountPercent}% off · `:""}${money(i.price*i.qty)}</li>`).join("");
        const state=`${o.stage} · ${o.paid?"Payment confirmed":"Payment unconfirmed"}${o.refund?" · Refund "+o.refund.toLowerCase():""}`;
        const status=`<h3>${escapeHTML(state)}</h3>${parcelStatus(o)}`;
        const currentState=status+"-"+o.invoice+"-"+o.canReturn;
        if(out.dataset.status!==currentState||!out.querySelector("article")){
          out.dataset.status=currentState;
          out.innerHTML=`<article class="panel stack">
            <small>ROYAL RANCH · ${new Date(o.created*1000).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"})}</small>
            <h2>${o.paid?"Payment receipt":"Order summary"}</h2><strong>${escapeHTML(reference)}</strong>${status}
            <ul>${detail}</ul><div>Product savings · ${money(o.savings)}<br>Coupon savings · ${money(o.discount)}</div>
            <strong>Order total · ${paiseText(o.total)}</strong>
            <small>Marketed by Elysian Threads Private Limited · GSTIN ${STORE.gstin}. ${o.invoice?"A separate tax invoice is available below.":"For a GST invoice, contact customer care."} This document is a ${o.paid?"payment acknowledgement":"pending order summary"} only.</small>
            <button class="btn" type="button">Print or save ${o.paid?"receipt":"summary"}</button>
            ${o.invoice?'<button type="button" class="btn" data-invoice>Download GST invoice</button>':""}
            ${o.canReturn?`<details class="return-request"><summary>Request a return</summary>
              <p>Within seven days of delivery you can request a return of this order. For a partial return, <a class="text-link" href="contact.html">contact us</a>.</p>
              <label>Reason<select data-reason><option>Size or fit</option><option>Damaged on arrival</option><option>Wrong item</option><option>Changed my mind</option><option>Other</option></select></label>
              <button type="button" data-return class="btn">Send return request</button></details>`:""}
            <p role="status" data-result></p><small>Updates every minute while this page is open.</small></article>`;
          out.querySelector("button").onclick=()=>window.print();
          const send=out.querySelector("[data-return]"),pdf=out.querySelector("[data-invoice]"),feedback=out.querySelector("[data-result]");
          if(send)send.onclick=async()=>{
            send.disabled=true;
            try{
              await customerTool("return",{reference,phone,reason:out.querySelector("[data-reason]").value});
              if(current!==version)return;
              clearTimeout(timer);await check();
            }catch{feedback.textContent="Please refresh the order status or contact customer care for assistance.";send.disabled=false;}
          };
          if(pdf)pdf.onclick=async()=>{
            pdf.disabled=true;
            try{
              await downloadInvoice(reference,phone);
            }catch{feedback.textContent="Please retry the download or contact customer care.";}
            finally{pdf.disabled=false;}
          };
        }
        timer=setTimeout(check,60000);
      }catch{
        if(current!==version)return;
        out.textContent="We couldn’t match that order. Check the reference and mobile number or sign in with the account you used. For help, contact the boutique.";
      }
    }
    await check();
  };
}
// Saved addresses are tied to the signed-in account, never to device storage.
async function savedDelivery(form) {
  if(directFile||!form.elements.pin)return;
  try{
    const {addresses=[]}=await customerTool("address");
    $("#save-option").hidden=false;
    if(!addresses.length)return;
    const choices='<option value="">Enter a new address</option>'+addresses.map((r,i)=>`<option value="${i}">${i?"":"Default · "}${escapeHTML(r.customer)} · ${escapeHTML(r.address.slice(0,48))} · ${escapeHTML(r.pin)}</option>`).join("");
    const book=$("#address-picker"),bill=$("#bill-picker");
    book.innerHTML=`<label>Deliver to<select>${choices}</select></label>`;
    bill.innerHTML=`<label>Billing address<select>${choices}</select></label>`;
    const pick=$("select",book);
    function apply(){
      const row=addresses[pick.value];
      for(const key of ["customer","phone","address","pin"]){
        const input=form.elements[key];input.value=row?.[key]||"";input.setCustomValidity("");
      }
      form.elements.remember.checked=false;
      fillLocation({},true);
      if(row)showPin(row.pin,$("#delivery-check"));
      else {pinRead++;rememberPin("");$("#delivery-check").textContent="Enter a delivery PIN.";}
    }
    pick.onchange=apply;
    $("select",bill).onchange=e=>{
      const row=addresses[e.target.value];
      const combined=row?[row.customer,row.address,row.pin].join(", "):"";
      form.elements.billing.maxLength=620;
      form.elements.billing.value=combined;
    };
    if(!["customer","phone","address","pin"].some(k=>form.elements[k].value)){
      pick.value="0";apply();
    }
  }catch{/* Guest checkout remains available. */}
}

// Page entry point. All scripts load after the HTML is ready.
function syncState() {
  cart = loadCart();
  saved = readList("wishlist").filter(id => productById(id));
  recent = readList("recent").filter(id => productById(id));
  promo = read("promo", "");
  gift = !solo && read("gift", false) === true;
  giftNote = solo?"":String(read("note", ""));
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
    const id=Number(el.dataset.buy || el.querySelector("[data-piece]")?.dataset.piece || el.getAttribute("href")?.match(/(?:products\/rr-|product\.html\?id=)(\d+)/)?.[1]);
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

function footwearEdit(){
  const list=page==="women-shoes"?womensFootwear():sneakers;
  const query=$("#edit-query"), shade=$("#edit-shade"), sort=$("#edit-sort");
  for(const colour of unique(list.map(p=>p.colours[0])).sort())shade.add(new Option(colour,colour));
  function draw(){
    const rows=list.filter(p=>(!shade.value || p.colours[0]===shade.value) && matchesSearch(p,query.value));
    if(sort.value)rows.sort((a,b)=>sort.value==="low"?a.price-b.price:b.price-a.price);
    $("#edit-count").textContent=rows.length+(rows.length===1?" style":" styles");
    $("#catalogue").innerHTML=cards(rows)||'<p class="no-results">No matches. Try another name or colour.</p>';
  }
  query.oninput=shade.onchange=sort.onchange=draw;
  draw();
}
function productGallery(p){
  const main=$(".zoom img");
  for(const thumb of $$(".gallery-rail a"))thumb.onclick=e=>{
    e.preventDefault();
    main.src=thumb.href;
    main.alt=$("img",thumb).alt;
    $$(".gallery-rail a").forEach(a=>a.setAttribute("aria-current",a===thumb));
  };
  $(".zoom").ondblclick=e=>e.preventDefault();
  const hero=$(".zoom");
  hero.onclick=e=>inspectPhotos(p,main,e?.detail===1);
  hero.onpointermove=e=>{
    if(e.pointerType!=="mouse"||!main.complete)return;
    const r=hero.getBoundingClientRect();
    main.style.transformOrigin=((e.clientX-r.left)*100/r.width)+"% "+((e.clientY-r.top)*100/r.height)+"%";
    hero.classList.add("magnifying");
  };
  hero.onpointerleave=()=>hero.classList.remove("magnifying");
}
function inspectPhotos(p,main,fromTap=false){
    const spin=Array.isArray(p.spinFrames)&&p.spinFrames.length>=12&&p.spinFrames.every(f=>/^images\/[\w/-]+\.(webp|avif)$/.test(f))?p.spinFrames:null;
    const photos=p.photos?.length ? p.photos : [p.detailImage||p.image];
    let i=Math.max(0,photos.findIndex(f=>new URL(f,document.baseURI).href===main.src));
    const markup=`<div class="inspect-actions">
      ${photos.length>1?'<button type="button" aria-label="Previous photo" data-previous>Prev</button><span role="status"></span><button type="button" aria-label="Next photo" data-next>Next</button>':""}
      ${spin?'<button type="button" data-spin aria-pressed="false">360°</button>':""}
      <button type="button" aria-pressed="false" data-zoom>Zoom in</button>
      <button type="button" data-screen>Full screen</button><a class="text-link" href="${photos[i]}" rel="noopener noreferrer" target="_blank">Original</a></div>
      <div class="inspect-area"><img draggable="false" alt="${escapeHTML(main.alt)}" src="${photos[i]}"><span hidden aria-hidden="true" data-lens></span></div>`;
    modal(escapeHTML(p.name),markup,"photo-view");
    const root=$("#dialog"),zoom=$("[data-zoom]",root),pane=$(".inspect-area",root);
    root.classList.remove("full-photo");
    const photo=$("img",pane),lens=$("[data-lens]",root);
    let scale=1,tx=0,ty=0,distance=0,lastTap=0,dragged=false;
    const points=new Map(),clamp=(n,lim)=>Math.max(-lim,Math.min(lim,n));
    function paint(){
      tx=clamp(tx,pane.clientWidth*(scale-1)/2);ty=clamp(ty,pane.clientHeight*(scale-1)/2);
      photo.style.transform=`translate(${tx}px,${ty}px) scale(${scale})`;
      zoom.setAttribute("aria-pressed",scale>1?"true":"false");zoom.textContent=scale>1?"Fit image":"Zoom in";
      pane.style.cursor=scale>1?"grab":"zoom-in";
    }
    function enlarge(active,x,y){
      const box=pane.getBoundingClientRect();
      scale=active?2.2:1;
      tx=x==null?0:(box.left+box.width/2-x)*(scale-1);
      ty=y==null?0:(box.top+box.height/2-y)*(scale-1);
      lens.hidden=true;paint();
    }
    const gap=()=>{const [a,b]=[...points.values()];return Math.hypot(a.x-b.x,a.y-b.y);};
    if(fromTap)lastTap=Date.now();
    let justZoomed=0;
    if(spin){
      const spinButton=$("[data-spin]",root);
      spinButton.onclick=()=>{
        const active=spinButton.getAttribute("aria-pressed")==="false";
        spinButton.setAttribute("aria-pressed",String(active));enlarge(false);
        if(!active){$("[data-rotation]",root)?.remove();photo.src=photos[i];return;}
        const slider=document.createElement("input");
        slider.type="range";slider.min=0;slider.max=spin.length-1;slider.value=0;
        slider.dataset.rotation="";slider.setAttribute("aria-label","Rotate product");
        slider.oninput=()=>{photo.src=spin[Number(slider.value)];};slider.oninput();
        pane.after(slider);
      };
    }
    pane.onpointerdown=e=>{
      if(e.button!==0)return;
      pane.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});
      dragged=points.size>1;distance=points.size===2?gap():0;lens.hidden=true;
    };
    pane.onpointermove=e=>{
      const old=points.get(e.pointerId);
      if(!old){
        if(e.pointerType!=="mouse"||scale!==1)return;
        const r=photo.getBoundingClientRect(),ratio=Math.min(r.width/photo.naturalWidth,r.height/photo.naturalHeight);
        const w=ratio*photo.naturalWidth,h=ratio*photo.naturalHeight;
        const x=e.clientX-r.left,y=e.clientY-r.top,u=x-(r.width-w)/2,v=y-(r.height-h)/2;
        if(!w||u<0||u>w||v<0||v>h){lens.hidden=true;return;}
        lens.hidden=false;
        Object.assign(lens.style,{left:x+"px",top:y+"px",backgroundImage:`url("${photo.src}")`,backgroundSize:`${w*2.5}px ${h*2.5}px`,backgroundPosition:`${86-u*2.5}px ${86-v*2.5}px`});return;
      }
      const dx=e.clientX-old.x,dy=e.clientY-old.y;
      if(Math.abs(dx)+Math.abs(dy)>3)dragged=true;
      points.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(points.size===2){const next=gap();if(distance)scale=Math.min(4,Math.max(1,scale*next/distance));distance=next;}
      else if(scale>1){tx+=dx;ty+=dy;}
      paint();
    };
    pane.onpointerup=e=>{
      points.delete(e.pointerId);
      if(points.size||dragged)return;
      if(e.pointerType==="touch"||fromTap){
        const now=Date.now();fromTap=false;if(now-lastTap<330){justZoomed=now;enlarge(scale===1,e.clientX,e.clientY);lastTap=0;}else lastTap=now;
      }
    };
    pane.onpointercancel=e=>{points.delete(e.pointerId);dragged=true;};
    pane.onpointerleave=()=>lens.hidden=true;
    pane.ondblclick=e=>{if(!dragged&&Date.now()-justZoomed>350)enlarge(scale===1,e.clientX,e.clientY);};
    zoom.onclick=()=>enlarge(scale===1);
    const full=$("[data-screen]",root);
    full.onclick=()=>{
      root.classList.toggle("full-photo");
      full.textContent=root.classList.contains("full-photo")?"Exit full screen":"Full screen";
      enlarge(false);
    };

    function step(n){
      if(spin&&$("[data-rotation]",root))$("[data-spin]",root).click();
      i=(i+n+photos.length)%photos.length;
      enlarge(false);
      $("img",pane).src=photos[i];
      $("img",pane).alt=p.name+" in "+p.colours[0]+" · View "+(i+1);
      $("a",root).href=photos[i];
      $("[role=status]",root).textContent=(i+1)+" / "+photos.length;
    }

    if(photos.length>1){
      step(0);
      $("[data-previous]",root).onclick=()=>step(-1);
      $("[data-next]",root).onclick=()=>step(1);
      root.onkeydown=e=>{
        if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();step(e.key==="ArrowRight"?1:-1);}
      };
    }
}

navigation();
footer();
if(page!=="utility"){
document.addEventListener("click",e=>{
  compareClick(e);
  const mega=$(".mega");
  if(mega && !mega.contains(e.target))mega.open=false;
});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$(".mega"))$(".mega").open=false;});
if(page==="compare")comparePage();
if(page==="offers"&&directFile)$("#offer-products").innerHTML=cards(products);
homeScreenNavigation();
syncState();
if(!["cart","checkout","pay","tracking","admin"].includes(page) && read("remindAt",0)>0 && read("remindAt",0)<=Date.now()){
  save("remindAt",0);
  if(cart.length)$("#content")?.insertAdjacentHTML("afterbegin",'<div class="bag-return"><a href="cart.html">Your saved bag is here. Review prices and sizes</a><button type="button" aria-label="Dismiss reminder">×</button></div>');
  const dismiss=$(".bag-return button");
  if(dismiss)dismiss.onclick=()=>dismiss.parentElement.remove();
}
$$("[data-icon]").forEach(el => el.innerHTML = icon(el.dataset.icon));
if (page === "index") home();
if (page === "shop") shop();
if (page === "product") productPage();
if(["index","cart","shop","wishlist","men-shoes","women-shoes","offers","compare"].includes(page)){
  syncAvailability();
  setInterval(()=>{if(!document.hidden)syncAvailability();},60000);
}
if (page === "checkout" && directFile) checkout();
if(!directFile && ["checkout","index","cart","product","shop","offers"].includes(page))loadEvent();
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
      (!solo && (gift !== read("gift",false) || giftNote !== read("note","")))) location.reload();
  } else {
    syncState();
    if(page==="compare")comparePage();
    else for(const button of $$("[data-compare]")){
      const active=comparisonSelection().includes(Number(button.dataset.compare));
      button.textContent=active?"Remove":"Compare";
      const item=productById(Number(button.dataset.compare));
      if(item)button.setAttribute("aria-label",(active?"Remove from comparison":"Add to compare")+" · "+item.name);
      button.setAttribute("aria-pressed",String(active));
    }
  }
}
window.addEventListener("pageshow", event => { if(event.persisted){refresh();restorePin();} });
window.addEventListener("storage", e => { if (e.key?.startsWith("royal.")) refresh(); });

if(page==="women-shoes" || page==="men-shoes")footwearEdit();
}
