const resources = {
  1: {
    title: 'Los 10 Mandamientos de la Capacitación Corporativa',
    description: 'Principios metodológicos para lograr alto impacto, adhesión y retención en tus colaboradores.',
    fileUrl: '/recursos/assets/docs/10-mandamientos-capacitacion-corporativa-efectiva.pdf',
    filename: '10-mandamientos-capacitacion-corporativa-efectiva.pdf',
    points: [
      'Gamificación con propósito y microlearning de 3 a 5 minutos',
      'Aprendizaje basado en escenarios, interacción y feedback inmediato',
      'Diseño mobile-first, lenguaje claro y medición del impacto en la operación'
    ],
    slides: [
      {
        title: 'Gamificarás con propósito pedagógico',
        text: 'Usa mecánicas de juego como desafíos, niveles y puntajes para incentivar la superación personal y la retención, sin distraer de la meta de aprendizaje.',
        bullets: ['Propósito pedagógico', 'Retención', 'Superación personal']
      },
      {
        title: 'Priorizarás el Microlearning',
        text: 'El recurso propone contenidos breves de 3 a 5 minutos y aprendizaje frecuente para evitar jornadas extensas y agotadoras.',
        bullets: ['3 a 5 minutos', 'Aprendizaje frecuente', 'Contenido focalizado']
      },
      {
        title: 'Medirás el impacto directo en la operación',
        text: 'El éxito de la capacitación se vincula con la mejora de indicadores de trabajo y cambios de comportamiento, no solo con la asistencia.',
        bullets: ['Indicadores de trabajo', 'Cambio de comportamiento', 'Impacto real']
      }
    ]
  },
  2: {
    title: 'Los 5 Formatos de Capacitación más Efectivos para tu Empresa',
    description: 'Guía de selección de recursos digitales según el objetivo de aprendizaje de tu equipo corporativo.',
    fileUrl: '/recursos/assets/docs/5-formatos-capacitacion-empresa.pdf',
    filename: '5-formatos-capacitacion-empresa.pdf',
    points: [
      'Cápsulas de Microlearning Interactivo',
      'Simuladores de Toma de Decisiones y Juegos Serios Gamificados',
      'Videos Animados Explainer e Infografías Dinámicas e Interactivas'
    ],
    slides: [
      {
        title: 'Microlearning Interactivo',
        text: 'Contenidos breves de 3 a 5 minutos, responsivos y centrados en un concepto único con interacción y preguntas.',
        bullets: ['Políticas y procedimientos', 'Ciberseguridad', 'Compliance']
      },
      {
        title: 'Simuladores de Toma de Decisiones',
        text: 'Escenarios de ramificación donde las elecciones del trabajador cambian el rumbo de la historia dentro de un entorno seguro.',
        bullets: ['Ventas', 'Resolución de conflictos', 'Liderazgo']
      },
      {
        title: 'Videos e Infografías Interactivas',
        text: 'Recursos visuales para traducir procesos complejos y entregar consulta rápida durante la jornada laboral.',
        bullets: ['Procesos operativos', 'Transformación tecnológica', 'Checklists y atajos']
      }
    ]
  },
  3: {
    title: 'Kit de 5 Prompts de IA para RRHH y Administración',
    description: 'Instrucciones optimizadas para copiar y pegar en ChatGPT, Claude o Copilot y automatizar tareas operativas de gestión.',
    fileUrl: '/recursos/assets/docs/kit-5-prompts-ia-rrhh-administracion.pdf',
    filename: 'kit-5-prompts-ia-rrhh-administracion.pdf',
    points: [
      'Análisis de documentos y extracción de puntos clave ejecutivos',
      'Gestión de personas, comunicación interna y clima laboral',
      'Detección de necesidades de capacitación (DNC)'
    ],
    slides: [
      {
        title: 'Prompt 1 · Análisis de Documentos',
        text: 'Analiza un PDF extenso y estructura un resumen ejecutivo con diagnóstico, hallazgos críticos, riesgos y acciones recomendadas.',
        bullets: ['Diagnóstico general', '5 hallazgos críticos', '3 acciones recomendadas']
      },
      {
        title: 'Prompt 2 · Gestión de Personas',
        text: 'Diseña una descripción de cargo con misión, responsabilidades, competencias, habilidades blandas e indicadores de desempeño.',
        bullets: ['Misión del puesto', 'Competencias requeridas', 'KPIs']
      },
      {
        title: 'Prompt 5 · Detección de Necesidades',
        text: 'Relaciona un objetivo estratégico de la empresa con competencias clave y recursos pedagógicos adecuados para cada necesidad.',
        bullets: ['Objetivo estratégico', '5 competencias clave', 'Recurso pedagógico sugerido']
      }
    ]
  }
};

