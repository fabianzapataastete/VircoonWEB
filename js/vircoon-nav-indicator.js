/* Single elastic selection rail, adapted from Vircoon's Impulso navigation. */
function vircoonNavigationIndicator(rail){
  if(!rail)return ()=>{};
  const bar=document.createElement('span');bar.className='vircoon-nav-indicator';bar.setAttribute('aria-hidden','true');bar.hidden=true;rail.prepend(bar);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let target=null,motion=null,scheduled=0;
  function locate(animate=false){
    const a=rail.querySelector('a.active:not(.nav-lms),a[aria-current="page"]:not(.nav-lms)');
    const bounds=rail.getBoundingClientRect();
    if(!a||!bounds.width||!bounds.height){motion?.cancel();bar.hidden=true;delete rail.dataset.vircoonIndicatorReady;target=null;return;}
    const rect=a.getBoundingClientRect(), vertical=getComputedStyle(rail).flexDirection.startsWith('column');
    // Use the link's real position, but wrap the text rather than the full header height.
    const w=vertical?Math.max(20,rect.width):rect.width+16;
    const h=vertical?Math.max(34,rect.height):36;
    const next={left:rect.left-bounds.left+rail.scrollLeft-rail.clientLeft+(rect.width-w)/2,top:rect.top-bounds.top+rail.scrollTop-rail.clientTop+(rect.height-h)/2,width:w,height:h};
    if(target&&Object.keys(next).every(k=>Math.abs(target[k]-next[k])<.5)&&!bar.hidden)return;
    const previous=target,existing=bar.getBoundingClientRect();
    const axis=vertical?'top':'left',dimension=vertical?'height':'width';
    const from=vertical?existing.top-bounds.top+rail.scrollTop-rail.clientTop:existing.left-bounds.left+rail.scrollLeft-rail.clientLeft;
    const fromSize=existing[dimension];
    motion?.cancel();target=next;bar.hidden=false;
    Object.assign(bar.style,Object.fromEntries(Object.entries(next).map(([k,v])=>[k,v+'px'])));
    rail.dataset.vircoonIndicatorReady='true';
    if(!previous||!animate||reduced.matches||!bar.animate||Math.abs(next[axis]-from)<1)return;
    const distance=next[axis]-from,direction=Math.sign(distance),stretch=Math.min(56,Math.abs(distance)*.34),px=v=>v+'px';
    motion=bar.animate([
      {[axis]:px(from),[dimension]:px(fromSize),offset:0},
      {[axis]:px(from+distance*.42-(direction<0?stretch:0)),[dimension]:px(next[dimension]+stretch),offset:.40,easing:'cubic-bezier(.18,.72,.25,1)'},
      {[axis]:px(next[axis]+direction*5),[dimension]:px(next[dimension]-3),offset:.76},
      {[axis]:px(next[axis]-direction*2),[dimension]:px(next[dimension]+2),offset:.90},
      {[axis]:px(next[axis]),[dimension]:px(next[dimension])}
    ],{duration:440,easing:'ease-out'});
  }
  function resize(){if(scheduled)return;scheduled=requestAnimationFrame(()=>{scheduled=0;rail.toggleAttribute('data-vircoon-indicator-static',getComputedStyle(rail).position==='static'||rail.hasAttribute('data-vircoon-indicator-static'));locate(false);});}
  if(getComputedStyle(rail).position==='static')rail.dataset.vircoonIndicatorStatic='';
  if('ResizeObserver' in window){const ro=new ResizeObserver(resize);ro.observe(rail);rail.querySelectorAll('a').forEach(a=>ro.observe(a));}
  window.addEventListener('resize',resize,{passive:true});rail.addEventListener('scroll',resize,{passive:true});
  new MutationObserver(resize).observe(rail,{attributes:true,attributeFilter:['class']});
  reduced.addEventListener?.('change',()=>{motion?.cancel();locate(false);});
  document.fonts?.ready?.then(resize);
  locate(false);
  return ()=>locate(true);
}
