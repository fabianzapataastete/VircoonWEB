import {createHmac,timingSafeEqual,randomUUID} from "node:crypto";
import {RESOURCES,DEFAULT_RATES,calculate,validateRates,validateLead,fail} from "./model.mjs";
const cookie=(name,value,seconds,secure)=>`${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure?"; Secure":""}`;
function safeEqual(a,b){const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&timingSafeEqual(x,y);}
export function createApp({db,secret,authenticate,secure=true,allowedOrigin}){
  if(!secret||secret.length<32)throw new Error("SESSION_SECRET debe tener al menos 32 caracteres.");
  function sign(payload){const body=Buffer.from(JSON.stringify(payload)).toString("base64url");return body+"."+createHmac("sha256",secret).update(body).digest("base64url");}
  function read(request,name,kind){
    const value=(request.headers.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="))?.slice(name.length+1);
    if(!value)return null;
    try{const [body,sig,...rest]=value.split(".");if(rest.length||!safeEqual(sig,createHmac("sha256",secret).update(body).digest("base64url")))return null;const p=JSON.parse(Buffer.from(body,"base64url"));return p.kind===kind&&p.exp>Date.now()?p:null;}catch{return null;}
  }
  const session=(kind,id,seconds)=>sign({kind,id,exp:Date.now()+seconds*1000});
  const clientInfo=l=>({id:l.id,first_name:l.first_name,last_name:l.last_name,email:l.email});
  const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
  function send(data,status=200,extra={}){return new Response(JSON.stringify(data),{status,headers:{...headers,...extra}});}
  function requireSession(request,name,kind){const p=read(request,name,kind);if(!p)fail("Sesión no disponible. Ingresa nuevamente.",401);return p;}
  async function body(request){
    if(!request.headers.get("content-type")?.startsWith("application/json"))fail("Solicitud no válida.",415);
    const origin=request.headers.get("origin"),expected=allowedOrigin||new URL(request.url).origin;
    if(origin!==expected)fail("Origen no permitido.",403);
    const text=await request.text();if(text.length>20000)fail("Solicitud demasiado grande.",413);
    try{return JSON.parse(text);}catch{fail("Solicitud no válida.");}
  }
  return async function handle(request){
    try{
      const action=new URL(request.url).searchParams.get("action"),method=request.method;
      if(action==="session"&&method==="GET"){
        const access=read(request,"vircoon_access","lead");
        if(!access)return send({access:false});
        const lead=await db.getLead(access.id);
        if(!lead)return send({access:false},200,{"Set-Cookie":cookie("vircoon_access","",0,secure)});
        return send({access:true,client:clientInfo(lead)});
      }
      if(action==="lead-logout"&&method==="POST"){
        await body(request);
        return send({ok:true},200,{"Set-Cookie":cookie("vircoon_access","",0,secure)});
      }
      if(action==="lead"&&method==="POST"){
        const data=validateLead(await body(request)),id=randomUUID();
        await db.addLead({id,...data,created_at:new Date().toISOString()});
        return send({access:true,client:clientInfo({id,...data})},201,{"Set-Cookie":cookie("vircoon_access",session("lead",id,86400),86400,secure)});
      }
      if(["calculate","save-quote"].includes(action)&&method==="POST"){
        const access=requireSession(request,"vircoon_access","lead"),input=await body(request);
        if(input.clientId!==access.id)fail("La sesión del cliente cambió. Vuelve a ingresar o actualiza la página.",409);
        const config=await db.getConfig(),result=calculate(input,config.rates);
        if(action==="calculate")return send(result);
        if(!result.net)fail("Agrega contenido o recursos antes de guardar.");
        const id=randomUUID(),created_at=new Date().toISOString();
        await db.addQuote({id,lead_id:access.id,created_at,rate_version:config.version,inputs:result.inputs,lines:result.lines,net:result.net,iva:result.iva,total:result.total});
        return send({...result,id,created_at},201);
      }
      if(action==="admin-login"&&method==="POST"){
        const d=await body(request),email=String(d.email||"").trim().toLowerCase(),password=String(d.password||"");
        if(!email||!password||email.length>254||password.length>256||!await authenticate(email,password))fail("Credenciales incorrectas.",401);
        return send({ok:true},200,{"Set-Cookie":cookie("vircoon_admin",session("admin",email,14400),14400,secure)});
      }
      if(action==="admin-logout"&&method==="POST"){await body(request);return send({ok:true},200,{"Set-Cookie":cookie("vircoon_admin","",0,secure)});}
      if(action==="admin-session"&&method==="GET")return send({authenticated:!!read(request,"vircoon_admin","admin")});
      if(action==="admin-data"&&method==="GET"){
        requireSession(request,"vircoon_admin","admin");
        const [config,leads,quotes]=await Promise.all([db.getConfig(),db.listLeads(),db.listQuotes()]);
        return send({config,resources:Object.fromEntries(Object.entries(RESOURCES).map(([k,v])=>[k,{name:v[0],unit:v[1],active:!["captures","actor","actorGraphics"].includes(k)}])),leads,quotes});
      }
      if(action==="admin-rates"&&method==="POST"){
        requireSession(request,"vircoon_admin","admin");const d=await body(request),rates=validateRates(d.rates||{});
        if(!Number.isSafeInteger(d.version))fail("Versión de tarifas inválida.");
        return send({config:await db.updateRates(d.version,rates)});
      }
      return send({error:"Ruta no encontrada."},404);
    }catch(error){if(!error.status)console.error("Vircoon API:",error.message);return send({error:error.status?error.message:"No se pudo completar la operación. Intenta nuevamente."},error.status||500);}
  };
}
export function supabaseAdapter({url,key}){
  if(!url||!key)throw new Error("Configura SUPABASE_URL y SUPABASE_SECRET_KEY.");
  const root=url.replace(/\/$/,"")+"/rest/v1/";
  async function query(path,{method="GET",data,prefer}={}){
    const response=await fetch(root+path,{method,headers:{apikey:key,...(key.startsWith("sb_secret_")?{}:{Authorization:"Bearer "+key}),"Content-Type":"application/json",...(prefer?{Prefer:prefer}:{})},...(data?{body:JSON.stringify(data)}:{})});
    if(!response.ok)throw new Error("Database request "+response.status);
    const text=await response.text();return text?JSON.parse(text):null;
  }
  return {
    async getConfig(){const rows=await query("vircoon_config?id=eq.1&select=rates,version");if(!rows.length)throw new Error("Ejecuta la migración SQL.");return rows[0];},
    async getLead(id){const rows=await query("vircoon_leads?id=eq."+encodeURIComponent(id)+"&select=id,first_name,last_name,email&limit=1");return rows[0]||null;},
    addLead:data=>query("vircoon_leads",{method:"POST",data,prefer:"return=minimal"}),
    addQuote:data=>query("vircoon_quotes",{method:"POST",data,prefer:"return=minimal"}),
    listLeads:()=>query("vircoon_leads?select=*&order=created_at.desc&limit=500"),
    listQuotes:()=>query("vircoon_quotes?select=*&order=created_at.desc&limit=500"),
    async updateRates(version,rates){const rows=await query("vircoon_config?id=eq.1&version=eq."+version,{method:"PATCH",data:{rates,version:version+1,updated_at:new Date().toISOString()},prefer:"return=representation"});if(!rows.length)fail("Las tarifas cambiaron. Actualiza la pantalla antes de guardar.",409);return rows[0];}
  };
}
export function supabaseAuthenticator({url,anonKey,adminEmail}){
  if(!url||!anonKey||!adminEmail)throw new Error("Configura SUPABASE_PUBLISHABLE_KEY y ADMIN_EMAIL.");
  return async(email,password)=>{
    if(!safeEqual(email,adminEmail.toLowerCase()))return false;
    const r=await fetch(url.replace(/\/$/,"")+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:anonKey,"Content-Type":"application/json"},body:JSON.stringify({email,password})});
    if(!r.ok)return false;
    const data=await r.json();return !!data.user?.id&&data.user.email?.toLowerCase()===email;
  };
}
