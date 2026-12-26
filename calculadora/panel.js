/* Presentation adapter for the real calculator. All inputs, account state, tariff
   requests, saving and print remain owned by client.js. */
(()=>{
  'use strict';
  const root=document.documentElement;
  if(root.dataset.vircoonCalculatorPanel!=='true')return;
  const $=id=>document.getElementById(id),main=document.querySelector('body>main');
  const gate=$('gate'),calculator=$('calculator'),form=$('configuration'),quote=document.querySelector('.quote'),print=$('print');
  const send=(type,extra={})=>parent.postMessage({type,...extra},location.origin);
  let step=1,access=false;
  // Reuse the existing theme control so it follows the same saved preference.
  const toggle=document.querySelector('.top .vircoon-theme-toggle');
  const header=document.createElement('header');header.className='calc-panel-head';
  header.innerHTML='<div class="calc-panel-top"><img class="calc-panel-brand" src="../images/LogoVircoonByN.webp" alt="Vircoon"><div class="calc-panel-theme"></div></div><div class="calc-panel-title"><div><p>ESTIMACIÓN DE DESARROLLO</p><h1>Cotiza tu proyecto.</h1><span>Configura tu experiencia de aprendizaje.</span><a class="calc-panel-admin" href="./admin.html" target="_blank" rel="noopener">Administración ↗</a></div><img src="../images/device3d/calculator.webp" alt="" class="calc-panel-icon"></div>';
  header.querySelector('.calc-panel-theme').append(toggle);
  const nav=document.createElement('nav');nav.className='calc-panel-steps';nav.setAttribute('aria-label','Pasos de la cotización');
  nav.innerHTML='<button type="button" data-calc-step="1"><span>1</span> Datos</button><button type="button" data-calc-step="2"><span>2</span> Proyecto</button><button type="button" data-calc-step="3"><span>3</span> Resumen</button>';
  main.before(header,nav);
  const loading=document.createElement('p');loading.className='calc-panel-loading';loading.setAttribute('role','status');loading.textContent='Verificando sesión…';main.prepend(loading);
  const gateHead=document.createElement('div');gateHead.className='calc-panel-gate-heading';gateHead.innerHTML='<h2>Datos de contacto</h2><p>Completa tus datos para acceder a la calculadora y gestionar tu cotización.</p>';gate.querySelector('form').prepend(gateHead);
  const sections=[...form.querySelectorAll(':scope > section.panel')];
  // Collapse long optional groups while retaining the real inputs and IDs.
  for(const section of sections.slice(2)){
    const details=document.createElement('details');details.className='panel calc-panel-optional';
    const summary=document.createElement('summary');summary.append(section.querySelector('.section-head'));
    const body=document.createElement('div');body.className='calc-panel-optional-body';while(section.firstChild)body.append(section.firstChild);
    details.append(summary,body);section.replaceWith(details);
  }
  const footer=document.createElement('footer');footer.className='calc-panel-footer';footer.hidden=true;
  footer.innerHTML='<div class="calc-panel-total"><div><strong>Total estimado <small>IVA incluido</small></strong><span>CLP · Valor referencial</span></div><strong id="panelTotal" aria-live="polite">$0</strong></div><div class="calc-panel-actions"><button type="button" class="reset" id="panelBack" hidden>← Atrás</button><button type="button" class="action" id="panelReview">Revisar cotización <span aria-hidden="true">→</span></button></div><p class="calc-panel-notice">Tus datos se guardan para gestionar la cotización. No se realizan cobros.</p>';
  footer.querySelector('.calc-panel-actions').append(print);main.after(footer);
  function setStep(n,scroll=true){
    step=access?Math.max(2,Math.min(3,n)):1;root.dataset.calcStep=String(step);
    nav.querySelectorAll('[data-calc-step]').forEach(btn=>{
      const i=Number(btn.dataset.calcStep);btn.disabled=(!access&&i!==1)||(access&&i===1);
      if(i===step)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current');
    });
    footer.hidden=!access;$('panelBack').hidden=step!==3;$('panelReview').hidden=step!==2;print.hidden=step!==3;
    if(scroll)main.scrollTop=0;
  }
  function sync(){
    const current=!calculator.hidden;loading.hidden=!(gate.hidden&&calculator.hidden);
    if(access!==current){access=current;setStep(access?2:1);}
    else if(root.dataset.calcStep===undefined)setStep(access?2:1,false);
    $('panelTotal').textContent=$('total').textContent;
    const busy=/^Registrando/i.test($('accessButton').textContent)||/^Guardando/i.test(print.textContent);
    send('vircoon:calculator-busy',{busy});
  }
  nav.addEventListener('click',e=>{const b=e.target.closest('button[data-calc-step]');if(b&&!b.disabled)setStep(Number(b.dataset.calcStep))});
  $('panelReview').onclick=()=>setStep(3);
  $('panelBack').onclick=()=>setStep(2);
  $('reset').addEventListener('click',()=>setStep(2));
  const observer=new MutationObserver(sync);
  observer.observe(calculator,{attributes:true,attributeFilter:['hidden']});
  observer.observe(gate,{attributes:true,attributeFilter:['hidden']});
  for(const node of [$('total'),$('accessButton'),print])observer.observe(node,{childList:true,characterData:true,subtree:true});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('privacyDialog').open){e.preventDefault();send('vircoon:calculator-close')}});
  sync();
})();
