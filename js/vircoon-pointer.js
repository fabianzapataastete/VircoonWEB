(function(){
 "use strict";
 const motion=matchMedia("(prefers-reduced-motion: reduce)");
 const hover=matchMedia("(any-hover: hover) and (any-pointer: fine)");
 const mark=document.createElement("span");
 mark.className="vircoon-pointer-mark";
 mark.setAttribute("aria-hidden","true");
 document.body.appendChild(mark);
 let x=0,y=0,active=false,frame=0;
 const actions="a[href],area[href],button,input:not([type=hidden]),select,textarea,summary,label[for],[role=button],[role=link],[role=checkbox],[role=switch],[role=tab],[onclick],[data-graph-clickable]";
 function canClick(el){
   if(!el||el.closest("[inert],:disabled,[aria-disabled=true]"))return false;
   if(el.closest(actions))return true;
   return getComputedStyle(el).cursor==="pointer";
 }
 function draw(){
   frame=0;
   if(!active||motion.matches||!hover.matches){mark.classList.remove("is-visible","is-action","is-pressed");return}
   const el=document.elementFromPoint(x,y);
   if(!el){mark.classList.remove("is-visible","is-action","is-pressed");return}
   const dx=x+45>innerWidth?-35:15,dy=y+43>innerHeight?-31:14;
   mark.style.transform="translate3d("+(x+dx)+"px,"+(y+dy)+"px,0)";
   const clickable=canClick(el);
   mark.classList.toggle("is-action",clickable);
   if(!clickable)mark.classList.remove("is-pressed");
   mark.classList.add("is-visible");
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
 function hide(){active=false;mark.classList.remove("is-visible","is-action","is-pressed")}
 document.addEventListener("pointermove",e=>{
   if(e.pointerType!=="mouse"){hide();return}
   if(motion.matches||!hover.matches){hide();return}
   x=e.clientX;y=e.clientY;active=true;schedule();
 },{passive:true});
 document.addEventListener("pointerdown",e=>{
   if(e.pointerType!=="mouse"){hide();return}
   if(active&&canClick(e.target))mark.classList.add("is-pressed");
 },{passive:true});
 window.addEventListener("pointerup",()=>mark.classList.remove("is-pressed"),{passive:true});
 window.addEventListener("pointercancel",hide,{passive:true});
 document.addEventListener("pointerout",e=>{if(!e.relatedTarget)hide()},{passive:true});
 window.addEventListener("blur",hide);
 window.addEventListener("scroll",()=>{if(active)schedule()},{passive:true,capture:true});
 motion.addEventListener?.("change",hide);hover.addEventListener?.("change",hide);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)hide()});
})();