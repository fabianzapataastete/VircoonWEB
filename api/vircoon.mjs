import {createApp,supabaseAdapter,supabaseAuthenticator} from "../lib/app.mjs";
let app;
export default {async fetch(request){
  try{
    if(!app){
      const {SUPABASE_URL:url,ADMIN_EMAIL:adminEmail,SESSION_SECRET:secret,PUBLIC_ORIGIN:allowedOrigin}=process.env;
      const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
      const anonKey=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY;
      app=createApp({db:supabaseAdapter({url,key}),authenticate:supabaseAuthenticator({url,anonKey,adminEmail}),secret,allowedOrigin,secure:true});
    }
    return await app(request);
  }catch(error){console.error("Configuración Vircoon:",error.message);return Response.json({error:"La aplicación aún no está configurada."},{status:503});}
}};
