/* Shared theme: animate the tiny horizon first, then gently crossfade the page. */
(function(){
 "use strict";
 const root=document.documentElement,key="vircoon-color-theme";
 const motion=matchMedia("(prefers-reduced-motion: reduce)");
 let saved=null,busy=false,button=null;
 try{saved=localStorage.getItem(key)}catch(_){}
 let dark=saved==="dark";
 function updateSwitch(value){
   if(button){
     button.setAttribute("aria-pressed",String(value));
     button.title=value?"Cambiar a modo claro":"Cambiar a modo oscuro";
   }
 }
 function apply(value){
   dark=value;
   root.dataset.vircoonTheme=value?"dark":"light";
   updateSwitch(value);
 }
 apply(dark);
 function remember(value){try{localStorage.setItem(key,value?"dark":"light")}catch(_){}}
 function finish(){busy=false;root.classList.remove("vircoon-theme-reveal","vircoon-theme-fade")}
 function fallback(value){
   if(motion.matches){apply(value);finish();return}
   root.classList.add("vircoon-theme-fade");
   apply(value);
   setTimeout(finish,280);
 }
 function changePage(value){
   if(motion.matches||typeof document.startViewTransition!=="function"){fallback(value);return}
   root.classList.add("vircoon-theme-reveal");
   try{
     const transition=document.startViewTransition(()=>apply(value));
     transition.ready.catch(()=>{});
     transition.finished.catch(()=>{if(dark!==value)apply(value)}).finally(finish);
   }catch(_){root.classList.remove("vircoon-theme-reveal");fallback(value)}
 }
 function toggle(){
   if(busy)return;
   busy=true;
   const next=!dark;
   remember(next);
   if(motion.matches){apply(next);finish();return}
   updateSwitch(next);
   // Let the sun set or rise visibly before the short document crossfade.
   setTimeout(()=>changePage(next),320);
 }
 function init(){
   button=document.querySelector(".vircoon-theme-toggle");
   if(!button)return;
   button.hidden=false;apply(dark);button.addEventListener("click",toggle);
   window.addEventListener("storage",event=>{if(event.key===key&&!busy)apply(event.newValue==="dark")});
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();