const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat("es-CL",{style:"currency",currency:"CLP",maximumFractionDigits:0}).format(n);
const dec=n=>new Intl.NumberFormat("es-CL",{maximumFractionDigits:3}).format(n);
const colors=["#087f77","#24e6d3","#06283a","#50cce8","#0c5465","#69c6c0","#b9dddd"];
let estimateController;
function cancelEstimate(){estimateController?.abort();estimateController=null;}
let timer,sequence=0,ready=false,client=null,saving=false;
function status(message="",error=false){$("status").textContent=message;$("status").hidden=!message;$("status").classList.toggle("error",error);}
async function api(action,data,signal){
  const r=await fetch("/api/vircoon?action="+action,data===undefined?{signal}:{signal,method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
  const d=await r.json();if(!r.ok)throw Object.assign(new Error(d.error||"No se pudo conectar."),{status:r.status});return d;
}
function clearDraft(){cancelEstimate();clearTimeout(timer);sequence++;$("configuration").reset();$("quantity").value=0;syncDevelopment();$("quoteRef").textContent="";$("quoteRef").hidden=true;$("print").disabled=true;$("costList").replaceChildren();$("breakdown").replaceChildren();$("moduleCounts").replaceChildren();$("moduleCounts").hidden=true;for(const id of ["total","subtotal","iva","grandTotal"])$(id).textContent=money(0);for(const id of ["pages","minutes"])$(id).textContent="0";$("printInfo").textContent="";}
function showGate(){ready=false;client=null;clearDraft();for(const id of ["clientName","clientEmail","clientInitials"])$(id).textContent="";$("leadForm").reset();$("calculator").hidden=true;$("gate").hidden=false;}
function showCalculator(info){if(!info?.id)throw new Error("No se pudo identificar la sesión. Actualiza la página.");client=info;clearDraft();$("clientName").textContent="Hola, "+info.first_name+" "+info.last_name;$("clientEmail").textContent=info.email;$("clientInitials").textContent=(Array.from(info.first_name||"")[0]||"")+(Array.from(info.last_name||"")[0]||"");ready=true;$("gate").hidden=true;$("calculator").hidden=false;syncDevelopment();refresh();}
function sessionError(e){if(e.status===401||e.status===409)showGate();status(e.message,true);}
const developmentDescriptions={
  htmlImage:{title:"HTML - Imagen",description:"Diseño con una interfaz moderna, colores y tipografía de la marca del cliente, imágenes y audio para reforzar el aprendizaje."},
  htmlVideo:{title:"HTML - Video e imagen",description:"Diseño con una interfaz moderna, colores y tipografía de la marca del cliente, videos, imágenes y audio para reforzar el aprendizaje."},
  office:{title:"Ofimática - Otros",description:"Creación de un curso como simulador real de herramientas como Excel, PowerPoint, Teams, Power BI, entre otras."}
};
function syncDevelopment(){
  const tasks=$("format").value==="tasks",select=$("development");
  for(const opt of select.options){const allowed=tasks?opt.value==="office":opt.value!=="office";opt.disabled=!allowed;opt.hidden=!allowed;}
  if(tasks)select.value="office";
  else if(!["htmlImage","htmlVideo"].includes(select.value))select.value="htmlImage";
  select.disabled=tasks;
  $("developmentHint").textContent=tasks?"Las tareas corresponden a Ofimática - Otros.":"Selecciona una de las dos modalidades HTML.";
  const detail=developmentDescriptions[select.value];
  $("developmentDescriptionTitle").textContent=detail.title;$("developmentDescription").textContent=detail.description;
  $("pagesLabel").textContent=tasks?"Páginas de guion estimadas":"Páginas equivalentes";
  $("durationReference").textContent=tasks?"Referencia: 60 tareas de ofimática (por ejemplo, Excel básico) equivalen a unos 100 minutos de curso.":"Referencia: una hora de contenido HTML (60 minutos) equivale aproximadamente a 24 páginas o 96 slides.";
}
function inputs(){return {...Object.fromEntries([...$("configuration").querySelectorAll("input,select")].map(el=>[el.id,el.value])),clientId:client?.id};}
function render(d){
  $("pages").textContent=dec(d.pages);$("minutes").textContent=dec(d.minutes);$("total").textContent=money(d.total);$("subtotal").textContent=money(d.net);$("iva").textContent=money(d.iva);$("grandTotal").textContent=money(d.total);
  $("costList").replaceChildren();$("breakdown").replaceChildren();
  if(!d.lines.length){const p=document.createElement("p");p.className="empty-msg";p.textContent="Agrega contenido o recursos para generar una estimación."; $("costList").append(p);}
  for(const [i,line] of d.lines.entries()){
    const row=document.createElement("div"),label=document.createElement("span"),amount=document.createElement("strong");row.className="cost-row";label.textContent=line.label;
    if(line.qty!==null){const detail=document.createElement("span");detail.className="detail";detail.textContent=dec(line.qty)+" "+line.unit;label.append(detail);}
    amount.textContent=money(line.amount);row.append(label,amount);$("costList").append(row);
    if(d.net){const seg=document.createElement("span");seg.style.width=(line.amount/d.net*100)+"%";seg.style.backgroundColor=colors[i%colors.length];$("breakdown").append(seg);}
  }
  const counts=$("moduleCounts");counts.replaceChildren();counts.hidden=!d.modules;
  if(d.modules)for(const x of [d.modules+" SCORM",d.modules*2+" actividades",d.modules+" evaluaciones",d.modules+" resúmenes"]){const chip=document.createElement("span");chip.className="chip";chip.textContent=x;counts.append(chip);}
  $("printInfo").textContent="Fecha: "+new Date().toLocaleDateString("es-CL")+" · "+dec(d.inputs.quantity)+" "+$("format").selectedOptions[0].textContent+" · "+dec(d.pages)+(d.inputs.format==="tasks"?" páginas de guion · ":" páginas · ")+dec(d.minutes)+" minutos · "+d.modules+" módulos SENCE";
  $("print").disabled=!d.net;
}
async function refresh(){
  if(!ready||saving)return;
  cancelEstimate();const controller=new AbortController();estimateController=controller;
  const ticket=++sequence;$("print").disabled=true;$("quoteRef").hidden=true;
  try{const d=await api("calculate",inputs(),controller.signal);if(ticket!==sequence)return;render(d);status();}
  catch(e){if(e.name==="AbortError"||ticket!==sequence)return;sessionError(e);}
  finally{if(estimateController===controller)estimateController=null;}
}
function schedule(){if(!ready||saving)return;syncDevelopment();cancelEstimate();clearTimeout(timer);sequence++;$("print").disabled=true;$("quoteRef").hidden=true;timer=setTimeout(refresh,180);}
$("leadForm").addEventListener("submit",async e=>{
  e.preventDefault();const form=e.currentTarget,btn=$("accessButton");btn.disabled=true;btn.textContent="Registrando…";
  const f=new FormData(form),d=Object.fromEntries(f);d.privacy=f.has("privacy");d.marketing=f.has("marketing");
  try{const session=await api("lead",d);form.reset();showCalculator(session.client);status();}
  catch(err){status(err.message,true);}
  finally{btn.disabled=false;btn.textContent="Acceder a la calculadora";}
});
$("privacyOpen").onclick=()=>$("privacyDialog").showModal();$("privacyClose").onclick=()=>$("privacyDialog").close();
$("configuration").addEventListener("submit",e=>e.preventDefault());$("configuration").addEventListener("input",schedule);
$("configuration").addEventListener("change",e=>{if(e.target.type==="number"){const n=Number(e.target.value);e.target.value=Number.isFinite(n)?Math.max(0,Math.floor(n)):0;}schedule();});
$("reset").onclick=()=>{if(!ready||saving)return;clearDraft();refresh();$("quantity").focus();};
$("changeUser").onclick=async()=>{if(!ready||saving||!confirm("¿Cambiar usuario? Se limpiará esta estimación. Las cotizaciones guardadas no se eliminarán."))return;
  saving=true;cancelEstimate();clearTimeout(timer);sequence++;$("reset").disabled=true;$("changeUser").disabled=true;$("print").disabled=true;
  try{await api("lead-logout",{});showGate();status();$("gate").querySelector("input")?.focus();}
  catch(e){status(e.message,true);}
  finally{saving=false;$("reset").disabled=false;$("changeUser").disabled=false;if(ready)refresh();}
};
$("print").onclick=async()=>{
  if(!ready||saving)return;
  cancelEstimate();clearTimeout(timer);const ticket=++sequence;const btn=$("print"),draft=inputs();saving=true;btn.disabled=true;btn.textContent="Guardando.";$("reset").disabled=true;$("changeUser").disabled=true;
  const fields=[...$("configuration").querySelectorAll("input,select")],previous=fields.map(el=>el.disabled);fields.forEach(el=>el.disabled=true);
  try{const d=await api("save-quote",draft);if(ticket!==sequence)return;render(d);$("quoteRef").textContent="Cotización guardada · "+d.id.slice(0,8).toUpperCase();$("quoteRef").hidden=false;status();window.print();}
  catch(e){sessionError(e);}
  finally{saving=false;fields.forEach((el,i)=>el.disabled=previous[i]);if(ready)syncDevelopment();$("reset").disabled=false;$("changeUser").disabled=false;btn.textContent="Guardar cotización / PDF";if(ready&&ticket===sequence)btn.disabled=false;}
};
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});
try{const s=await api("session");s.access?showCalculator(s.client):showGate();}
catch(e){showGate();const local=["localhost","127.0.0.1",""].includes(location.hostname);status(local?"La aplicación no está conectada al servidor local. Abre la dirección indicada al iniciarlo.":"La calculadora está temporalmente en mantenimiento. Intenta más tarde o contacta a Vircoon.",true);$("accessButton").disabled=true;}
