/* VIRCOON CINEMATIC — effects in Canvas and native browser APIs.
   Everything is optional, never required for navigation or page content. */
(function(){
  "use strict";
  function init(){
    const mediaReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = () => mediaReduce.matches;
    const desktop = () => finePointer.matches && window.innerWidth > 760;
    const root = document.documentElement;
    const hero = document.querySelector(".hero");
    const stage = hero?.querySelector(".hero-stage");
    let frame = 0, lastDraw = 0, visible = true, canvas, ctx, w = 0, h = 0, dpr = 1;
    let targetX = 0, targetY = 0, motionX = 0, motionY = 0;
    let stageX = 0, stageY = 0, scrollY = 0;
    let resizeObserver, visibilityObserver;
    let active = !reduced();

    function set(el,key,val){ if(el) el.style.setProperty(key,val); }
    function smooth(a,b,t){return a+(b-a)*t;}
    function clamp(x,a,b){return Math.max(a,Math.min(b,x));}

    /* A custom ribbon mesh, shaped like a flowing strand of digital light.
       Curves move at different rates and respond slightly to the pointer. */
    if(hero && !reduced()){
      canvas = document.createElement("canvas");
      canvas.className = "cinematic-ribbons";
      canvas.setAttribute("aria-hidden","true");
      hero.prepend(canvas);
      ctx = canvas.getContext("2d",{alpha:true});
      if(ctx){
        const resizeCanvas = () => {
          const rect=hero.getBoundingClientRect();
          dpr=Math.min(window.devicePixelRatio || 1,1.5);
          w=Math.max(1,Math.round(rect.width));h=Math.max(1,Math.round(rect.height));
          canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
          ctx.setTransform(dpr,0,0,dpr,0,0);
          drawRibbons(performance.now());
        };
        resizeCanvas();
        if("ResizeObserver" in window){
          resizeObserver=new ResizeObserver(resizeCanvas);
          resizeObserver.observe(hero);
        }else window.addEventListener("resize",resizeCanvas,{passive:true});
      } else canvas.remove();
      if(stage){
        const spotlight=document.createElement("div");
        spotlight.className="cinematic-spotlight";
        spotlight.setAttribute("aria-hidden","true");
        stage.prepend(spotlight);
      }
      hero.addEventListener("pointermove",function(e){
        if(!desktop()||reduced())return;
        const r=hero.getBoundingClientRect();
        targetX=clamp((e.clientX-r.left)/Math.max(r.width,1)*2-1,-1,1);
        targetY=clamp((e.clientY-r.top)/Math.max(r.height,1)*2-1,-1,1);
        schedule();
      },{passive:true});
      hero.addEventListener("pointerleave",()=>{targetX=0;targetY=0;schedule();},{passive:true});
      if(stage){
        stage.addEventListener("pointermove",function(e){
          if(!desktop()||reduced())return;
          const r=stage.getBoundingClientRect();
          stageX=clamp((e.clientX-r.left)/Math.max(r.width,1)*2-1,-1,1);
          stageY=clamp((e.clientY-r.top)/Math.max(r.height,1)*2-1,-1,1);
          set(stage,"--spot-x",(stageX+1)*50+"%");
          set(stage,"--spot-y",(stageY+1)*50+"%");
          set(stage,"--spot-opacity",".8");
          set(stage,"--cine-portrait-x",(stageX*7).toFixed(2)+"px");
          set(stage,"--cine-portrait-y",(stageY*4).toFixed(2)+"px");
          set(stage,"--cine-video-x",(-stageX*8).toFixed(2)+"px");
          set(stage,"--cine-video-y",(-stageY*5).toFixed(2)+"px");
          set(stage,"--cine-front-x",(stageX*4).toFixed(2)+"px");
          set(stage,"--cine-front-y",(stageY*2).toFixed(2)+"px");
          set(stage,"--cine-back-x",(-stageX*2).toFixed(2)+"px");
          set(stage,"--cine-back-y",(-stageY*1.5).toFixed(2)+"px");
        },{passive:true});
        stage.addEventListener("pointerleave",()=>{
          ["--cine-portrait-x","--cine-portrait-y","--cine-video-x","--cine-video-y","--cine-front-x","--cine-front-y","--cine-back-x","--cine-back-y"].forEach(k=>set(stage,k,"0px"));
          set(stage,"--spot-opacity",".3");
        },{passive:true});
      }
      if("IntersectionObserver" in window){
        visibilityObserver = new IntersectionObserver(entries=>{
          visible=entries[0]?.isIntersecting ?? true;
          if(visible)schedule();
        },{threshold:0});
        visibilityObserver.observe(hero);
      }
    }

    function drawRibbons(now){
      if(!ctx||!w||!h)return;
      const t = now * .00021;
      motionX=smooth(motionX,targetX,.055);
      motionY=smooth(motionY,targetY,.055);
      ctx.clearRect(0,0,w,h);
      const mobile=w<760;
      const count=mobile?15:31;
      const baseY=h*(mobile?.78:.80);
      const flowShift=Math.sin(t)*h*.065;
      /* The line bundle follows a deliberately asymmetrical S-form, rather than
         a random star field. The fade keeps it behind the readable areas. */
      const gradient=ctx.createLinearGradient(0,0,w*.83,h*.45);
      gradient.addColorStop(0,"rgba(21,143,158,0.015)");
      gradient.addColorStop(.18,"rgba(21,160,169,0.13)");
      gradient.addColorStop(.43,"rgba(35,204,193,0.40)");
      gradient.addColorStop(.69,"rgba(14,153,180,0.18)");
      gradient.addColorStop(1,"rgba(14,153,180,0)");
      ctx.strokeStyle=gradient;
      for(let i=0;i<count;i++){
        const k=i/(count-1)-.5;
        const wave=Math.sin(t*1.4+k*3.1);
        const bend=Math.cos(t*.9+k*4.2);
        const y=baseY+k*h*.32;
        ctx.lineWidth=i%7===0?1.25:.55;
        ctx.beginPath();
        ctx.moveTo(-w*.13,y+h*.075);
        ctx.bezierCurveTo(
          w*.085,y-h*.20+flowShift+wave*h*.045,
          w*.19,y+h*.07+motionY*h*.026,
          w*.30,y+h*.055);
        ctx.bezierCurveTo(
          w*.43,y+h*.045+bend*h*.095+motionY*h*.036,
          w*.49+motionX*w*.04,y-h*.31+wave*h*.03,
          w*.69,y-h*.37+k*h*.17);
        ctx.bezierCurveTo(w*.81,y-h*.43,w*.94,y-h*.19,w*1.11,y-h*.35);
        ctx.stroke();
      }
      /* A few pinpoints of light travel on the path. */
      for(let i=0;i<(mobile?4:9);i++){
        const v=(t*.18+i*.113)%1;
        const xx=w*(.06+v*.53);
        const yy=baseY+h*(.10*Math.sin(v*Math.PI*2+t*.55)-.34*v)+Math.sin(i*3.5+t)*h*.035;
        const alpha=(Math.sin(v*Math.PI)*.33+.08);
        ctx.fillStyle="rgba(8,168,166,"+alpha.toFixed(2)+")";
        ctx.beginPath();ctx.arc(xx,yy,i%3===0?2.2:1.1,0,Math.PI*2);ctx.fill();
      }
    }


    const product=document.querySelector(".product-teaser");
    const videoSections=Array.from(document.querySelectorAll(".video-band"));
    let needsScroll=true;
    function updateScroll(){
      const max=Math.max(1,root.scrollHeight-window.innerHeight);
      scrollY=window.scrollY || root.scrollTop;
      set(root,"--page-progress",clamp(scrollY/max,0,1).toFixed(4));
      if(reduced()||!desktop())return;
      if(product){
        const r=product.getBoundingClientRect();
        if(r.top<window.innerHeight&&r.bottom>0){
          const p=clamp((window.innerHeight/2-(r.top+r.height/2))/Math.max(window.innerHeight*.7,1),-1,1);
          set(product,"--product-scroll-y",(p*13).toFixed(2)+"px");
          set(product,"--product-scroll-scale",(1+Math.max(0,1-Math.abs(p))*.025).toFixed(3));
        }
      }
      videoSections.forEach(section=>{
        const r=section.getBoundingClientRect();
        if(r.top<window.innerHeight&&r.bottom>0){
          const p=clamp((window.innerHeight/2-(r.top+r.height/2))/Math.max(window.innerHeight*.7,1),-1,1);
          set(section,"--video-scroll-y",(p*11).toFixed(2)+"px");
        }
      });
    }
    function tick(now){
      frame=0;
      if(needsScroll){needsScroll=false;updateScroll();}
      if(active&&visible&&ctx&&!document.hidden&&now-lastDraw>32){
        drawRibbons(now);lastDraw=now;
      }
      if(needsScroll||(active&&visible&&ctx&&!document.hidden))schedule();
    }
    function schedule(){if(!frame)frame=window.requestAnimationFrame(tick);}
    function onScroll(){needsScroll=true;schedule();}
    window.addEventListener("scroll",onScroll,{passive:true});
    window.addEventListener("resize",onScroll,{passive:true});
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)schedule();});
    schedule();

    /* A single dynamic spotlight and small perspective angle per card. */
    document.querySelectorAll(".capability-grid>.capability-card, .services-grid>.service-card, .stats-grid>article").forEach(card=>{
      card.classList.add("cinematic-card");
      card.addEventListener("pointermove",e=>{
        if(!desktop()||reduced())return;
        const r=card.getBoundingClientRect();
        const x=clamp((e.clientX-r.left)/Math.max(r.width,1),0,1);
        const y=clamp((e.clientY-r.top)/Math.max(r.height,1),0,1);
        set(card,"--card-x",x*100+"%");
        set(card,"--card-y",y*100+"%");
        set(card,"--card-glow","1");
        set(card,"--card-rx",((.5-y)*5).toFixed(2)+"deg");
        set(card,"--card-ry",((x-.5)*5).toFixed(2)+"deg");
        set(card,"--icon-x",((x-.5)*6).toFixed(2)+"px");
        set(card,"--icon-y",((y-.5)*6).toFixed(2)+"px");
      },{passive:true});
      card.addEventListener("pointerleave",()=>{
        set(card,"--card-glow","0");
        set(card,"--card-rx","0deg");set(card,"--card-ry","0deg");
        set(card,"--icon-x","0px");set(card,"--icon-y","0px");
      },{passive:true});
    });
    document.querySelectorAll(".hero-copy .button, .cta-panel .button, .section-action .button").forEach(button=>{
      button.classList.add("cinematic-magnetic");
      button.addEventListener("pointermove",e=>{
        if(!desktop()||reduced())return;
        const r=button.getBoundingClientRect();
        const dx=clamp((e.clientX-r.left-r.width/2)*.08,-5,5);
        const dy=clamp((e.clientY-r.top-r.height/2)*.11,-3,3);
        set(button,"--mag-x",dx+"px");set(button,"--mag-y",dy+"px");
      },{passive:true});
      button.addEventListener("pointerleave",()=>{set(button,"--mag-x","0px");set(button,"--mag-y","0px");},{passive:true});
    });

    /* Local multipage navigation: no AJAX substitution, preserving page scripts
       and history, and excluding the calculator and diagnostic platform. */
    const nativeNavigation=('onpageswap' in window)&&('onpagereveal' in window);
    const setNavHeight=()=>{const header=document.querySelector('header.site-header');if(header)root.style.setProperty('--vircoon-nav-height',Math.round(header.getBoundingClientRect().height)+'px');};setNavHeight();window.addEventListener('resize',setNavHeight,{passive:true});
    const veil=document.createElement("div");
    veil.className="cinematic-transition";veil.setAttribute("aria-hidden","true");
    document.body.append(veil);
    try{
      if(sessionStorage.getItem("vircoon-cinematic-nav")==="1"&&!reduced()&&!nativeNavigation){
        sessionStorage.removeItem("vircoon-cinematic-nav");
        document.body.classList.add("cinematic-arriving");
        window.setTimeout(()=>document.body.classList.remove("cinematic-arriving"),350);
      }
    }catch(_){}
    const mainPages = new Set(["index.html","servicios.html","proyectos.html","contacto.html"]);
    let leaving=false;
    document.addEventListener("click",event=>{
      if(nativeNavigation||reduced()||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      const anchor=event.target.closest("a[href]");
      if(!anchor||anchor.target||anchor.download||anchor.getAttribute("href").startsWith("#"))return;
      const raw=anchor.getAttribute("href");
      if(!/^(?:\.\/)?(?:index|servicios|proyectos|contacto)\.html(?:#.*)?$/i.test(raw))return;
      const url=new URL(anchor.href,location.href);
      if(!mainPages.has(url.pathname.split("/").pop())||url.pathname===location.pathname)return;
      if(leaving){event.preventDefault();return;}
      leaving=true;event.preventDefault();
      try{sessionStorage.setItem("vircoon-cinematic-nav","1");}catch(_){}
      document.body.classList.add("cinematic-leaving");
      window.setTimeout(()=>{location.href=url.href;},190);
    });
    window.addEventListener("pageshow",()=>{document.body.classList.remove("cinematic-leaving");leaving=false;});

    if(mediaReduce.addEventListener)mediaReduce.addEventListener("change",()=>{
      active=!reduced();
      if(reduced()&&ctx)ctx.clearRect(0,0,w,h);
      schedule();
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();