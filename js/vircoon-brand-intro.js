/* Brand introduction: once per tab session, opt-in replay for local preview. */
(()=> {
  const root=document.documentElement;
  if(!root.dataset.vircoonIntro)return;
  const layer=document.querySelector('.vircoon-brand-intro');
  const wrap=document.querySelector('.site-wrap');
  const skip=layer?.querySelector('.vircoon-intro-skip');
  const logo=layer?.querySelector('.vircoon-intro-mark');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let finished=false,exiting=false,timer=0,exitTimer=0;
  const save=()=>{try{sessionStorage.setItem('vircoon-brand-intro-v1','seen')}catch(_){}};
  function complete(){
    if(finished)return;
    finished=true;clearTimeout(timer);clearTimeout(exitTimer);
    delete root.dataset.vircoonIntro;
    if(wrap)wrap.inert=false;
    if(layer)layer.remove();
    document.removeEventListener('keydown',keyboard,true);
    reduced.removeEventListener?.('change',onMotion);
    document.dispatchEvent(new Event('vircoon:intro-end'));
  }
  function dismiss(immediate=false){
    if(finished)return;
    save();
    if(immediate||root.dataset.vircoonIntro!=='playing'){complete();return}
    if(exiting)return;
    exiting=true;clearTimeout(timer);
    root.dataset.vircoonIntro='exiting';
    exitTimer=setTimeout(complete,980);
  }
  function keyboard(ev){if(ev.key==='Escape'){ev.preventDefault();dismiss(true)}}
  function onMotion(ev){if(ev.matches)dismiss(true)}
  if(!layer||!skip||!logo||reduced.matches){complete();return}
  wrap&&(wrap.inert=true);
  skip.addEventListener('click',()=>dismiss(true));
  document.addEventListener('keydown',keyboard,true);
  reduced.addEventListener?.('change',onMotion);
  layer.addEventListener('wheel',ev=>ev.preventDefault(),{passive:false});
  // Do not keep a blurred screen waiting for a failed image or slow connection.
  let imageTimeout;
  const ready=logo.decode?logo.decode():new Promise((resolve,reject)=>{
    if(logo.complete){logo.naturalWidth?resolve():reject();return}
    logo.addEventListener('load',resolve,{once:true});logo.addEventListener('error',reject,{once:true});
  });
  Promise.race([ready,new Promise((_,reject)=>{imageTimeout=setTimeout(reject,900)})]).then(()=>{
    clearTimeout(imageTimeout);
    if(finished)return;
    if(!root.dataset.vircoonIntro||document.hidden||reduced.matches){complete();return}
    save();root.dataset.vircoonIntro='playing';
    try{skip.focus({preventScroll:true})}catch(_){}
    timer=setTimeout(()=>dismiss(),7020);
  }).catch(()=>{clearTimeout(imageTimeout);complete()});
  // Safety: the site must never remain locked if a boot watchdog clears the state.
  document.addEventListener('vircoon:intro-watchdog',complete,{once:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)dismiss(true)},{once:true});
})();
