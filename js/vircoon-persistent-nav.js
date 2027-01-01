/* Persistent navigation shell. Independent content documents keep all existing page scripts,
   videos, models and forms intact; the original navigation DOM never gets replaced. */
(function(){
  'use strict';
  const root=document.documentElement;
  const EMBED='vircoon-embed';
  const here=new URL(location.href);
  const embedded=here.searchParams.get(EMBED)==='1' && window.parent!==window;
  if(embedded)root.dataset.vircoonEmbed='true';
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const corporate=/(?:\/)(?:index\.html|servicios\.html|proyectos\.html|contacto\.html|recursos\/index_recursos\.html)$/i;
  const tool=/(?:\/)calculadora\/(?:index\.html)?$/i;
  // Resolve all routes against the actual directory of the site's landing page.
  const base=new URL(document.currentScript.src);base.pathname=base.pathname.replace(/js\/vircoon-persistent-nav\.js$/,'');base.search='';base.hash='';
  // Normalize both legacy paths and canonical directory URLs to one route identity.
  const routeAliases=new Map();
  for(const [page,aliases] of Object.entries({'':['','index.html'],servicios:['servicios','servicios/','servicios.html','servicios/index.html'],proyectos:['proyectos','proyectos/','proyectos.html','proyectos/index.html'],contacto:['contacto','contacto/','contacto.html','contacto/index.html'],recursos:['recursos','recursos/','recursos/index.html','recursos/index_recursos.html']})){
    const canonical=new URL(page?page+'/':'',base).pathname;
    aliases.forEach(alias=>routeAliases.set(new URL(alias,base).pathname,canonical));
  }
  const routes=new Set(routeAliases.values());
  const clean=(value)=>{const u=new URL(value,location.href);u.searchParams.delete(EMBED);if(u.origin===base.origin&&routeAliases.has(u.pathname))u.pathname=routeAliases.get(u.pathname);return u;};
  const valid=u=>u.origin===location.origin&&routes.has(u.pathname);
  const samePage=(a,b)=>a.pathname===b.pathname&&a.search===b.search;
  function linkFrom(event){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return null;
    const a=event.target.closest?.('a[href]');
    if(!a||a.hasAttribute('download')||a.target&&a.target!=='_self')return null;
    const raw=a.getAttribute('href');if(!raw||raw==='#'||/^(mailto|tel|javascript):/i.test(raw))return null;
    let url;try{url=clean(a.href)}catch(_){return null}
    return {a,url};
  }
  if(embedded){
    // The top-level document owns history and page navigation. Local downloads,
    // new tabs, links to independent apps and form handlers retain their behaviour.
    document.addEventListener('click',event=>{
      const hit=linkFrom(event);if(!hit)return;
      const {url}=hit;
      try{
        if(valid(url)&&parent.VircoonShell){event.preventDefault();event.stopImmediatePropagation();parent.VircoonShell.navigate(url.href);return;}
        if(url.origin===location.origin&&parent.VircoonShell&&!hit.a.getAttribute('href').startsWith('#')){
          // Separate application pages must retain their own complete header.
          if(/\.html?$|\/$/i.test(url.pathname)){event.preventDefault();event.stopImmediatePropagation();parent.location.assign(url.href);}
        }
      }catch(_){}
    },true);
    // Notify the parent only after the child layout and original scripts are ready.
    return;
  }
  function init(){
    const header=document.querySelector('header.site-header');
    if(!header||!valid(clean(location.href))||tool.test(location.pathname))return;
    // Resolve relative links once: pushState will later change the parent URL.
    header.querySelectorAll('a[href]').forEach(a=>a.href=a.href);
    header.querySelectorAll('img[src]').forEach(i=>i.src=i.src);
    const updateIndicator=typeof vircoonNavigationIndicator==='function'?vircoonNavigationIndicator(header.querySelector('nav')):()=>{};
    let active=null,pending=null,serial=0, current=clean(location.href), originalTitle=document.title;
    let originalParts=[...document.querySelectorAll('main,footer')];
    let shellActive=false;
    const measure=()=>{
      const height=Math.round(header.getBoundingClientRect().height);
      root.style.setProperty('--vircoon-shell-top',Math.max(0,height)+'px');
    };
    measure();window.addEventListener('resize',measure,{passive:true});
    if('ResizeObserver' in window)new ResizeObserver(measure).observe(header);
    function mark(url){
      const norm=p=>routeAliases.get(p)||p;
      header.querySelectorAll('nav a[href]').forEach(a=>{
        const on=norm(new URL(a.href).pathname)===norm(url.pathname);
        a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
      });
      updateIndicator();
      const nav=header.querySelector('nav');nav?.classList.remove('open');
      const eyebrow=header.querySelector('.site-header__eyebrow'),title=header.querySelector('.site-header__title');
      if(eyebrow&&title){const isResource=url.pathname===new URL('recursos/',base).pathname;eyebrow.textContent=isResource?'RECURSOS DESCARGABLES':'VIRCOON';title.textContent=isResource?'Kit de recursos para empresas':(nav?.querySelector('a.active')?.textContent.trim()||'Aprendizaje digital');}
      header.querySelector('.menu-button')?.setAttribute('aria-expanded','false');
    }
    function saveHistory(){
      try{
        const pos=active?.contentWindow?.scrollY??window.scrollY;
        history.replaceState({...(history.state||{}),vircoonShell:true,scroll:pos},'',current.href);
      }catch(_){}
    }
    function scrollChild(frame,url,scroll){
      try{
        const child=frame.contentWindow, doc=frame.contentDocument;
        if(Number.isFinite(scroll)){child.scrollTo({top:scroll,behavior:'instant'});return;}
        if(url.hash){const id=decodeURIComponent(url.hash.slice(1)),el=doc.getElementById(id);if(el){el.scrollIntoView({block:'start',behavior:'instant'});return;}}
        child.scrollTo({top:0,behavior:'instant'});
      }catch(_){}
    }
    function commit(url,push){
      if(push){saveHistory();history.pushState({vircoonShell:true,scroll:0},'',url.href);}
      current=url;mark(url);
    }
    function hideOriginal(){
      if(shellActive)return;
      shellActive=true;root.dataset.vircoonShell='active';
      document.dispatchEvent(new Event('vircoon:suspend'));
      // Hide only the old page content. The header, its listeners and toggle stay mounted.
      originalParts.forEach(el=>{el.inert=true;el.hidden=true;el.style.display='none';});
      document.querySelectorAll('.video-zoom-overlay,.modal').forEach(el=>{if(!el.closest('main'))el.style.display='none';});
      document.querySelectorAll('video').forEach(video=>video.pause());
      window.scrollTo({top:0,behavior:'instant'});measure();
    }
    function navigate(value,{push=true,scroll}={}){
      let url;try{url=clean(value)}catch(_){return;}
      if(!valid(url)){location.assign(url.href);return;}
      // Same-document anchors scroll within the current content instead of reloading.
      if(active&&!pending&&samePage(current,url)){
        if(url.href!==current.href)commit(url,push);
        scrollChild(active,url,scroll);return;
      }
      if(!active&&!pending&&samePage(current,url)&&push){
        if(url.href!==current.href){saveHistory();history.pushState({vircoonShell:true,scroll:0},'',url.href);current=url;}
        if(url.hash){const el=document.getElementById(decodeURIComponent(url.hash.slice(1)));el?.scrollIntoView({behavior:motion.matches?'instant':'smooth'});}
        else window.scrollTo({top:0,behavior:motion.matches?'instant':'smooth'});
        mark(url);return;
      }
      mark(url); // Move the indicator immediately, without waiting for the content load.
      // New browsing context avoids stale page animations/listeners and preserves
      // the original page scripts without attempting to execute them a second time.
      header.querySelector('nav')?.classList.remove('open');header.querySelector('.menu-button')?.setAttribute('aria-expanded','false');
      const token=++serial;
      if(pending){pending.remove();pending=null;}
      const frame=document.createElement('iframe');
      frame.className='vircoon-content-frame';frame.title='Contenido de Vircoon';frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
      const childURL=new URL(url);childURL.searchParams.set(EMBED,'1');
      frame.src=childURL.href;
      pending=frame;
      root.dataset.vircoonShellLoading='true';
      // Keep the old page visible during loading, including cached instant navigation.
      const previous=active;
      let timer;
      function fail(){if(token!==serial||pending!==frame)return;clearTimeout(timer);frame.remove();pending=null;delete root.dataset.vircoonShellLoading;location.assign(url.href);}
      frame.addEventListener('error',fail,{once:true});
      frame.addEventListener('load',()=>{
        if(token!==serial||pending!==frame)return;
        clearTimeout(timer);
        try{if(!frame.contentDocument?.documentElement?.hasAttribute('data-vircoon-embed')){fail();return;}}catch(_){fail();return;}
        commit(url,push);
        try{document.title=frame.contentDocument.title||originalTitle;}catch(_){}
        scrollChild(frame,url,scroll);
        // Set the frame title for assistive technology, then fade only the content.
        frame.title=document.title;frame.removeAttribute('aria-hidden');frame.removeAttribute('tabindex');
        // Give above-the-fold models a short, bounded opportunity to finish their first frame.
        // Keep the previous page visible rather than showing a flash of the static model.
        const revealDeadline=performance.now()+400;
        function revealWhenReady(){
          if(token!==serial||pending!==frame)return;
          if(!motion.matches&&!navigator.connection?.saveData&&!/^(slow-)?2g$/.test(navigator.connection?.effectiveType||'')&&performance.now()<revealDeadline){
            try{const doc=frame.contentDocument,view=frame.contentWindow.innerHeight;const waiting=[...doc.querySelectorAll('.v3d-stage[data-model],.addie-stage')].some(el=>{const r=el.getBoundingClientRect();return r.width>1&&r.height>1&&r.bottom>0&&r.top<view&&!el.classList.contains('v3d-live')&&!el.classList.contains('has-addie-webgl');});if(waiting){requestAnimationFrame(revealWhenReady);return;}}catch(_){}
          }
          requestAnimationFrame(()=>requestAnimationFrame(()=>{
          if(token!==serial)return;
          frame.classList.add('is-visible');active=frame;pending=null;delete root.dataset.vircoonShellLoading;
          if(previous){previous.setAttribute('aria-hidden','true');previous.inert=true;}
          setTimeout(()=>{if(previous&&previous!==active){try{previous.contentDocument?.dispatchEvent(new previous.contentWindow.Event('vircoon:suspend'));}catch(_){}previous.remove();}hideOriginal();},motion.matches?0:280);
          frame.addEventListener('mouseenter',()=>document.querySelector('.vircoon-pointer-mark')?.classList.remove('is-visible','is-pressed'));
          }));
        }
        revealWhenReady();
      },{once:true});
      timer=setTimeout(fail,18000);
      document.body.appendChild(frame);
    }
    // Predict the next page and warm only its first 3D asset, not the entire site.
    const prefetched=new Set(),assetHints=new Set();let hintTimer;
    function hintAsset(path,rel){const href=new URL(path,base).href;if(assetHints.has(href))return;assetHints.add(href);const link=document.createElement('link');link.rel=rel;link.href=href;document.head.append(link);}
    function warmRoute(url){if(motion.matches||navigator.connection?.saveData||/^(slow-)?2g$/.test(navigator.connection?.effectiveType||''))return;const home=url.pathname===base.pathname;const model=home?'addie-analysis':url.pathname.endsWith('/servicios/')?'instructional':url.pathname.endsWith('/proyectos/')?'excel-studio':url.pathname.endsWith('/contacto/')?'contact':'document';hintAsset(home?'js/vircoon-addie-3d.js?v=7':'js/vircoon-original3d-engine.js?v=7','modulepreload');hintAsset('assets/models/'+model+'.glb','prefetch');}
    function hint(event){
      const a=event.target.closest?.('a[href]');if(!a)return;
      let url;try{url=clean(a.href)}catch(_){return}
      if(!valid(url)||samePage(current,url)||navigator.connection?.saveData)return;
      url.searchParams.set(EMBED,'1');url.hash='';
      if(prefetched.has(url.href)||prefetched.size>=5)return;
      clearTimeout(hintTimer);hintTimer=setTimeout(()=>{
        if(prefetched.has(url.href))return;prefetched.add(url.href);
        const link=document.createElement('link');link.rel='prefetch';link.as='document';link.href=url.href;document.head.append(link);warmRoute(url);
      },180);
    }
    header.addEventListener('pointerover',hint,{passive:true});
    header.addEventListener('focusin',hint);
    header.addEventListener('pointerout',()=>clearTimeout(hintTimer),{passive:true});
    window.VircoonShell={navigate};
    history.replaceState({...(history.state||{}),vircoonShell:true,scroll:window.scrollY},'',current.href);
    document.addEventListener('click',event=>{
      const hit=linkFrom(event);if(!hit||!valid(hit.url))return;
      event.preventDefault();event.stopImmediatePropagation();navigate(hit.url.href);
    },true);
    window.addEventListener('popstate',event=>{
      if(!event.state?.vircoonShell)return;
      navigate(location.href,{push:false,scroll:event.state.scroll});
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
