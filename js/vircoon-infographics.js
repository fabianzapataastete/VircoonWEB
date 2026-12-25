/* Start only while visible; user can pause both diagrams independently. */
(function(){
  "use strict";
  function init(){
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    const sections=[...document.querySelectorAll(".vircoon-infographic")];
    const header=document.querySelector(".site-header");
    let fitFrame=0;
    function fitInfographics(){
      cancelAnimationFrame(fitFrame);
      fitFrame=requestAnimationFrame(()=>{
        const head=Math.ceil(header?.getBoundingClientRect().height||0);
        const available=Math.floor(window.innerHeight-head);
        sections.forEach(section=>{
          section.style.setProperty("--info-header-height",head+"px");
          section.style.setProperty("--info-available-height",available+"px");
          section.classList.remove("info-fit-tight","info-fit-critical");
          if(innerWidth<900)return;
          const inner=section.querySelector(".info-inner");
          function needed(){
            const style=getComputedStyle(section);
            return inner.getBoundingClientRect().height+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom);
          }
          if(needed()>available+1)section.classList.add("info-fit-tight");
          if(needed()>available+1)section.classList.add("info-fit-critical");
        });
      });
    }
    window.addEventListener("resize",fitInfographics,{passive:true});
    if(header&&"ResizeObserver" in window)new ResizeObserver(fitInfographics).observe(header);
    document.fonts?.ready.then(fitInfographics);
    fitInfographics();
    sections.forEach(section=>{
      const button=section.querySelector("[data-info-motion]");
      const diagram=section.querySelector(".info-flow-diagram,.info-anatomy-diagram");
      let visible=false,paused=false;
      function sync(){
        section.classList.toggle("is-infographic-playing",visible&&!paused&&!reduce.matches);
        if(button){
          button.hidden=reduce.matches;
          button.setAttribute("aria-pressed",String(paused));
        }
        diagram?.toggleAttribute("data-graph-clickable",!reduce.matches);
        if(diagram){
          if(reduce.matches)diagram.removeAttribute("title");
          else diagram.title=paused?"Clic para reanudar la animación":"Clic para pausar la animación";
        }
      }
      const core=section.querySelector(".info-anatomy-core");
      const artwork=core?.querySelector(".info-core-art");
      function resetTilt(){
        artwork?.style.setProperty("--info-core-rx","0deg");
        artwork?.style.setProperty("--info-core-ry","0deg");
      }
      core?.addEventListener("pointermove",event=>{
        if(paused||reduce.matches||event.pointerType==="touch")return;
        const rect=core.getBoundingClientRect();
        const x=Math.max(-1,Math.min(1,(event.clientX-rect.left)/rect.width*2-1));
        const y=Math.max(-1,Math.min(1,(event.clientY-rect.top)/rect.height*2-1));
        artwork?.style.setProperty("--info-core-rx",(-y*6).toFixed(2)+"deg");
        artwork?.style.setProperty("--info-core-ry",(x*8).toFixed(2)+"deg");
      },{passive:true});
      core?.addEventListener("pointerleave",resetTilt,{passive:true});
      const visuals=[...section.querySelectorAll(".info-flow-step .info-visual")];
      function resetFlowTilt(){
        visuals.forEach(visual=>{
          const art=visual.querySelector(".info-illustration");
          art?.style.setProperty("--info-step-rx","0deg");
          art?.style.setProperty("--info-step-ry","0deg");
        });
      }
      visuals.forEach(visual=>{
        const art=visual.querySelector(".info-illustration");
        visual.addEventListener("pointermove",event=>{
          if(paused||reduce.matches||event.pointerType==="touch")return;
          const r=visual.getBoundingClientRect();
          const x=Math.max(-1,Math.min(1,(event.clientX-r.left)/r.width*2-1));
          const y=Math.max(-1,Math.min(1,(event.clientY-r.top)/r.height*2-1));
          art?.style.setProperty("--info-step-rx",(-y*8).toFixed(2)+"deg");
          art?.style.setProperty("--info-step-ry",(x*10).toFixed(2)+"deg");
        },{passive:true});
        visual.addEventListener("pointerleave",resetFlowTilt,{passive:true});
      });
      diagram?.addEventListener("click",()=>{if(reduce.matches)return;paused=!paused;if(paused){resetTilt();resetFlowTilt();}sync();});
      if("IntersectionObserver" in window){
        const observer=new IntersectionObserver(entries=>{
          visible=entries[0]?.isIntersecting??false;sync();
        },{threshold:.08});
        observer.observe(section);
      }else{visible=true;}
      reduce.addEventListener?.("change",sync);
      document.addEventListener("visibilitychange",()=>{
        if(document.hidden)section.classList.remove("is-infographic-playing");else sync();
      });
      sync();
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();