const previewModal = document.getElementById('previewModal');
const leadModal = document.getElementById('leadModal');
const previewTitle = document.getElementById('previewTitle');
const previewDescription = document.getElementById('previewDescription');
const previewPoints = document.getElementById('previewPoints');
const previewPrimaryAction = document.getElementById('previewPrimaryAction');
const slideStage = document.getElementById('slideStage');
const sliderDots = document.getElementById('sliderDots');
const leadForm = document.getElementById('leadForm');
const toast = document.getElementById('toast');

let activeResource = null;
let activeSlide = 0;
let lastFocusedElement = null;

function openModal(modal) {
  lastFocusedElement = document.activeElement;
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  setTimeout(() => modal.querySelector('button, input')?.focus(), 0);
}

function closeModal(modal) {
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  if (!document.querySelector('.modal.is-open')) document.body.style.overflow = '';
  lastFocusedElement?.focus();
}

function renderSlide() {
  const data = resources[activeResource];
  const slide = data.slides[activeSlide];
  slideStage.innerHTML = `
    <article class="preview-slide">
      <span class="slide-number">PÁGINA ${activeSlide + 1} DE ${data.slides.length}</span>
      <h3>${slide.title}</h3>
      <p>${slide.text}</p>
      <ul>${slide.bullets.map(item => `<li>${item}</li>`).join('')}</ul>
    </article>`;

  sliderDots.innerHTML = data.slides.map((_, index) => `
    <button class="slider-dot ${index === activeSlide ? 'is-active' : ''}" type="button" data-slide="${index}" aria-label="Ir a vista ${index + 1}"></button>`).join('');
}

function openPreview(resourceId) {
  activeResource = Number(resourceId);
  activeSlide = 0;
  const data = resources[activeResource];
  previewTitle.textContent = data.title;
  previewDescription.textContent = data.description;
  previewPoints.innerHTML = data.points.map(point => `<div class="preview-point"><span>✓</span><span>${point}</span></div>`).join('');
  previewPrimaryAction.textContent = activeResource === 3 ? 'Obtener Kit' : 'Descargar recurso';
  renderSlide();
  openModal(previewModal);
}

function simulateDownload(resourceId) {
  const data = resources[resourceId];
  const link = document.createElement('a');
  link.href = data.fileUrl;
  link.download = data.filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  showToast('Descarga iniciada');
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('is-visible'), 2500);
}

function openLeadFlow() {
  if (previewModal.classList.contains('is-open')) closeModal(previewModal);
  openModal(leadModal);
}

document.querySelectorAll('.preview-btn').forEach(btn => {
  btn.addEventListener('click', () => openPreview(btn.dataset.preview));
});

document.querySelectorAll('.download-btn').forEach(btn => {
  btn.addEventListener('click', () => simulateDownload(Number(btn.dataset.download)));
});

document.querySelectorAll('.gated-download-btn').forEach(btn => {
  btn.addEventListener('click', openLeadFlow);
});

previewPrimaryAction.addEventListener('click', () => {
  if (activeResource === 3) openLeadFlow();
  else simulateDownload(activeResource);
});

