const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat("es-CL",{style:"currency",currency:"CLP",maximumFractionDigits:0}).format(n);
const dec=n=>new Intl.NumberFormat("es-CL",{maximumFractionDigits:3}).format(n);
const colors=["#087f77","#24e6d3","#06283a","#50cce8","#0c5465","#69c6c0","#b9dddd"];
let timer,sequence=0,ready=false;
function status(message="",error=false){$("status").textContent=message;$("status").hidden=!message;$("status").classList.toggle("error",error);}
async function api(action,data){
  const r=await fetch("/api/vircoon?action="+action,data===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
  const d=await r.json();if(!r.ok)throw Object.assign(new Error(d.error||"No se pudo conectar."),{status:r.status});return d;
}
function showGate(){ready=false;$("calculator").hidden=true;$("gate").hidden=false;}
function showCalculator(){ready=true;$("gate").hidden=true;$("calculator").hidden=false;syncDevelopment();refresh();}
function syncDevelopment(){
  const tasks=$("format").value==="tasks",select=$("development");
  for(const opt of select.options){const allowed=tasks?opt.value==="office":opt.value!=="office";opt.disabled=!allowed;opt.hidden=!allowed;}
  if(tasks)select.value="office";
  else if(!["htmlImage","htmlVideo"].includes(select.value))select.value="htmlImage";
  select.disabled=tasks;
  $("developmentHint").textContent=tasks?"Las tareas corresponden a Ofimática - Otros.":"Selecciona una de las dos modalidades HTML.";
}
function inputs(){return Object.fromEntries([...$("configuration").querySelectorAll("input,select")].map(el=>[el.id,el.value]));}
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
  $("printInfo").textContent="Fecha: "+new Date().toLocaleDateString("es-CL")+" · "+dec(d.inputs.quantity)+" "+$("format").selectedOptions[0].textContent+" · "+dec(d.pages)+" páginas · "+dec(d.minutes)+" minutos · "+d.modules+" módulos SENCE";
  $("print").disabled=!d.net;
}
async function refresh(){
  if(!ready)return;
  const ticket=++sequence;$("print").disabled=true;$("quoteRef").hidden=true;
  try{const d=await api("calculate",inputs());if(ticket!==sequence)return;render(d);status();}
  catch(e){if(ticket!==sequence)return;if(e.status===401)showGate();status(e.message,true);}
}
function schedule(){syncDevelopment();clearTimeout(timer);sequence++;$("print").disabled=true;$("quoteRef").hidden=true;timer=setTimeout(refresh,180);}
$("leadForm").addEventListener("submit",async e=>{
  e.preventDefault();const form=e.currentTarget,btn=$("accessButton");btn.disabled=true;btn.textContent="Registrando…";
  const f=new FormData(form),d=Object.fromEntries(f);d.privacy=f.has("privacy");d.marketing=f.has("marketing");
  try{await api("lead",d);form.reset();showCalculator();status();}
  catch(err){status(err.message,true);}
  finally{btn.disabled=false;btn.textContent="Acceder a la calculadora";}
});
$("privacyOpen").onclick=()=>$("privacyDialog").showModal();$("privacyClose").onclick=()=>$("privacyDialog").close();
$("configuration").addEventListener("submit",e=>e.preventDefault());$("configuration").addEventListener("input",schedule);
$("configuration").addEventListener("change",e=>{if(e.target.type==="number"){const n=Number(e.target.value);e.target.value=Number.isFinite(n)?Math.max(0,Math.floor(n)):0;}schedule();});
$("reset").onclick=()=>{clearTimeout(timer);$("configuration").reset();syncDevelopment();$("quantity").value=0;refresh();$("quantity").focus();};
$("print").onclick=async()=>{
  clearTimeout(timer);const ticket=++sequence;const btn=$("print");btn.disabled=true;btn.textContent="Guardando…";
  try{const d=await api("save-quote",inputs());if(ticket!==sequence)return;render(d);$("quoteRef").textContent="Cotización guardada · "+d.id.slice(0,8).toUpperCase();$("quoteRef").hidden=false;status();window.print();}
  catch(e){if(e.status===401)showGate();status(e.message,true);}
  finally{btn.textContent="Guardar cotización / PDF";if(ticket===sequence)btn.disabled=false;}
};
try{const s=await api("session");s.access?showCalculator():showGate();}
catch(e){showGate();const local=["localhost","127.0.0.1",""].includes(location.hostname);status(local?"La aplicación no está conectada al servidor local. Abre la dirección indicada al iniciarlo.":"La calculadora está temporalmente en mantenimiento. Intenta más tarde o contacta a Vircoon.",true);$("accessButton").disabled=true;}
