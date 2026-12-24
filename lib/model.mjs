export const RESOURCES={diagnostic:["Evaluación diagnóstica","Unidad",10000],finalExam:["Evaluación final","Unidad",10000],glossary:["Glosario","Unidad",10000],summary:["Resumen","Unidad",1000],infographic:["Infografías","Unidad",62500],matrix:["Guion matriz y guion de locución","Página",5000],style:["Corrección de estilo y guion de locución","Página",5000],professional:["Locución profesional","Minuto",6000],neural:["Locución neuronal","Minuto",800],none:["Sin locución","Minuto",0],htmlImage:["HTML - Imagen","Minuto",8000],htmlVideo:["HTML - Video e imagen","Minuto",10000],office:["Ofimática - Otros","Minuto",5000],scorm:["SCORM","Unidad",5000],activity:["Actividades","Unidad",15000],evaluation:["Evaluaciones","Unidad",10000],moduleSummary:["Resumen modular","Unidad",3000],captures:["Capturas","Unidad",16000],actor:["Video actor","Unidad",60000],actorGraphics:["Video actor y gráficas","Unidad",65000]};
export const DEFAULT_RATES=Object.fromEntries(Object.entries(RESOURCES).map(([key,value])=>[key,value[2]]));
export const OPTIONAL=["diagnostic","finalExam","glossary","summary","infographic"];
export const MODULES=[0,2,3,4,5,6,7,8,9,10];
export const LABELS={slides:"Slides",pages:"Páginas",tasks:"Tareas"};
export function fail(message,status=400){throw Object.assign(new Error(message),{status});}
export function integer(value,maximum=1000000){const n=Number(value??0);if(!Number.isSafeInteger(n)||n<0||n>maximum)fail("Cantidad o valor fuera del rango permitido.");return n;}
export function calculate(raw,rates){
  const format=raw.format,script=raw.script,voice=raw.voice,development=raw.development;
  if(!Object.hasOwn(LABELS,format)||!["matrix","style"].includes(script)||!["professional","neural","none"].includes(voice)||!["htmlImage","htmlVideo","office"].includes(development))fail("Selecciona opciones de desarrollo válidas.");
  if(format==="tasks"&&development!=="office")fail("Las tareas requieren Ofimática - Otros.");
  if(format!=="tasks"&&development==="office")fail("Slides y páginas requieren HTML - Imagen o HTML - Video e imagen.");
  const quantity=integer(raw.quantity),modules=integer(raw.modules,10);
  if(!MODULES.includes(modules))fail("Número de módulos no válido.");
  const inputs={format,script,voice,development,quantity,modules};
  for(const k of OPTIONAL)inputs[k]=integer(raw[k]);
  for(const k of ["expert","other"])inputs[k]=integer(raw[k],1000000000);
  // HTML: 24 páginas por hora; ofimática: 60 tareas por 100 minutos.
  // Conserva la base de guion por tarea; la nueva equivalencia solo cambia la duración.
  const pages=quantity/(format==="slides"?4:1),minutes=format==="tasks"?quantity*100/60:pages/0.4,lines=[];
  Object.assign(inputs,{calculation_version:2,estimated_pages:pages,estimated_minutes:minutes});
  const add=(key,qty,unit)=>{if(qty&&rates[key])lines.push({key,label:RESOURCES[key][0],qty,unit,amount:qty*rates[key]});};
  add(script,pages,"pág.");add(voice,minutes,"min");add(development,minutes,"min");
  for(const k of OPTIONAL)add(k,inputs[k],"un.");
  add("scorm",modules,"un.");add("activity",modules*2,"un.");add("evaluation",modules,"un.");add("moduleSummary",modules,"un.");
  for(const k of ["expert","other"])if(inputs[k])lines.push({key:k,label:k==="expert"?"Honorarios de experto":"Otros costos",qty:null,unit:null,amount:inputs[k]});
  const net=Math.round(lines.reduce((s,l)=>s+l.amount,0)),iva=Math.round(net*0.19);
  return {inputs,pages,minutes,modules,lines,net,iva,total:net+iva};
}
export function validateRates(raw){
  const rates={};
  for(const k of Object.keys(RESOURCES)){if(!Object.hasOwn(raw,k))fail("Faltan tarifas.");rates[k]=integer(raw[k],1000000000);}
  if(rates.none!==0)fail("La opción sin locución debe tener valor cero.");
  return rates;
}
export function validateLead(raw){
  const field=(key,max,required=false)=>{const v=String(raw[key]??"").trim();if(v.length>max||required&&!v)fail("Revisa los campos obligatorios.");return v;};
  const data={first_name:field("first_name",80,true),last_name:field("last_name",80,true),email:field("email",254,true).toLowerCase(),company:field("company",120,true),role:field("role",100),phone:field("phone",40),marketing:raw.marketing===true,privacy_version:"2026-12-v1"};
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))fail("Ingresa un correo válido.");
  if(raw.privacy!==true)fail("Debes aceptar el tratamiento para gestionar la cotización.");
  if(raw.website)fail("No se pudo completar el registro.");
  return data;
}
