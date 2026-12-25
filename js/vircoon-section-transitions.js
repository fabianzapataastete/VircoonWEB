/* Cinematic crossfade, without shifting, clipping or overlapping sections. */
(function(){
  "use strict";
  function init(){
    const main=document.querySelector("main");
    if(!main)return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    const panels=Array.from(main.children).filter(el=>el.matches("section,.cinematic-cta-shell"));
    if(panels.length<2)return;
    const states=panels.slice(1).filter(el=>!el.matches(".trust-strip,.vircoon-infographic")).map(el=>{
      el.classList.add("vircoon-sequence-panel");
      return {el,on:false};
    });
    let raf=0;
    const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
    const ease=p=>p*p*(3-2*p);
    function reset(s){
      if(!s.on)return;
      s.on=false;
      s.el.classList.remove("vircoon-sequence-active");
      s.el.style.removeProperty("--sequence-opacity");
    }
    function tick(){
      raf=0;
      if(reduced.matches){states.forEach(reset);return;}
      const vh=Math.max(1,innerHeight);
      const geometry=states.map(s=>({s,top:s.el.getBoundingClientRect().top}));
      geometry.forEach(({s,top})=>{
        const start=vh+20,end=vh*.46;
        const progress=clamp((start-top)/(start-end),0,1);
        if(progress<=0||progress>=1){reset(s);return;}
        const opacity=.84+.16*ease(progress);
        s.on=true;
        s.el.classList.add("vircoon-sequence-active");
        s.el.style.setProperty("--sequence-opacity",opacity.toFixed(3));
      });
    }
    function request(){if(!raf)raf=requestAnimationFrame(tick);}
    addEventListener("scroll",request,{passive:true});
    addEventListener("resize",request,{passive:true});
    addEventListener("pageshow",request);
    addEventListener("beforeprint",()=>states.forEach(reset));
    if(reduced.addEventListener)reduced.addEventListener("change",request);
    if("ResizeObserver" in window){const ro=new ResizeObserver(request);ro.observe(main);}
    request();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();