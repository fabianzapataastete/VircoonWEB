/* Start video downloads only when useful; keep the approved playback and zoom. */
(() => {
  const videos=[...document.querySelectorAll('video[data-vircoon-video]')];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const near=new Set(),visible=new Set();
  let retired=false;
  function prepare(v){
    if(retired||motion.matches)return;
    let changed=false;
    for(const s of v.querySelectorAll('source[data-src]')){if(!s.hasAttribute('src')){s.src=s.dataset.src;changed=true;}}
    if(changed){v.preload='metadata';v.load();}
  }
  function sync(v){
    if(retired||document.hidden||motion.matches||!visible.has(v)){v.pause();return;}
    prepare(v);v.muted=true;v.play().catch(()=>{});
  }
  const target=new Map(videos.map(v=>[v.closest('.project-notebook')||v,v]));
  if('IntersectionObserver' in window){
    const preload=new IntersectionObserver(es=>es.forEach(e=>{const v=target.get(e.target);if(e.isIntersecting){near.add(v);prepare(v);}else near.delete(v);}),{rootMargin:'300px 0px'});
    const observe=new IntersectionObserver(es=>es.forEach(e=>{const v=target.get(e.target);if(e.isIntersecting)visible.add(v);else visible.delete(v);sync(v);}),{threshold:.05});
    target.forEach((v,el)=>{preload.observe(el);observe.observe(el);});
    document.addEventListener('vircoon:suspend',()=>{retired=true;preload.disconnect();observe.disconnect();videos.forEach(v=>{v.pause();v.removeAttribute('src');v.querySelectorAll('source').forEach(s=>s.removeAttribute('src'));v.load();});},{once:true});
  }else{videos.forEach(v=>{visible.add(v);sync(v);});}
  document.addEventListener('visibilitychange',()=>videos.forEach(sync));
  motion.addEventListener('change',()=>{near.forEach(prepare);videos.forEach(sync)});
})();