document.getElementById('prevSlide').addEventListener('click', () => {
  const total = resources[activeResource].slides.length;
  activeSlide = (activeSlide - 1 + total) % total;
  renderSlide();
});

document.getElementById('nextSlide').addEventListener('click', () => {
  const total = resources[activeResource].slides.length;
  activeSlide = (activeSlide + 1) % total;
  renderSlide();
});

sliderDots.addEventListener('click', event => {
  const dot = event.target.closest('[data-slide]');
  if (!dot) return;
  activeSlide = Number(dot.dataset.slide);
  renderSlide();
});

document.querySelectorAll('[data-close-modal]').forEach(el => el.addEventListener('click', () => closeModal(previewModal)));
document.querySelectorAll('[data-close-lead]').forEach(el => el.addEventListener('click', () => closeModal(leadModal)));

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (leadModal.classList.contains('is-open')) closeModal(leadModal);
    else if (previewModal.classList.contains('is-open')) closeModal(previewModal);
  }
});

function validateField(input, message) {
  const error = input.parentElement.querySelector('.field-error');
  const valid = input.value.trim() !== '' && (input.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value));
  input.classList.toggle('is-invalid', !valid);
  error.textContent = valid ? '' : message;
  return valid;
}

leadForm.addEventListener('submit', event => {
  event.preventDefault();
  const name = document.getElementById('name');
  const email = document.getElementById('email');
  const company = document.getElementById('company');
  const consent = document.getElementById('consent');

  const nameOk = validateField(name, 'Ingresa tu nombre.');
  const emailOk = validateField(email, 'Ingresa un correo corporativo válido.');
  const companyOk = validateField(company, 'Ingresa el nombre de tu empresa.');
  const consentOk = consent.checked;
  document.getElementById('consentError').textContent = consentOk ? '' : 'Debes aceptar para continuar.';

  if (!(nameOk && emailOk && companyOk && consentOk)) return;

  const lead = {
    name: name.value.trim(),
    email: email.value.trim(),
    company: company.value.trim(),
    createdAt: new Date().toISOString()
  };

  // Simulación de captura: reemplaza esto por fetch() hacia tu CRM, API o backend.
  console.log('Lead capturado:', lead);
  localStorage.setItem('vircoon_last_resource_lead', JSON.stringify(lead));

  closeModal(leadModal);
  showToast('Datos recibidos. Liberando tu Kit Máster…');
  setTimeout(() => simulateDownload(3), 500);
  leadForm.reset();
});


// Titular animado: la palabra actual cae y la siguiente entra desde arriba cada 3 segundos.
(() => {
  const wordEl = document.getElementById('rotatingWord');
  if (!wordEl) return;

  const words = ['efectivo.', 'humano.', 'atractivo.', 'memorable.'];
  let index = 0;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let changing = false;
  const finishPhase = (className, animationName) => new Promise(resolve => {
    let fallback;
    const finish = () => {
      clearTimeout(fallback);
      wordEl.removeEventListener('animationend', onEnd);
      resolve();
    };
    const onEnd = event => {
      if (event.target === wordEl && event.animationName === animationName) finish();
    };
    wordEl.addEventListener('animationend', onEnd);
    wordEl.classList.add(className);
    fallback = window.setTimeout(finish, 700);
  });
  const changeWord = async () => {
    if (changing || document.hidden || !wordEl.getClientRects().length) return;
    if (motion.matches) {
      index = (index + 1) % words.length;
      wordEl.textContent = words[index];
      return;
    }
    changing = true;
    await finishPhase('is-leaving', 'wordDropOut');
    index = (index + 1) % words.length;
    wordEl.textContent = words[index];
    wordEl.classList.remove('is-leaving');
    await finishPhase('is-entering', 'wordDropIn');
    wordEl.classList.remove('is-entering');
    changing = false;
  };

  setInterval(changeWord, 3000);
})();
