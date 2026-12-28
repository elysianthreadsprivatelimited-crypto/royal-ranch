// Public reports contain only fixed categories and an existing catalogue ID.
// A browser report is advisory. It can never change payment, order or inventory data.
const issueTypes = {
  message:["Customer update needs review","Check the provider log before sending another copy."],
  checkout:["Checkout interrupted","Check the checkout service and the pending queue.",1],
  buy:["Buy Now unavailable","Check the selected variant and product page."],
  cart:["Bag update failed","Check stock and the saved bag."],
  stock:["Quantity unavailable","Review remaining units and reservations."],
  image:["Product image unavailable","Check the product gallery files."],
  product:["Product page error","Check the product page and stock response."],
  login:["Account request failed","Check sign-in and account service status."],
  pin:["PIN not recognised","Check postal coverage or offer manual help."],
  shipping:["Shipping check unavailable","Review delivery restrictions and courier connectivity."],
  quote:["Shipping rate missing","Check the authorised rate service."],
  gateway:["Payment service error","Check payment status before suggesting a retry.",1],
  invoice:["Invoice needs review","Check the order and tax profile before issuing.",1],
  server:["Store service error","Check worker logs and service health.",1],
  failed:["Payment failed","Reconcile with the payment provider before retrying.",1],
  pending:["Awaiting payment","Match the reference and amount with the provider."],
  complaint:["Customer complaint","Open the complaint inbox and acknowledge the request."],
  enquiry:["Customer enquiry","Reply privately through the customer care inbox."],
  partner:["Support case","Review the support inbox."],
  returns:["Return requested","Check eligibility and contact the buyer."],
  refund:["Refund review","Check the refund record against the provider."]
};
const browserIssues=["buy","cart","image","checkout","login","stock","product","shipping","pin","gateway"];
const issueAreas=["shop","product","cart","checkout","tracking","account","pay","compare","index","other"];
async function flagIssue(env,kind,area,reference="",product=0,source="store"){
  if(!env.DB||!Object.hasOwn(issueTypes,kind))return false;
  // Never accept a browser-supplied order or ticket reference.
  if(reference && !(referenceOK(reference)||grievanceRef(reference)||/^CASE-\d+$/.test(reference)))reference="";
  for(let n=0;n<2;n++){
    try{
      await writeDesk(env.DB,`INSERT INTO royal_incidents(kind,area,source,reference,product) VALUES (?,?,?,?,?)
        ON CONFLICT(kind,area,source,reference,product) WHERE resolved IS NULL
        DO UPDATE SET hits=hits+1,updated=unixepoch()`,kind,area,source,reference,product);
      return true;
    }catch{ /* Retry one failed write without interrupting checkout. */ }
  }
  await auditService(env.DB,"alerts.unavailable",503);
  return false;
}
async function reportIssue(request,env,url){
  if(request.method!=="POST"||request.headers.get("Origin")!==url.origin||
     request.headers.get("X-Store-Report")!=="1"||request.headers.get("Content-Type")!=="application/json")return reject(403);
  const length=Number(request.headers.get("content-length"));
  if(length>240||!request.body)return reject(413);
  const reader=request.body.getReader();let raw="";
  for(;;){
    const {value,done}=await reader.read();if(done)break;
    if(value.length+raw.length>240){await reader.cancel();return reject(413);}
    raw+=new TextDecoder().decode(value);
  }
  let o;try{o=JSON.parse(raw);}catch{return reject();}
  if(!o||!browserIssues.includes(o.kind)||!issueAreas.includes(o.area)||
    !Number.isInteger(o.product)||(o.product!==0&&!byId.has(o.product))||
    Object.keys(o).some(k=>!["area","kind","product"].includes(k)))return reject();
  return await flagIssue(env,o.kind,o.area,"",o.product,"browser")?json({received:true},202):reject(503);
}
async function issueSummary(env){
  const db=env.DB;
  const counts=await one(db,`SELECT count(*) AS total,
    count(CASE WHEN kind IN ('gateway','failed','checkout','invoice','server') THEN 1 END) AS critical,
    (SELECT count(*) FROM royal_grievances WHERE state!='Resolved') AS tickets,
    (SELECT count(*) FROM royal_tax_docs) AS invoices,
    (SELECT count(*) FROM royal_gateway_events WHERE kind='failed') AS failures
    FROM royal_incidents WHERE resolved IS NULL`);
  const items=await staffRows(db,`SELECT id,kind,area,source,reference,product,hits,opened,updated
    FROM royal_incidents WHERE resolved IS NULL
    ORDER BY (kind IN ('gateway','failed','checkout','invoice','server')) DESC,updated DESC,id DESC LIMIT 60`);
  const now=Date.now()/1000;
  return {...counts,items:items.map(r=>{
    const [description,next,urgent]=issueTypes[r.kind];
    const escalated=urgent&&now-r.opened>=900;
    return {...r,description,next,priority:escalated?"Escalated":urgent?"Critical":"Review",name:byId.get(r.product)?.name||""};
  })};
}
async function observeResponse(env,path,status){
  if(!env.DB||path==="/api/report")return;
  const route=path.split("/")[2];
  const area=["commerce","payments","customer","store","grievance","reviews"].includes(route)?route:"website";
  if(status>=500)await flagIssue(env,area==="payments"?"gateway":"server",area);
  else if(path==="/api/commerce/delivery"&&status===400)await flagIssue(env,"pin","commerce");
  else if(path==="/api/store/issue-invoice"&&status===409)await flagIssue(env,"invoice","store");
  else if(area==="payments"&&status===409)await flagIssue(env,"checkout","payments");
  else if(path==="/api/payments/verify"&&status>=400)await flagIssue(env,"gateway","payments");
  else if(status===404&&/^\/(products|sneakers)\//.test(path))await flagIssue(env,"product","product");
}
