// An offline preflight. This file has no network calls or catalogue write access.
const supplierIntake = (() => {
  const columns="code,sku,name,category,colour,size,units,mrp,discount,description,highlights,specifications,front,alternate,rights,checked".split(",");
  function inspect(rows,catalogue){
    const codes=new Map(), skus=new Set(), variants=new Set(), images=new Map(), issues=[];
    let problems=0, held=0, above=0;
    for(const item of catalogue){
      codes.set("RR-"+item.id,"existing");
      for(const v of inventoryFor(item))skus.add(v.sku);
    }
    const initial=codes.size;
    for(let i=0;i<rows.length;i++){
      const row=rows[i], {code,sku,category,units,mrp,discount,rights,checked,front,alternate}=row;
      function flag(message){if(++problems<=100)issues.push([i+2,message]);}
      if(columns.some(k=>String(row[k]??"").trim()==="")){flag("Missing required value");continue;}
      if(![code,sku].every(k=>/^[A-Z0-9][A-Z0-9_-]{1,55}$/.test(k)))flag("Check uppercase style or SKU");
      if(Object.values(row).some(v=>/^[=+@-]/.test(String(v).trim())))flag("Formula-like field");
      if(!["Women","Men","Kids","Footwear","Accessories"].includes(category))flag("Unknown department");
      if(!Number.isSafeInteger(mrp)||mrp<49999||mrp>90071992547409)flag("Check printed MRP in whole rupees");
      if(mrp>94499999)above++;
      if(!Number.isInteger(discount)||discount<5||discount>30)flag("Check discount (5–30)");
      if(!Number.isSafeInteger(units)||units<0)flag("Invalid quantity");
      if(!units)held++;
      const variant=JSON.stringify([code,row.colour.toLowerCase(),row.size.toLowerCase()]);
      if(skus.has(sku)||variants.has(variant))flag("Duplicate SKU or size and colour");
      const signature=JSON.stringify(columns.filter(k=>!["units","sku","size"].includes(k)).map(k=>row[k]));
      if(codes.has(code)&&codes.get(code)!==signature)flag("Existing code or conflicting style details. Use a new code for each colour.");
      codes.set(code,signature);skus.add(sku);variants.add(variant);
      if(!["own","supplier","brand"].includes(rights)||checked!=="yes")flag("Review photo rights, colour, stock and printed MRP");
      if(front===alternate)flag("Two different views required");
      for(const path of [front,alternate]){
        if(!/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\.(?:webp|png|jpe?g)$/i.test(path))flag("Use a relative photo filename");
        if(images.has(path)&&images.get(path)!==code)flag("Photo reused across designs");
        images.set(path,code);
      }
    }
    return {styles:codes.size-initial,rows:rows.length,problems,issues,held,above};
  }
  return {columns,inspect};
})();
