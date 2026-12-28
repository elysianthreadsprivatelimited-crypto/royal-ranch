// Shared with the payment server. Edit these rules once, then publish both together.
// Prices and discounts use whole rupees. Razorpay accepts integer paise (100 = ₹1).
const COD_LIMIT = 50000;
// Full payment only. This switch is also enforced by the payment server.
const COD_ENABLED = false;
const COUPONS = { ROYAL10: 10 };

function bagTotals(lines, code, catalogue, event=null) {
  // Cap each piece separately. An item already at 30% cannot use another
  // item's remaining allowance. Keep paise until the final coupon rounding.
  const couponPercent = Object.hasOwn(COUPONS, code) ? COUPONS[code] : 0;
  let subtotal = 0, productSavings = 0, couponPaise = 0;
  for (const line of lines) {
    const item = catalogue.find(p => p.id === Number(line.id));
    const eligible=event && ["All",item.category,"RR-"+item.id].includes(event.scope);
    const percent=Math.max(couponPercent,eligible?event.rate:0);
    const original = item.originalPrice ?? item.price;
    const alreadySaved = original - item.price;
    const remaining = Math.max(0, Math.min(maxSaving(original) - alreadySaved, item.price - (item.couponFloor || 0)));
    subtotal += item.price * line.qty;
    productSavings += alreadySaved * line.qty;
    couponPaise += Math.min(item.price * percent, remaining * 100) * line.qty;
  }
  const discount = Math.round(couponPaise / 100);
  return { subtotal, productSavings, discount, total: subtotal - discount };
}

function paymentPlan(total, method) {
  const paise = total * 100;
  if (!Number.isSafeInteger(paise) || paise <= 0) return null;
  if (method === "online" || method === "transfer") return { now: paise, delivery: 0 };
  if (method !== "cod" || !COD_ENABLED || total > COD_LIMIT) return null;
  const advance = Math.round(paise / 5);
  return { now: advance, delivery: paise - advance };
}

// A mixed bag stays in preview until every line is ready to sell.
function canOrder(lines, catalogue) {
  const seen = new Set();
  return Array.isArray(lines) && lines.length > 0 && lines.every(line => {
    const key=JSON.stringify([line?.id,line?.colour,line?.size]);
    if (seen.has(key)) return false;
    seen.add(key);
    const item = catalogue.find(p => p.id === line?.id);
    return item?.verified === true && item.availability === "InStock" &&
      Number.isSafeInteger(item.price) && item.price > 0 &&
      item.colours.includes(line.colour) && item.sizes.includes(line.size) &&
      Number.isInteger(line.qty) && line.qty > 0 && line.qty <= 99 &&
      line.qty <= (item.stock?.[item.colours.indexOf(line.colour)]?.[item.sizes.indexOf(line.size)] ?? 0);
  });
}

// GST check character validation detects typing errors. It cannot verify registration.
function validTaxNumber(value){
  if(typeof value!=="string"||!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value))return false;
  const alphabet="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let sum=0;
  for(let i=0;i<14;i++){
    const term=alphabet.indexOf(value[i])*(i%2?2:1);
    sum+=Math.floor(term/36)+(term%36);
  }
  return alphabet[(36-sum%36)%36]===value[14];
}
