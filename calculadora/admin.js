const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat("es-CL",{style:"currency",currency:"CLP",maximumFractionDigits:0}).format(n);
const date=x=>new Date(x).toLocaleString("es-CL",{timeZone:"America/Santiago"});
let data=null;
function status(message="",error=false){$("status").hidden=!message;$("status").textContent=message;$("status").classList.toggle("error",error);}
async function api(action,body){const r=await fetch("/api/vircoon?action="+action,body===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Object.assign(new Error(d.error||"Error de conexión"),{status:r.status});return d;}
function login(){if($("quoteDetail").open)$("quoteDetail").close();data=null;$("dashboard").hidden=true;$("logout").hidden=true;$("login").hidden=false;$("ratesBody").replaceChildren();$("leadsBody").replaceChildren();$("quotesBody").replaceChildren();}
function row(tbody,values){const tr=document.createElement("tr");for(const v of values){const td=document.createElement("td");if(v instanceof Node)td.append(v);else td.textContent=v??"";tr.append(td);}tbody.append(tr);}
function empty(tbody,count,message){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=count;td.className="empty";td.textContent=message;tr.append(td);tbody.append(tr);}
function render(){
  $("login").hidden=true;$("dashboard").hidden=false;$("logout").hidden=false;
  $("leadCount").textContent=data.leads.length;$("quoteCount").textContent=data.quotes.length;$("quoteSum").textContent=money(data.quotes.reduce((s,q)=>s+Number(q.total),0));$("rateVersion").textContent="Versión "+data.config.version;
  const rb=$("ratesBody");rb.replaceChildren();
  for(const [key,res] of Object.entries(data.resources)){const field=document.createElement("input");field.type="number";field.min="0";field.step="1";field.max="1000000000";field.value=data.config.rates[key];field.dataset.rate=key;field.setAttribute("aria-label",res.name);field.disabled=key==="none";row(rb,[res.name,res.unit,res.active?"En uso":"Solo catálogo Excel",field]);}
  const lb=$("leadsBody");lb.replaceChildren();for(const l of data.leads)row(lb,[date(l.created_at),l.first_name+" "+l.last_name,l.company,l.email,l.role,l.phone,l.marketing?"Sí":"No"]);if(!data.leads.length)empty(lb,7,"Aún no hay prospectos.");
  const map=new Map(data.leads.map(l=>[l.id,l])),qb=$("quotesBody");qb.replaceChildren();for(const q of data.quotes){const l=map.get(q.lead_id);row(qb,[q.id.slice(0,8).toUpperCase(),date(q.created_at),l?l.first_name+" "+l.last_name:"—",l?.company||"—",money(q.net),money(q.iva),money(q.total),"v"+q.rate_version,detailButton(q,l)]);}if(!data.quotes.length)empty(qb,9,"Aún no hay cotizaciones guardadas.");
}
async function reload(){try{data=await api("admin-data");render();status();}catch(e){if(e.status===401)login();status(e.message,true);}}
$("loginForm").onsubmit=async e=>{e.preventDefault();$("loginButton").disabled=true;try{await api("admin-login",{email:$("email").value,password:$("password").value});$("password").value="";await reload();}catch(err){status(err.message,true);}finally{$("loginButton").disabled=false;}};
$("logout").onclick=async()=>{try{await api("admin-logout",{});login();status();}catch(e){status(e.message,true);}};
$("reload").onclick=reload;
for(const btn of document.querySelectorAll("[data-tab]"))btn.onclick=()=>{for(const other of document.querySelectorAll("[data-tab]")){other.classList.toggle("active",other===btn);$(other.dataset.tab).hidden=other!==btn;}};
$("saveRates").onclick=async()=>{const rates={};for(const field of document.querySelectorAll("[data-rate]")){if(!field.checkValidity()||field.value===""){status("Revisa los valores de las tarifas.",true);return;}rates[field.dataset.rate]=Number(field.value);}if(!confirm("¿Guardar una nueva versión de precios? Las cotizaciones anteriores no cambiarán."))return;try{$("saveRates").disabled=true;const r=await api("admin-rates",{rates,version:data.config.version});data.config=r.config;render();status("Tarifas actualizadas correctamente.");}catch(e){status(e.message,true);}finally{$("saveRates").disabled=false;}};
function csv(name,rows){const cell=v=>{let text=String(v??"");if(/^[=+\-@\t\r]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};const content="\ufeff"+rows.map(r=>r.map(cell).join(";")).join("\r\n");const url=URL.createObjectURL(new Blob([content],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$("exportLeads").onclick=()=>csv("prospectos-vircoon.csv",[["Fecha","Nombre","Apellido","Empresa","Correo","Cargo","Teléfono","Marketing","Versión privacidad"],...data.leads.map(l=>[date(l.created_at),l.first_name,l.last_name,l.company,l.email,l.role,l.phone,l.marketing?"Sí":"No",l.privacy_version])]);
$("exportQuotes").onclick=()=>csv("cotizaciones-vircoon.csv",[["Referencia","Fecha","ID prospecto","Neto","IVA","Total","Versión tarifas"],...data.quotes.map(q=>[q.id,date(q.created_at),q.lead_id,q.net,q.iva,q.total,q.rate_version])]);

const formats={slides:"Slides",pages:"Páginas",tasks:"Tareas"};
const num=n=>new Intl.NumberFormat("es-CL",{maximumFractionDigits:6}).format(n);
const originalLines=q=>Array.isArray(q.lines)?q.lines:[];
const unitPrice=line=>line.qty!=null&&Number(line.qty)>0?Number(line.amount)/Number(line.qty):null;
function resourceLabel(q,key){return originalLines(q).find(line=>line.key===key)?.label||data.resources[key]?.name||key||"Sin información";}
function quoteMetrics(q){
  const i=q.inputs||{},legacyPages=i.quantity==null?null:i.quantity/(i.format==="slides"?4:1);
  // Los registros históricos sin métricas guardadas usaban 0,4 páginas/minuto para todos los formatos.
  return {pages:i.estimated_pages??legacyPages,minutes:i.estimated_minutes??(legacyPages==null?null:legacyPages/0.4),version:i.calculation_version??1};
}
function quoteInputs(q){const i=q.inputs||{},m=quoteMetrics(q);return [
  ["Formato",formats[i.format]||i.format||"Sin información"],["Cantidad original",i.quantity==null?"—":num(i.quantity)],
  ["Tipo de desarrollo",resourceLabel(q,i.development)],["Guion",resourceLabel(q,i.script)],["Locución",resourceLabel(q,i.voice)],
  ["Módulos",i.modules==null?"—":num(i.modules)],[i.format==="tasks"?"Páginas de guion estimadas":"Páginas equivalentes",m.pages==null?"—":num(m.pages)],
  ["Minutos estimados",m.minutes==null?"—":num(m.minutes)],
  ...["diagnostic","finalExam","glossary","summary","infographic"].map(k=>[resourceLabel(q,k),i[k]==null?"—":num(i[k])]),
  ["Honorarios de experto",i.expert==null?"—":money(i.expert)],["Otros costos",i.other==null?"—":money(i.other)]
];}
function detailFields(container,fields){container.replaceChildren();for(const [label,value] of fields){const box=document.createElement("div"),caption=document.createElement("span"),text=document.createElement("strong");caption.textContent=label;text.textContent=String(value??"—")||"—";box.append(caption,text);container.append(box);}}
function detailButton(q,l){const button=document.createElement("button");button.type="button";button.className="secondary quote-detail-action";button.textContent="Ver detalle";button.onclick=()=>openDetail(q,l);return button;}
function openDetail(q,l){
  $("detailRef").textContent=q.id.toUpperCase()+" · "+date(q.created_at)+" · Versión de precios "+q.rate_version;
  detailFields($("detailContact"),[["Cliente",l?l.first_name+" "+l.last_name:"No disponible"],["Empresa",l?.company],["Correo",l?.email],["Cargo",l?.role],["Teléfono",l?.phone]]);
  detailFields($("detailInputs"),quoteInputs(q));
  const tbody=$("detailLines");tbody.replaceChildren();
  for(const line of originalLines(q)){const price=unitPrice(line);row(tbody,[line.label||line.key,line.qty==null?"—":num(line.qty)+" "+(line.unit||""),price==null?"—":money(price),money(line.amount)]);}
  if(!tbody.children.length)empty(tbody,4,"No hay ítems con monto registrado en esta cotización.");
  $("detailNet").textContent=money(q.net);$("detailIva").textContent=money(q.iva);$("detailTotal").textContent=money(q.total);
  $("quoteDetail").showModal();
}
$("closeDetail").onclick=()=>$("quoteDetail").close();
$("printDetail").onclick=()=>{document.body.classList.add("print-quote-detail");try{window.print();}finally{document.body.classList.remove("print-quote-detail");}};
$("exportDetails").onclick=()=>{
  const map=new Map(data.leads.map(l=>[l.id,l]));
  csv("cotizaciones-detalle-vircoon.csv",[["Referencia","Fecha","Versión precios","Cliente","Empresa","Correo","Formato","Cantidad original","Páginas equivalentes o de guion","Minutos estimados","Versión cálculo","Tipo desarrollo","Guion","Locución","Módulos","Recurso","Cantidad ítem","Unidad","Precio unitario neto","Subtotal neto","Neto cotización","IVA cotización","Total cotización"],...data.quotes.flatMap(q=>{
    const l=map.get(q.lead_id),i=q.inputs||{},m=quoteMetrics(q),lines=originalLines(q);return (lines.length?lines:[{}]).map(line=>[q.id,date(q.created_at),q.rate_version,l?l.first_name+" "+l.last_name:"",l?.company,l?.email,formats[i.format]||i.format,i.quantity,m.pages,m.minutes,m.version,resourceLabel(q,i.development),resourceLabel(q,i.script),resourceLabel(q,i.voice),i.modules,line.label||line.key,line.qty,line.unit,unitPrice(line),line.amount,q.net,q.iva,q.total]);
  })]);
};

try{const s=await api("admin-session");s.authenticated?await reload():login();}catch(e){login();status("El servidor no está disponible.",true);}
