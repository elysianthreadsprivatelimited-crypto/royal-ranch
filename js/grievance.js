// The private tracking code only leaves the page in a same-origin POST.
// Keep it out of analytics, URLs, local storage and the browser's history.
(() => {
  const find=id=>document.getElementById(id);
  const form=find("complaint-form"),track=find("care-tracker");
  const time=s=>new Date(s*1000).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"})+" IST";
  const support=document.body.dataset.page==="support";
  const receipt=find("email-receipt");
  if(receipt&&location.protocol==="https:"){
    fetch("/api/customer/orders",{cache:"no-store",credentials:"same-origin"}).then(r=>r.ok?r.json():null).then(a=>{
      if(!a?.receipts||!a.email)return;
      const match=()=>{
        receipt.hidden=form.elements.email.value.trim().toLowerCase()!==a.email.toLowerCase();
        if(receipt.hidden)form.elements.receipt.checked=false;
      };
      form.elements.email.addEventListener("input",match);match();
    }).catch(()=>{});
  }
  if(support){
    const query=new URLSearchParams(location.search);
    const topics=new Map([["payment","Payment help"],["product","Product enquiry"],["delivery","Shipping enquiry"]]);
    form.elements.category.value=topics.get(query.get("topic"))||"General enquiry";
    const id=query.get("item");
    if(id&&/^\d{1,9}$/.test(id)){
      const p=productById(Number(id));
      if(p)form.elements.description.value="RR-"+id+" · "+p.name+"\n";
    }
  }
  let key="";
  window.addEventListener("pagehide",()=>{
    track.reset();form.reset();key="";find("care-history").replaceChildren();
    find("receipt").hidden=true;form.hidden=false;
    find("care-ref").value=find("care-key").value="";find("save-receipt").onclick=null;
  });
  async function send(source,action,body,success){
    const status=source.querySelector("[role=status]"),button=source.querySelector("button");
    if(button.disabled)return;
    status.textContent="Please wait…";
    button.disabled=true;
    try{
      if(location.protocol!=="https:"&&!["localhost","127.0.0.1"].includes(location.hostname))throw Error("Use the secure Royal Ranch website or contact the Grievance Officer directly.");
      const response=await fetch("/api/grievance/"+action,{
        method:"POST",headers:{"X-Royal-Care":"1",...(action==="track"?{"Content-Type":"application/json"}:{})},
        body,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(30000)
      });
      const result=await response.json();
      if(!response.ok||!result.reference){status.textContent=result.error||"Unable to complete this request. Please retry.";return;}
      status.textContent="";
      success(result);
    }catch{
      status.textContent="We couldn’t confirm your request. Please retry here or contact the Grievance Officer.";
    }finally{button.disabled=false;}
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    const status=form.querySelector("[role=status]"),data=new FormData(form),file=data.get("evidence");
    if(file?.size>2097152||file?.size&&!["image/png","image/jpeg"].includes(file.type)){
      status.textContent="Choose one JPEG or PNG up to 2 MB.";return;
    }
    if(!file?.size)data.delete("evidence");
    if(!/^(91|0)?[6-9]\d{9}$/.test(data.get("mobile").replace(/[\s()+-]/g,""))){
      status.textContent="Enter a valid Indian mobile number.";return;
    }
    if(!key)key=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
    data.set("code",key);
    await send(form,"submit",data,result=>{
      const ref=result.reference;
      find("care-ref").value=track.elements.reference.value=ref;
      find("care-key").value=track.elements.code.value=key;
      const lines=[support?"Royal Ranch | Support ticket":"Royal Ranch | Complaint receipt","Received "+time(result.submitted),"Reference "+ref,
        "Private tracking code "+key,"Keep both codes safe.","https://royalranchluxury.shop/"+(support?"support":"grievance")+"#track-complaint",
        "Acknowledgement due by "+time(result.acknowledgement),"Redressal due within one month of receipt.",
        "Grievance Officer · Ayush Kumar Sharma · ayush769kumar@gmail.com · +91 9973010775",
        "", support?"Request as submitted":"Complaint as submitted","Category · "+String(data.get("category")).trim(),
        "Order · "+(String(data.get("order")||"").trim()||"No order supplied"),
        String(data.get("description")).trim()];
      if(support)lines.splice(5,2,"Check your ticket with both codes for updates.");
      find("save-receipt").onclick=()=>{
        const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/plain"}));
        a.download=ref+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000);
      };
      form.reset();form.hidden=true;find("receipt").hidden=false;find("receipt").focus();
    });
  };
  track.onsubmit=async event=>{
    event.preventDefault();
    const history=find("care-history");
    history.replaceChildren();
    const payload={reference:track.elements.reference.value.trim().toUpperCase(),code:track.elements.code.value.trim().toLowerCase()};
    await send(track,"track",JSON.stringify(payload),result=>{
      const write=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;history.append(n);};
      write("h3",result.state);
      write("p",result.reference+" · Received "+time(result.submitted));
      if(!result.history.length)write("p","Acknowledgement due by "+time(result.acknowledgement)+".");
      for(const entry of result.history){
        write("strong",entry.state+" · "+time(entry.changed));write("p",entry.response);
      }
    });
  };
})();
