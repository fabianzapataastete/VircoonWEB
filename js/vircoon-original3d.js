/* Load the WebGL engine only shortly before a model enters view. */
const stages=[...document.querySelectorAll('.v3d-stage[data-model]')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const constrained=()=>navigator.connection?.saveData||/^(slow-)?2g$/.test(navigator.connection?.effectiveType||'');
const preloadDistance=()=>constrained()?500:Math.max(1400,innerHeight*1.75);
let started=false,retired=false,observer;
function start(){
  if(started||retired||reduced.matches||!stages.length)return;
  started=true;observer?.disconnect();import('./vircoon-original3d-engine.js?v=7').catch(()=>{});
}
if('IntersectionObserver' in window){
  observer=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))start();},{rootMargin:Math.round(preloadDistance())+'px 0px'});
  stages.forEach(el=>observer.observe(el));
}else start();
reduced.addEventListener('change',()=>{if(!reduced.matches&&stages.some(el=>{const r=el.getBoundingClientRect();return r.width&&r.top<innerHeight+preloadDistance()&&r.bottom>-preloadDistance()}))start();});
document.addEventListener('vircoon:suspend',()=>{retired=true;observer?.disconnect();},{once:true});
