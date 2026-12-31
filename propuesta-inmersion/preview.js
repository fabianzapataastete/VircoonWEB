(()=>{
  const stage=document.querySelector('.addie-stage');if(!stage)return;
  const scenes=[...stage.querySelectorAll('[data-addie-scene]')],steps=[...stage.querySelectorAll('[data-addie-step]')],bar=stage.querySelector('.addie-progress i'),pause=stage.querySelector('.addie-pause'),area=stage.querySelector('.addie-scene-area');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');const duration=6500;let index=0,elapsed=0,last=0,running=!reduced.matches,visible=true,frame=0;
  function render(){bar.style.transform=`scaleX(${Math.min(1,elapsed/duration)})`;}
  function show(i){index=(i+scenes.length)%scenes.length;elapsed=0;last=0;scenes.forEach((s,n)=>{s.hidden=n!==index;s.classList.toggle('is-active',n===index)});steps.forEach((s,n)=>{s.classList.toggle('is-active',n===index);if(n===index)s.setAttribute('aria-current','step');else s.removeAttribute('aria-current')});render()}
  function setRunning(on){running=on;stage.classList.toggle('is-paused',!on);pause.textContent=on?'Ⅱ':'▶';pause.setAttribute('aria-pressed',String(!on));pause.setAttribute('aria-label',on?'Pausar animación ADDIE':'Reproducir animación ADDIE');last=0;cancelAnimationFrame(frame);frame=0;if(on&&visible&&!document.hidden)frame=requestAnimationFrame(tick)}
  function tick(time){frame=0;if(!running||!visible||document.hidden){last=0;return}if(last)elapsed+=Math.min(100,time-last);last=time;if(elapsed>=duration)show(index+1);render();frame=requestAnimationFrame(tick)}
  steps.forEach((b,i)=>b.addEventListener('click',()=>{show(i);setRunning(false)}));pause.addEventListener('click',()=>setRunning(!running));area.addEventListener('click',()=>setRunning(!running));
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;setRunning(running)},{threshold:.1}).observe(stage);
  document.addEventListener('visibilitychange',()=>setRunning(running));reduced.addEventListener('change',()=>{if(reduced.matches)setRunning(false)});show(0);setRunning(running);
})();