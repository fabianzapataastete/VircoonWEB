/* Continuidad visual: cada sección presenta una variante de la malla animada.
   Solo se dibujan secciones visibles, con presupuesto de resolución y FPS. */
(function(){
  "use strict";
  function init(){
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    if(!("IntersectionObserver" in window))return;
    const mode=document.body.dataset.vircoonAmbient; const sections=Array.from(document.querySelectorAll(mode==="shell"?"main":"main section:not(.hero):not(.cta-panel):not(.trust-strip):not(.vircoon-infographic):not(.stats-band):not(.video-band), main .cinematic-cta-shell"));
    if(!sections.length)return;
    const states=new Map(), active=new Set();
    let frame=0, last=0;
    const desktop=()=>innerWidth>660;
    const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
    const palette = {
      light: ["rgba(232,118,94,0)","rgba(198,86,64,.23)","rgba(232,118,94,.49)","rgba(211,98,76,.29)","rgba(232,118,94,0)"],
      dark: ["rgba(255,162,143,0)","rgba(232,118,94,.29)","rgba(255,162,143,.55)","rgba(237,133,111,.30)","rgba(255,162,143,0)"]
    };
    function resize(s){
      const r=s.canvas.getBoundingClientRect();
      const w=Math.max(1,Math.round(r.width)), h=Math.max(1,Math.round(r.height));
      // Bound the pixel allocation for long project pages and high-DPI displays.
      const dpr=Math.min(devicePixelRatio||1,1.25,Math.sqrt(1700000/(w*h)));
      if(w===s.w&&h===s.h&&s.dpr===dpr)return;
      s.w=w;s.h=h;s.dpr=dpr;
      s.canvas.width=Math.max(1,Math.round(w*dpr));
      s.canvas.height=Math.max(1,Math.round(h*dpr));
      s.ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    function draw(s,now){
      const ctx=s.ctx,w=s.w,h=s.h;
      if(!w||!h)return;
      const t=now*.00031+s.index*1.75;
      ctx.clearRect(0,0,w,h);
      const colors=palette[(s.dark||document.documentElement.dataset.vircoonTheme==="dark")?"dark":"light"];
      const mobile=!desktop();
      const cta=s.el.classList.contains("cinematic-cta-shell"); const bands=cta?2:Math.max(1,Math.ceil(h/740));
      const sh=h/bands;
      for(let band=0;band<bands;band++){
        const anchor=sh*band+sh*(cta?(band===0?.40:.83):.66);
        // The motif repeats at a different phase in each section.
        const phase=t+band*1.8;
        const lateral=Math.sin(phase*.65)*w*.045;
        const drift=Math.sin(phase)*Math.min(sh*.095,72);
        const glowX=w*(.38+.25*Math.sin(phase*.48));
        const glowY=anchor+Math.cos(phase*.7)*sh*.20;
        const glow=ctx.createRadialGradient(glowX,glowY,0,glowX,glowY,Math.max(90,w*.41));
        glow.addColorStop(0,s.dark?"rgba(28,213,204,.10)":"rgba(36,230,211,.13)");
        glow.addColorStop(.52,s.dark?"rgba(20,130,160,.065)":"rgba(36,230,211,.06)");
        glow.addColorStop(1,"rgba(36,230,211,0)");
        ctx.fillStyle=glow;
        ctx.fillRect(0,band*sh,w,sh);

        const grad=ctx.createLinearGradient(0,0,w,0);
        colors.forEach((c,i)=>grad.addColorStop([0,.16,.43,.72,1][i],c));
        ctx.strokeStyle=grad;
        const n=mobile?15:26;
        const amplitude=Math.min(sh*.26,153);
        const spread=Math.min(sh*.42,185);
        for(let i=0;i<n;i++){
          const v=i/(n-1)-.5;
          const base=anchor+v*spread;
          const a=Math.sin(phase*1.12+v*3.2);
          const b=Math.cos(phase*.89+v*4.8);
          ctx.lineWidth=i%7===0?1.15:.58;
          ctx.beginPath();
          ctx.moveTo(-w*.08,base+drift+amplitude*.18);
          ctx.bezierCurveTo(
            w*.08+lateral,base-amplitude*(.66+a*.23)+drift,
            w*.20,base+amplitude*(.72+b*.32),
            w*.34,base+amplitude*(.10+a*.14));
          ctx.bezierCurveTo(
            w*.45,base-amplitude*(.11+b*.29),
            w*.60+lateral,base-amplitude*(1.03+a*.24)+drift,
            w*.72,base-amplitude*.71+v*amplitude*.20);
          ctx.bezierCurveTo(
            w*.84,base-amplitude*(.48+b*.16),
            w*.95,base+amplitude*(.24+a*.21),
            w*1.08,base-amplitude*.12);
          ctx.stroke();
        }
        const dots=mobile?4:8;
        for(let i=0;i<dots;i++){
          const u=(phase*.14+i/dots)%1;
          const px=w*(.09+u*.82);
          const py=anchor+Math.sin(u*Math.PI*2+phase*.4)*amplitude*.35-u*amplitude*.42+Math.sin(i*4.2+phase)*amplitude*.18;
          const a=(Math.sin(u*Math.PI)*.38+.14).toFixed(2);
          ctx.fillStyle=s.dark?"rgba(255,162,143,"+a+")":"rgba(202,90,68,"+a+")";
          ctx.beginPath();ctx.arc(px,py,i%4===0?2.0:1.1,0,Math.PI*2);ctx.fill();
        }
      }
      // Transparent cutout: the animation is behind the CTA, never inside it.
      if(cta){
        const panel=s.el.querySelector(".cta-panel");
        if(panel){
          const panelRect=panel.getBoundingClientRect(), canvasRect=s.canvas.getBoundingClientRect();
          const radius=parseFloat(getComputedStyle(panel).borderTopLeftRadius)||0;
          ctx.save();
          ctx.globalCompositeOperation="destination-out";
          ctx.fillStyle="#000";
          ctx.beginPath();
          const x=panelRect.left-canvasRect.left,y=panelRect.top-canvasRect.top;
          if(typeof ctx.roundRect==="function")ctx.roundRect(x,y,panelRect.width,panelRect.height,radius);
          else ctx.rect(x,y,panelRect.width,panelRect.height);
          ctx.fill();
          ctx.restore();
        }
      }
    }
    function create(el,index){
      const canvas=document.createElement("canvas");
      canvas.className="cinematic-section-ambient";
      canvas.setAttribute("aria-hidden","true");
      const ctx=canvas.getContext("2d",{alpha:true});
      if(!ctx)return null;
      const dark=el.matches(".stats-band,.video-band,.process,.product-teaser,#simulador-excel");
      el.classList.add("cinematic-ambient-section");
      if(el.matches(".stats-band,.video-band"))el.classList.add("ambient-over-video");
      el.prepend(canvas);
      const s={el,canvas,ctx,dark,index,w:0,h:0,dpr:1};
      states.set(el,s);
      resize(s);
      if("ResizeObserver" in window){
        s.ro=new ResizeObserver(()=>{resize(s);if(active.has(s)&&!reduced.matches)draw(s,performance.now());});
        s.ro.observe(el);
      }
      return s;
    }
    function schedule(){
      if(!frame&&active.size&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(tick);
    }
    function tick(now){
      frame=0;
      if(document.hidden||reduced.matches||!active.size)return;
      if(now-last>=40){
        active.forEach(s=>{draw(s,now);});
        last=now;
      }
      schedule();
    }
    const io=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        const el=entry.target;
        let s=states.get(el);
        if(entry.isIntersecting){
          if(!s)s=create(el,sections.indexOf(el));
          if(s){
            resize(s);
            active.add(s);
            if(!reduced.matches)draw(s,performance.now());
          }
        }else if(s)active.delete(s);
      });
      schedule();
    },{rootMargin:"70px 0px",threshold:0});
    sections.forEach(s=>io.observe(s));
    window.addEventListener("resize",()=>{active.forEach(resize);schedule();},{passive:true});
    document.addEventListener("visibilitychange",schedule);
    if(reduced.addEventListener)reduced.addEventListener("change",schedule);
    window.addEventListener("pagehide",()=>{if(frame)cancelAnimationFrame(frame);frame=0;});
    window.addEventListener("pageshow",schedule);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();