document.addEventListener('DOMContentLoaded', () => {
  const button = document.querySelector('.menu-button');
  const nav = document.querySelector('.site-header nav');
  if (button && nav) {
    button.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      button.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => nav.classList.remove('open')));
  }



  document.querySelectorAll('.rotating-word').forEach(rotatingWord => {
    const rotatingWords = (rotatingWord.dataset.words || rotatingWord.textContent || '')
      .split('|')
      .map(word => word.trim())
      .filter(Boolean);
    let rotatingWordIndex = 0;

    if (!rotatingWords.length) return;
    const shouldWrap = rotatingWord.dataset.wrap === 'true';
    const sizer = document.createElement('span');
    sizer.className = 'rotating-word-current rotating-word-sizer';
    sizer.style.visibility = 'hidden';
    sizer.style.position = 'absolute';
    sizer.style.pointerEvents = 'none';
    rotatingWord.appendChild(sizer);
    const maxWidth = rotatingWords.reduce((width, word) => {
      sizer.textContent = word;
      return Math.max(width, sizer.offsetWidth);
    }, 0);
    sizer.remove();
    if (maxWidth && !shouldWrap) rotatingWord.style.width = `${maxWidth}px`;
    // A single visible text node prevents overlap even if a frame is delayed.
    const current = document.createElement('span');
    current.className = 'rotating-word-current';
    current.textContent = rotatingWords[0];
    rotatingWord.replaceChildren(current);
    if (rotatingWords.length < 2) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let changing = false;
    const finishPhase = (className, animationName) => new Promise(resolve => {
      let fallback;
      const finish = () => {
        clearTimeout(fallback);
        current.removeEventListener('animationend', onEnd);
        resolve();
      };
      const onEnd = event => {
        if (event.target === current && event.animationName === animationName) finish();
      };
      current.addEventListener('animationend', onEnd);
      current.classList.add(className);
      fallback = window.setTimeout(finish, 700);
    });
    window.setInterval(async () => {
      if (changing || document.hidden || !rotatingWord.getClientRects().length) return;
      const nextIndex = (rotatingWordIndex + 1) % rotatingWords.length;
      if (motion.matches) {
        rotatingWordIndex = nextIndex;
        current.textContent = rotatingWords[rotatingWordIndex];
        return;
      }
      changing = true;
      await finishPhase('is-exiting', 'word-exit-up');
      // Keep the outgoing text invisible until the single node is replaced.
      rotatingWordIndex = nextIndex;
      current.textContent = rotatingWords[rotatingWordIndex];
      current.classList.remove('is-exiting');
      await finishPhase('is-entering', 'word-enter-up');
      current.classList.remove('is-entering');
      changing = false;
    }, 4000);
  });
  document.querySelectorAll('.project-video, .zoomable-video').forEach(video => {
    video.addEventListener('contextmenu', event => event.preventDefault());
    video.addEventListener('dragstart', event => event.preventDefault());
  });


  // Zoom centrado para videos de proyectos y producto destacado
  const projectVideos = Array.from(document.querySelectorAll('.project-video, .zoomable-video'));
  if (projectVideos.length) {
    const zoomOverlay = document.createElement('div');
    zoomOverlay.className = 'video-zoom-overlay';
    zoomOverlay.setAttribute('aria-hidden', 'true');
    zoomOverlay.innerHTML = '<div class="video-zoom-frame"><video autoplay muted loop playsinline preload="metadata" controlslist="nodownload noplaybackrate" disablepictureinpicture oncontextmenu="return false" draggable="false"></video></div>';
    document.body.appendChild(zoomOverlay);
    const zoomVideo = zoomOverlay.querySelector('video');
    const closeZoom = () => {
      zoomOverlay.classList.remove('open');
      zoomOverlay.setAttribute('aria-hidden', 'true');
      zoomVideo.pause();
      window.setTimeout(() => { if(!zoomOverlay.classList.contains('open')){zoomVideo.removeAttribute('src');zoomVideo.load();} }, 260);
    };
    projectVideos.forEach(video => {
      const notebook=video.closest('.project-notebook');
      if(notebook){
        notebook.addEventListener('keydown',event=>{if(event.target===notebook&&(event.key==='Enter'||event.key===' ')){event.preventDefault();video.click();}});
        notebook.addEventListener('click',event=>{if(event.target===notebook)video.click();});
      }
      video.addEventListener('click', event => {
        event.preventDefault();
        const source = video.currentSrc || video.querySelector("source")?.getAttribute("src") || video.querySelector("source")?.dataset.src;
        if (!source) return;
        zoomVideo.src = source;
        zoomVideo.muted = true;
        zoomVideo.play().catch(() => {});
        zoomOverlay.setAttribute('aria-hidden', 'false');
        zoomOverlay.classList.add('open');
      });
    });
    zoomOverlay.addEventListener('click', closeZoom);
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && zoomOverlay.classList.contains('open')) closeZoom(); });
  }
  // Carrusel de etapas de Inicio
  const trustCarousel = document.querySelector('.trust-carousel');
  const trustTrack = document.querySelector('.trust-carousel-track');
  const trustItems = Array.from(document.querySelectorAll('.trust-carousel span'));
  if (trustCarousel && trustTrack && trustItems.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const getVisibleTrustItems = () => {
      if (window.matchMedia('(max-width: 560px)').matches) return 1;
      if (window.matchMedia('(max-width: 900px)').matches) return 2;
      return 3;
    };
    let trustIndex = 0;
    let visibleTrustItems = getVisibleTrustItems();
    const updateTrustCarousel = () => {
      visibleTrustItems = getVisibleTrustItems();
      const maxTrustIndex = Math.max(0, trustItems.length - visibleTrustItems);
      trustIndex = Math.min(trustIndex, maxTrustIndex);
      trustItems.forEach(item => { item.style.flexBasis = (100 / visibleTrustItems) + '%'; });
      const itemWidth = trustCarousel.clientWidth / visibleTrustItems;
      trustTrack.style.transform = 'translateX(-' + (trustIndex * itemWidth) + 'px)';
    };
    window.setInterval(() => {
      if(document.hidden || !trustCarousel.getClientRects().length) return;
      const maxTrustIndex = Math.max(0, trustItems.length - getVisibleTrustItems());
      trustIndex = trustIndex === maxTrustIndex ? 0 : trustIndex + 1;
      updateTrustCarousel();
    }, 2600);
    window.addEventListener('resize', updateTrustCarousel);
    updateTrustCarousel();
  }
  const testimonialTrack = document.querySelector('.testimonial-track');
  const testimonialCards = Array.from(document.querySelectorAll('.testimonial-card'));
  const testimonialPrev = document.querySelector('[data-testimonial-prev]');
  const testimonialNext = document.querySelector('[data-testimonial-next]');

  if (testimonialTrack && testimonialCards.length && testimonialPrev && testimonialNext) {
    const section = testimonialTrack.closest('.testimonials-section');
    const viewport = testimonialTrack.closest('.testimonial-viewport');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const length = testimonialCards.length;
    const cloneCount = Math.min(3, length);
    const duration = 850;
    let index = 0, moving = false, motionTimer = null, timer = null, animations = [];
    let visible = !('IntersectionObserver' in window), hovered = false, focused = false;
    const makeClone = card => {
      const clone = card.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.setAttribute('inert', '');
      clone.removeAttribute('id');
      clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      return clone;
    };
    // Identical buffer cards allow a seamless wrap in either direction.
    testimonialTrack.prepend(...testimonialCards.slice(-cloneCount).map(makeClone));
    testimonialTrack.append(...testimonialCards.slice(0, cloneCount).map(makeClone));
    const cards = Array.from(testimonialTrack.children).filter(el => el.matches('.testimonial-card'));
    const getVisible = () => window.matchMedia('(max-width: 640px)').matches ? 1 : window.matchMedia('(max-width: 1000px)').matches ? 2 : 3;
    const normalized = i => ((i % length) + length) % length;
    const position = (animate = false) => {
      const gap = parseFloat(getComputedStyle(testimonialTrack).gap) || 0;
      const width = (parseFloat(getComputedStyle(testimonialCards[0]).width) || testimonialCards[0].offsetWidth) + gap;
      testimonialTrack.style.transition = animate && !reduceMotion.matches ? '' : 'none';
      const offset = -(cloneCount + index) * width;
      const pixelRatio = window.devicePixelRatio || 1;
      const alignedOffset = Math.round(offset * pixelRatio) / pixelRatio;
      testimonialTrack.style.transform = 'translateX(' + alignedOffset + 'px)';
      if (!animate) { void testimonialTrack.offsetWidth; testimonialTrack.style.transition = ''; }
      testimonialPrev.disabled = length <= getVisible();
      testimonialNext.disabled = length <= getVisible();
    };
    function cancelAnimations(){
      animations.forEach(animation => animation.cancel());
      animations = [];
    }
    function finish(){
      clearTimeout(motionTimer);
      motionTimer = null;
      cancelAnimations();
      index = normalized(index);
      moving = false;
      position(false);
    }
    function schedule(){
      clearTimeout(timer);
      timer = null;
      if (!visible || hovered || focused || document.hidden || reduceMotion.matches || length <= getVisible()) return;
      timer = setTimeout(() => move(1), 10000);
    }
    function animateCard(card, keyframes){
      if (!card?.animate || reduceMotion.matches) return;
      animations.push(card.animate(keyframes, {duration, easing:'cubic-bezier(.24,.72,.25,1)', fill:'none'}));
    }
    function move(direction){
      if (moving || length <= getVisible()) { schedule(); return; }
      const oldPhysical = cloneCount + index;
      const count = getVisible();
      index += direction;
      if (reduceMotion.matches) { index = normalized(index); position(false); schedule(); return; }
      moving = true;
      const newPhysical = cloneCount + index;
      const outgoing = direction > 0 ? cards[oldPhysical] : cards[oldPhysical + count - 1];
      const incoming = direction > 0 ? cards[newPhysical + count - 1] : cards[newPhysical];
      // The edge cards gently dip into perspective; the remaining ones glide in depth.
      animateCard(outgoing, [
        {transform:'perspective(1000px) translateY(0) rotateY(0deg) scale(1)',opacity:1},
        {transform:'perspective(1000px) translateY(4px) rotateY(' + (direction * 6) + 'deg) scale(.96)',opacity:.9,offset:.4},
        {transform:'perspective(1000px) translateY(13px) rotateY(' + (direction * 12) + 'deg) scale(.87)',opacity:.55}
      ]);
      animateCard(incoming, [
        {transform:'perspective(1000px) translateY(13px) rotateY(' + (-direction * 12) + 'deg) scale(.87)',opacity:.55},
        {transform:'perspective(1000px) translateY(2px) rotateY(' + (-direction * 4) + 'deg) scale(.98)',opacity:.94,offset:.68},
        {transform:'perspective(1000px) translateY(0) rotateY(0deg) scale(1)',opacity:1}
      ]);
      for(let i=Math.max(oldPhysical,newPhysical);i<Math.min(oldPhysical+count,newPhysical+count);i++){
        animateCard(cards[i], [
          {transform:'translateY(0) scale(1)'},
          {transform:'translateY(-6px) scale(.975)',offset:.48},
          {transform:'translateY(0) scale(1)'}
        ]);
      }
      position(true);
      motionTimer = setTimeout(finish, duration + 45);
      schedule();
    }
    testimonialPrev.addEventListener('click', () => move(-1));
    testimonialNext.addEventListener('click', () => move(1));
    viewport?.addEventListener('mouseenter', () => { hovered = true; schedule(); });
    viewport?.addEventListener('mouseleave', () => { hovered = false; schedule(); });
    section?.addEventListener('focusin', () => { focused = true; schedule(); });
    section?.addEventListener('focusout', event => { focused = section.contains(event.relatedTarget); schedule(); });
    if (section && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? false; schedule(); }, {threshold:.15});
      observer.observe(section);
    }
    document.addEventListener('visibilitychange', schedule);
    reduceMotion.addEventListener?.('change', () => { finish(); schedule(); });
    window.addEventListener('resize', () => { finish(); schedule(); });
    position(false);
    schedule();
  }
  const form = document.querySelector('.contact-form');
  if (form) form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const subject = encodeURIComponent(`Consulta Vircoon: ${data.get('tipo') || 'Proyecto'}`);
    const body = encodeURIComponent(`Nombre: ${data.get('nombre')}\nEmpresa: ${data.get('empresa')}\nCorreo: ${data.get('email')}\n\nNecesidad:\n${data.get('mensaje')}`);
    window.location.href = `mailto:vircoon.soluciones@gmail.com?subject=${subject}&body=${body}`;
    const note = form.querySelector('.form-note');
    if (note) note.hidden = false;
  });
});
