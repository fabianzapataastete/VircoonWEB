const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat("es-CL",{style:"currency",currency:"CLP",maximumFractionDigits:0}).format(n);
const date=x=>new Date(x).toLocaleString("es-CL",{timeZone:"America/Santiago"});
let data=null;
function status(message="",error=false){$("status").hidden=!message;$("status").textContent=message;$("status").classList.toggle("error",error);}
async function api(action,body){const r=await fetch("/api/vircoon?action="+action,body===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Object.assign(new Error(d.error||"Error de conexión"),{status:r.status});return d;}
function login(){data=null;$("dashboard").hidden=true;$("logout").hidden=true;$("login").hidden=false;$("ratesBody").replaceChildren();$("leadsBody").replaceChildren();$("quotesBody").replaceChildren();}
function row(tbody,values){const tr=document.createElement("tr");for(const v of values){const td=document.createElement("td");if(v instanceof Node)td.append(v);else td.textContent=v??"";tr.append(td);}tbody.append(tr);}
function empty(tbody,count,message){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=count;td.className="empty";td.textContent=message;tr.append(td);tbody.append(tr);}
function render(){
  $("login").hidden=true;$("dashboard").hidden=false;$("logout").hidden=false;
  $("leadCount").textContent=data.leads.length;$("quoteCount").textContent=data.quotes.length;$("quoteSum").textContent=money(data.quotes.reduce((s,q)=>s+Number(q.total),0));$("rateVersion").textContent="Versión "+data.config.version;
  const rb=$("ratesBody");rb.replaceChildren();
  for(const [key,res] of Object.entries(data.resources)){const field=document.createElement("input");field.type="number";field.min="0";field.step="1";field.max="1000000000";field.value=data.config.rates[key];field.dataset.rate=key;field.setAttribute("aria-label",res.name);field.disabled=key==="none";row(rb,[res.name,res.unit,res.active?"En uso":"Solo catálogo Excel",field]);}
  const lb=$("leadsBody");lb.replaceChildren();for(const l of data.leads)row(lb,[date(l.created_at),l.first_name+" "+l.last_name,l.company,l.email,l.role,l.phone,l.marketing?"Sí":"No"]);if(!data.leads.length)empty(lb,7,"Aún no hay prospectos.");
  const map=new Map(data.leads.map(l=>[l.id,l])),qb=$("quotesBody");qb.replaceChildren();for(const q of data.quotes){const l=map.get(q.lead_id);row(qb,[q.id.slice(0,8).toUpperCase(),date(q.created_at),l?l.first_name+" "+l.last_name:"—",l?.company||"—",money(q.net),money(q.iva),money(q.total),"v"+q.rate_version]);}if(!data.quotes.length)empty(qb,8,"Aún no hay cotizaciones guardadas.");
}
async function reload(){try{data=await api("admin-data");render();status();}catch(e){if(e.status===401)login();status(e.message,true);}}
$("loginForm").onsubmit=async e=>{e.preventDefault();$("loginButton").disabled=true;try{await api("admin-login",{email:$("email").value,password:$("password").value});$("password").value="";await reload();}catch(err){status(err.message,true);}finally{$("loginButton").disabled=false;}};
$("logout").onclick=async()=>{try{await api("admin-logout",{});login();status();}catch(e){status(e.message,true);}};
$("reload").onclick=reload;
for(const btn of document.querySelectorAll("[data-tab]"))btn.onclick=()=>{for(const other of document.querySelectorAll("[data-tab]")){other.classList.toggle("active",other===btn);$(other.dataset.tab).hidden=other!==btn;}};
$("saveRates").onclick=async()=>{const rates={};for(const field of document.querySelectorAll("[data-rate]")){if(!field.checkValidity()||field.value===""){status("Revisa los valores de las tarifas.",true);return;}rates[field.dataset.rate]=Number(field.value);}try{$("saveRates").disabled=true;const r=await api("admin-rates",{rates,version:data.config.version});data.config=r.config;render();status("Tarifas actualizadas correctamente.");}catch(e){status(e.message,true);}finally{$("saveRates").disabled=false;}};
function csv(name,rows){const cell=v=>{let text=String(v??"");if(/^[=+\-@\t\r]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};const content="\ufeff"+rows.map(r=>r.map(cell).join(";")).join("\r\n");const url=URL.createObjectURL(new Blob([content],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$("exportLeads").onclick=()=>csv("prospectos-vircoon.csv",[["Fecha","Nombre","Apellido","Empresa","Correo","Cargo","Teléfono","Marketing","Versión privacidad"],...data.leads.map(l=>[date(l.created_at),l.first_name,l.last_name,l.company,l.email,l.role,l.phone,l.marketing?"Sí":"No",l.privacy_version])]);
$("exportQuotes").onclick=()=>csv("cotizaciones-vircoon.csv",[["Referencia","Fecha","ID prospecto","Neto","IVA","Total","Versión tarifas"],...data.quotes.map(q=>[q.id,date(q.created_at),q.lead_id,q.net,q.iva,q.total,q.rate_version])]);
try{const s=await api("admin-session");s.authenticated?await reload():login();}catch(e){login();status("El servidor no está disponible.",true);}
