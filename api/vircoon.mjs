import {createApp,supabaseAdapter,supabaseAuthenticator} from "../lib/app.mjs";
let app;
export default {async fetch(request){
  try{
    if(!app){
      const {SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:key,SUPABASE_ANON_KEY:anonKey,ADMIN_EMAIL:adminEmail,SESSION_SECRET:secret,PUBLIC_ORIGIN:allowedOrigin}=process.env;
      app=createApp({db:supabaseAdapter({url,key}),authenticate:supabaseAuthenticator({url,anonKey,adminEmail}),secret,allowedOrigin,secure:true});
    }
    return await app(request);
  }catch(error){console.error("Configuración Vircoon:",error.message);return Response.json({error:"La aplicación aún no está configurada."},{status:503});}
}};
