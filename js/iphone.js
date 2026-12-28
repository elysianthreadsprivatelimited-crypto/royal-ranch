// Safari normally opens the manifest start URL. Older installations can reopen
// the setup page itself, so take those installed users straight to the shop.
if (window.navigator.standalone === true || window.matchMedia?.("(display-mode: standalone)").matches) {
  window.location.replace("/");
} else {
  const year=document.getElementById("guide-year");
  if(year)year.textContent=new Date().getFullYear();
  const copy = document.getElementById("copy-setup");
  const status = document.getElementById("copy-status");
  const url = "https://royalranchluxury.shop/iphone";
  copy.hidden = false;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = "Link copied. Paste it in Safari.";
    } catch {
      status.textContent = "Press and hold to copy " + url;
    }
  };
}
