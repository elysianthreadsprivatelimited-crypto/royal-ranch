// Only release-approved, photographed styles are eligible. The original collections
// are read from the bundle. Later releases have their own indexed rows in D1.
const buyerPageSize=24;
const extensionId=n=>Number.isInteger(n)&&n>=90000000&&n<=99999999;
const buyerDepartments=["Men","Women","Kids","Footwear","Accessories"];
const approvedForSale=p=>purchasePhoto(p)&&p.availability==="InStock"&&p.price>0;
function buyerIndex(p){
  const text=[p.name,"RR-"+p.id,p.styleCode,p.category,p.collection,p.colours[0],p.description,
    p.tags,p.market?"men mens shoes trainers sneaker shoes for men":"",styleGroup(p),...p.features,...inventoryFor(p).map(v=>v.sku)].join(" ").toLowerCase();
  return {id:p.id,category:p.category,colour:p.colours[0],title:p.name,keywords:text,
    price:p.price,discount:p.discountPercent,variants:inventoryFor(p)};
}
const buyerLaunch=JSON.stringify(products.filter(approvedForSale).map(buyerIndex));
// Explicit field list. Never pass supplier contacts, authorisations or original sheets
// through to shoppers. A release error must fail closed before it reaches checkout.
function readBuyerStyle(row){
  if(!row||row.public!==1||row.reviewed!==1||!extensionId(row.id))return null;
  const x=JSON.parse(row.item),v=JSON.parse(row.variants);
  const text=(s,n)=>deskText(s,n,1)&&!/[<>"&]/.test(s);
  const file=key=>typeof key==="string"&&key.startsWith("images/catalogue/"+row.id+"/")&&
    /^[a-z0-9_-]+\.webp$/i.test(key.slice(key.lastIndexOf("/")+1))&&key.split("/").length===4;
  if(x.photoApproval!==row.colour||!text(row.title,130)||!text(row.colour,64)||
      !buyerDepartments.includes(row.category)||!text(x.description,1800)||!text(x.specifications,1000)||
      !Array.isArray(x.features)||!x.features.length||!x.features.every(f=>text(f,300))||
      !file(x.image)||!Array.isArray(x.photos)||!x.photos.every(file)||!v.length||
      !v.every(o=>text(o.size,30)&&deskInt(o.units,9999))||new Set(v.map(o=>o.size)).size!==v.length)return null;
  const p=applyProductDiscount({id:row.id,name:row.title,category:row.category,collection:"Royal Ranch",
    styleCode:"RR-"+row.id,tier:"Signature",description:x.description,features:x.features,
    specs:{Specifications:x.specifications},image:x.image,detailImage:x.photos[0],shareImage:x.photos[0],
    photos:x.photos,photoApproval:x.photoApproval,colours:[row.colour],sizes:v.map(o=>o.size),
    stock:[v.map(o=>o.units)],verified:true,availability:"InStock",newArrival:true,price:row.mrp,
    discountPercent:row.discount,path:"product?id="+row.id,tags:""});
  return approvedForSale(p)&&p.price===row.price&&inventoryFor(p).every((o,i)=>o.sku===v[i].sku)?p:null;
}
async function lookupBuyerStyles(db,ids){
  const missing=[...new Set(ids.filter(extensionId))];
  if(!missing.length)return [];
  if(missing.length>80)throw Error("Too many styles");
  const rows=await staffRows(db,"SELECT * FROM royal_buyer_styles WHERE public=1 AND reviewed=1 AND id IN (SELECT value FROM json_each(?))",JSON.stringify(missing));
  return rows.map(row=>{
    try{return readBuyerStyle(row);}catch{return null;}
  }).filter(Boolean);
}
// New styles are scoped to the current request. Never append to the shared Worker catalogue.
async function buyerOrderCatalogue(db,lines){
  if(!Array.isArray(lines))return products;
  const ids=lines.map(line=>line?.id);
  return ids.some(extensionId)?products.concat(await lookupBuyerStyles(db,ids)):products;
}
async function buyerList(db,query){
  if(query.has("ids")){
    const ids=query.get("ids").split(",").map(Number);
    if(!ids.length||ids.length>80||!ids.every(extensionId))return reject();
    return json({items:await lookupBuyerStyles(db,ids)});
  }
  const prop=key=>(query.get(key)||"").trim();
  const category=prop("category"),size=prop("size"),colour=prop("colour"),sort=prop("sort")||"featured";
  const page=Number(prop("page")||1),q=prop("q").toLowerCase().replace(/[’']s\b/g,"");
  const low=Number(prop("min")||0),high=Number(prop("max")||90071992547409);
  const orders={featured:"id DESC",low:"price,id",high:"price DESC,id",saving:"discount DESC,id",name:"title COLLATE NOCASE,id"};
  if(!Object.hasOwn(orders,sort)||!deskInt(page,1000000,1)||!deskInt(low,90071992547409)||
    !deskInt(high,90071992547409)||high<low||size.length>30||colour.length>64||q.length>100||
    (category&&!buyerDepartments.includes(category)))return reject();
  const filters=["price BETWEEN ? AND ?"],values=[buyerLaunch,low,high];
  if(category){filters.push("category=?");values.push(category);}
  if(colour){filters.push("instr(lower(colour),?)>0");values.push(colour.toLowerCase());}
  const words=q.split(/\s+/).filter(Boolean);
  if(words.length>12)return reject();
  for(const word of words){filters.push("instr(keywords,?)>0");values.push(word);}
  // A size only counts if its remaining quantity is positive. Unpaid reservations,
  // fulfilled orders and physical recounts all use the same ledger as checkout.
  const available=`WITH base AS (
    SELECT json_extract(value,'$.id') id,json_extract(value,'$.category') category,
      json_extract(value,'$.colour') colour,json_extract(value,'$.title') title,
      json_extract(value,'$.keywords') keywords,json_extract(value,'$.price') price,
      json_extract(value,'$.discount') discount,json_extract(value,'$.variants') variants FROM json_each(?)
    UNION ALL
    SELECT id,category,colour,title,keywords,price,discount,variants FROM royal_buyer_styles WHERE public=1 AND reviewed=1
  ), eligible AS (
    SELECT id,price,discount,title,variants FROM base WHERE ${filters.join(" AND ")}
     AND EXISTS(SELECT 1 FROM json_each(base.variants) v LEFT JOIN royal_allocated a
       ON a.sku=json_extract(v.value,'$.sku')
       WHERE json_extract(v.value,'$.units')>coalesce(a.units,0)
       ${size?" AND lower(json_extract(v.value,'$.size'))=lower(?)":""})
  )`;
  if(size)values.push(size);
  const result=await staffRows(db,available+` SELECT id,count(*) OVER() total FROM eligible
    ORDER BY ${orders[sort]} LIMIT ? OFFSET ?`,...values,buyerPageSize,(page-1)*buyerPageSize);
  const total=result[0]?.total??(page===1?0:(await one(db,available+" SELECT count(*) total FROM eligible",...values)).total);
  const ids=result.map(r=>r.id);
  const added=await lookupBuyerStyles(db,ids);
  const list=ids.map(id=>byId.get(id)||added.find(p=>p.id===id)).filter(approvedForSale);
  const skus=list.flatMap(inventoryFor);
  const held=skus.length?await staffRows(db,"SELECT sku,units FROM royal_allocated WHERE sku IN (SELECT value FROM json_each(?))",JSON.stringify(skus.map(v=>v.sku))):[];
  const allocated=new Map(held.map(r=>[r.sku,r.units]));
  const stock=Object.fromEntries(skus.map(v=>[v.sku,Math.max(0,v.units-(allocated.get(v.sku)||0))]));
  const visible=list.filter(p=>inventoryFor(p).some(v=>stock[v.sku]>0&&(!size||v.size.toLowerCase()===size.toLowerCase())));
  return json({total,page,limit:buyerPageSize,ids:visible.map(p=>p.id),stock,items:added.filter(p=>visible.includes(p))});
}
