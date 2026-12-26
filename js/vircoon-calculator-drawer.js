/* Checkout lateral. Only the corporate site can open the same-origin calculator. */
(()=>{'use strict';
  const script=document.currentScript;
  const target=new URL('../calculadora/?panel=1',script.src);
  const root=document.documentElement;
  const embedded=window.parent!==window&&new URL(location.href).searchParams.get('vircoon-embed')==='1';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function isCalculator(a){
    if(!a||a.hasAttribute('download')||a.target&&a.target!=='_self')return false;
    let u;try{u=new URL(a.href,location.href)}catch{return false}
    return u.origin===location.origin&&[target.pathname,target.pathname+'index.html',target.pathname.slice(0,-1)].includes(u.pathname);
  }
  if(embedded){
    window.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=e.target.closest?.('a[href]');if(!isCalculator(a))return;
      try{if(parent.VircoonCalculatorDrawer){e.preventDefault();e.stopImmediatePropagation();parent.VircoonCalculatorDrawer.open();}}catch{}
    },true);return;
  }
  if(window.parent!==window)return;
  let dialog,frame,closeButton,closing=false,busy=false,timer,trigger;
  function build(){
    dialog=document.createElement('dialog');dialog.className='vircoon-checkout-drawer';dialog.setAttribute('aria-label','Calculadora de desarrollo Vircoon');
    closeButton=document.createElement('button');closeButton.className='vircoon-checkout-close';closeButton.type='button';closeButton.setAttribute('aria-label','Cerrar calculadora');closeButton.textContent='×';closeButton.onclick=close;
    dialog.append(closeButton);document.body.append(dialog);
    dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
    dialog.addEventListener('click',e=>{if(e.target===dialog)close()});
    dialog.addEventListener('animationend',e=>{if(e.target===dialog&&e.animationName==='vircoon-checkout-out')finishClose()});
  }
  function open(source){
    if(closing||dialog?.open)return;
    if(!dialog)build();trigger=source||document.activeElement;busy=false;closeButton.disabled=false;closeButton.title='';
    frame=document.createElement('iframe');frame.className='vircoon-checkout-frame';frame.title='Calculadora de desarrollo';frame.src=target.href;
    dialog.prepend(frame);
    dialog.showModal();root.classList.add('vircoon-checkout-active');
  }
  function finishClose(){
    if(!closing)return;closing=false;clearTimeout(timer);dialog.close();dialog.classList.remove('is-closing');root.classList.remove('vircoon-checkout-active');
    if(frame){try{frame.contentDocument?.dispatchEvent(new frame.contentWindow.Event('vircoon:suspend'));}catch{}frame.remove();frame=null}
    try{trigger?.focus({preventScroll:true})}catch{}
  }
  function close(){
    if(!dialog?.open||closing||busy)return;closing=true;
    if(reduced.matches){finishClose();return}
    dialog.classList.add('is-closing');timer=setTimeout(finishClose,480);
  }
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||!frame||e.source!==frame.contentWindow)return;
    if(e.data?.type==='vircoon:calculator-close')close();
    if(e.data?.type==='vircoon:calculator-busy'){busy=e.data.busy===true;closeButton.disabled=busy;closeButton.title=busy?'Espera a que termine la operación':''}
  });
  window.VircoonCalculatorDrawer={open,close};
  window.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=e.target.closest?.('a[href]');if(!isCalculator(a))return;e.preventDefault();e.stopImmediatePropagation();open(a)},true);
})();
