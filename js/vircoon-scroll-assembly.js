/* Scroll-linked assembly for symmetric card rows. Responsive and reversible. */
(function(){
 "use strict";
 const refined=document.documentElement.hasAttribute("data-original-3d");
 const reduce=matchMedia("(prefers-reduced-motion: reduce)");
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const smoothstep=t=>t*t*(3-2*t);
 const definitions=[
  [".capability-grid",".capability-card"],
  [".services-grid",".service-card"],
  [".stats-grid","article"],
  [".resource-grid",".resource-card"]
 ];
 function init(){
   const groups=[];
   for(const [selector,cardSelector] of definitions){
     document.querySelectorAll(selector).forEach(grid=>{
       const cards=[...grid.children].filter(el=>el.matches(cardSelector));
       if(!cards.length)return;
       grid.classList.add("vircoon-assembly-grid");
       groups.push({grid,cards});
     });
   }
   if(!groups.length)return;
   const header=document.querySelector(".site-header");
   let frame=0,printing=false,lastTime=0;
   const state=new WeakMap();
   function reset(card){
     card.classList.remove("vircoon-assembly-card");
     for(const prop of ["--assembly-x","--assembly-y","--assembly-scale","--assembly-opacity"])card.style.removeProperty(prop);
   }
   function update(time=performance.now()){
     frame=0;
     if(reduce.matches||printing){groups.forEach(g=>g.cards.forEach(card=>{reset(card);state.delete(card)}));lastTime=0;return}
     const dt=lastTime?clamp(time-lastTime,8,48):16;
     lastTime=time;
     // Exponential damping follows the scrollbar, but removes abrupt wheel steps.
     const damping=1-Math.exp(-dt/(refined?145:92));
     let settling=false;
     const vh=innerHeight,vw=innerWidth,head=header?.getBoundingClientRect().height||0;
     const changes=[];
     // All layout measurements before updating transforms; offsets exclude visual transforms.
     groups.forEach(({grid,cards})=>{
       const gridTop=grid.getBoundingClientRect().top+grid.clientTop;
       const rows=[];
       cards.forEach(card=>{
         let row=rows.find(r=>Math.abs(r.top-card.offsetTop)<3);
         if(!row){row={top:card.offsetTop,height:0,cards:[]};rows.push(row)}
         row.cards.push(card);row.height=Math.max(row.height,card.offsetHeight);
       });
       rows.forEach(row=>{
         const rowTop=gridTop+row.top;
         const enterStart=vh*.97;
         const enterEnd=Math.min(enterStart-45,Math.max(head+24,Math.min(vh*.45,vh-row.height-32)));
         const exitStart=Math.min(enterEnd-26,head+54);
         const exitEnd=Math.min(exitStart-45,head-row.height*.92);
         const distance=refined?clamp(vw*.105,50,155):clamp(vw*.155,80,285);
         const entering=smoothstep(clamp((enterStart-rowTop)/(enterStart-enterEnd),0,1));
         const exiting=smoothstep(clamp((exitStart-rowTop)/(exitStart-exitEnd),0,1));
         const focusInside=row.cards.some(card=>card.contains(document.activeElement));
         // Assemble below, hold a stable reading position, separate above.
         const target=focusInside?1:Math.min(entering,1-exiting);
         const n=row.cards.length;
         row.cards.forEach((card,i)=>{
           const previous=state.get(card);
           let progress=focusInside||previous===undefined?target:previous+(target-previous)*damping;
           if(Math.abs(target-progress)<.002)progress=target;
           else settling=true;
           state.set(card,progress);
           const side=n>1?(i-(n-1)/2)/((n-1)/2):0;
           const lateral=Math.abs(side);
           const fromScale=refined?(n===1?.94:.84+.09*lateral):(n===1?.88:.57+.24*lateral);
           const remaining=1-progress;
           const y=n===1?(rowTop<exitStart?-24:24)*remaining:0;
           changes.push({card,progress,x:n>1?side*distance*remaining:0,y,scale:1-(1-fromScale)*remaining,opacity:refined?(.54+.46*clamp(progress*1.12,0,1)):(.12+.88*clamp(progress*1.25,0,1))});
       });
       });
     });
     changes.forEach(({card,progress,x,y,scale,opacity})=>{
       if(progress>=.999){if(card.classList.contains("vircoon-assembly-card"))reset(card);return}
       card.style.setProperty("--assembly-x",x.toFixed(2)+"px");
       card.style.setProperty("--assembly-y",y.toFixed(2)+"px");
       card.style.setProperty("--assembly-scale",scale.toFixed(4));
       card.style.setProperty("--assembly-opacity",opacity.toFixed(4));
       card.classList.add("vircoon-assembly-card");
     });
     if(settling)schedule();
   }
   function schedule(){if(!frame)frame=requestAnimationFrame(update)}
   window.addEventListener("scroll",schedule,{passive:true});
   window.addEventListener("resize",schedule,{passive:true});
   window.addEventListener("pageshow",schedule);
   document.addEventListener("focusin",schedule);
   reduce.addEventListener?.("change",schedule);
   window.addEventListener("beforeprint",()=>{printing=true;update()});
   window.addEventListener("afterprint",()=>{printing=false;schedule()});
   if("ResizeObserver" in window){
     const observer=new ResizeObserver(schedule);
     groups.forEach(({grid})=>observer.observe(grid));
     if(header)observer.observe(header);
   }
   document.fonts?.ready.then(schedule);
   update();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();