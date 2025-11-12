export default function initCarousel(options = {}) {
  const DEFAULT = {
    containerId: 'carousel',
    controlsId: 'carousel-controls',
    indicatorsId: 'carousel-indicators',
    interval: 4200,
    isPlaying: true,
    pauseOnHover: true,
    swipeThreshold: 100
  };
  const cfg = { ...DEFAULT, ...options };

  const container = document.getElementById(cfg.containerId);
  if (!container) { console.warn('carousel: container not found', cfg.containerId); return null; }

  let slides = Array.from(container.querySelectorAll('.slide'));
  let track = container.querySelector('.slides-track');
  if (!track) {
    track = document.createElement('div');
    track.className = 'slides-track';
    slides.forEach(s => track.appendChild(s));
    container.appendChild(track);
  } else {
    slides = Array.from(track.querySelectorAll('.slide'));
  }

  let controlsRoot = document.getElementById(cfg.controlsId);
  if (!controlsRoot) {
    controlsRoot = document.createElement('div');
    controlsRoot.id = cfg.controlsId;
    controlsRoot.className = 'carousel-controls';
    container.appendChild(controlsRoot);
  }
  let indicatorsRoot = document.getElementById(cfg.indicatorsId);
  if (!indicatorsRoot) {
    indicatorsRoot = document.createElement('div');
    indicatorsRoot.id = cfg.indicatorsId;
    indicatorsRoot.className = 'carousel-indicators';
    container.appendChild(indicatorsRoot);
  }

  function elOrCreate(root, selector, createFn) {
    const found = root.querySelector(selector);
    if (found) return found;
    const el = createFn();
    root.appendChild(el);
    return el;
  }

  const pauseBtn = elOrCreate(controlsRoot, '#pause-btn', () => {
    const b = document.createElement('button'); b.id = 'pause-btn'; b.className = 'ctrl-btn'; b.type = 'button'; b.innerHTML = '⏸'; return b;
  });
  const prevBtn = container.querySelector('#prev-btn') || (() => { const b = document.createElement('button'); b.id = 'prev-btn'; b.className = 'side-btn'; b.type = 'button'; b.innerHTML = '◀'; container.appendChild(b); return b; })();
  const nextBtn = container.querySelector('#next-btn') || (() => { const b = document.createElement('button'); b.id = 'next-btn'; b.className = 'side-btn'; b.type = 'button'; b.innerHTML = '▶'; container.appendChild(b); return b; })();

  indicatorsRoot.innerHTML = '';
  slides.forEach((_, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'indicator';
    btn.dataset.slideTo = String(i);
    btn.setAttribute('aria-label', `Слайд ${i + 1}`);
    if (i === 0) btn.classList.add('active');
    indicatorsRoot.appendChild(btn);
  });
  const indicators = Array.from(indicatorsRoot.querySelectorAll('.indicator'));

  let currentIndex = slides.findIndex(s => s.classList.contains('active'));
  if (currentIndex < 0) currentIndex = 0;
  let slideWidth = container.clientWidth;
  let isPlaying = Boolean(cfg.isPlaying);
  let timerId = null;

  track.style.display = 'flex';
  track.style.transition = 'transform 520ms cubic-bezier(.2,.9,.3,1)';
  track.style.willChange = 'transform';

  slides.forEach(s => {
    s.style.flex = '0 0 100%';
    s.style.minWidth = '100%';
  });

  function updateDimensions() {
    slideWidth = container.clientWidth;
    setTranslate(-currentIndex * slideWidth, false);
  }

  let isAnimating = false;
  function setTranslate(px, animate = true) {
    if (!animate) {
      track.style.transition = 'none';
      track.style.transform = `translateX(${px}px)`;
      track.offsetHeight;
      track.style.transition = 'transform 520ms cubic-bezier(.2,.9,.3,1)';
    } else {
      track.style.transform = `translateX(${px}px)`;
    }
  }

  function gotoIndex(n, stopInteraction = true) {
    const total = slides.length;
    currentIndex = ((n % total) + total) % total;
    setTranslate(-currentIndex * slideWidth, true);
    slides.forEach((s, i) => s.classList.toggle('active', i === currentIndex));
    indicators.forEach((ind, i) => ind.classList.toggle('active', i === currentIndex));
    if (stopInteraction) stopAutoPlay();
  }

  function next() { gotoIndex(currentIndex + 1); }
  function prev() { gotoIndex(currentIndex - 1); }

  indicators.forEach(ind => ind.addEventListener('click', (e) => {
    const target = e.currentTarget;
    const to = Number(target.dataset.slideTo);
    if (!Number.isNaN(to)) gotoIndex(to);
  }));

  prevBtn.addEventListener('click', () => prev());
  nextBtn.addEventListener('click', () => next());
  pauseBtn.addEventListener('click', () => {
    if (isPlaying) stopAutoPlay(); else startAutoPlay();
  });

  function onKey(e) {
    if (e.code === 'Space') { e.preventDefault(); if (isPlaying) stopAutoPlay(); else startAutoPlay(); }
    if (e.code === 'ArrowRight') next();
    if (e.code === 'ArrowLeft') prev();
  }
  document.addEventListener('keydown', onKey);

  function startAutoPlay() {
    if (timerId) return;
    isPlaying = true;
    pauseBtn.innerHTML = '⏸';
    timerId = setInterval(() => {
      gotoIndex(currentIndex + 1, false);
    }, Number(cfg.interval) || 3000);
  }
  function stopAutoPlay() {
    isPlaying = false;
    pauseBtn.innerHTML = '▶';
    if (timerId) { clearInterval(timerId); timerId = null; }
  }

  if (cfg.isPlaying) startAutoPlay();
  if (cfg.pauseOnHover) {
    container.addEventListener('mouseenter', () => { if (isPlaying) stopAutoPlay(); });
    container.addEventListener('mouseleave', () => { if (cfg.isPlaying) startAutoPlay(); });
  }

  let dragging = false;
  let startX = 0;
  let currentTranslate = 0;
  let prevTranslate = 0;
  let animationFrame = null;

  function animateTrack() {
    setTranslate(currentTranslate, false);
    if (dragging) animationFrame = requestAnimationFrame(animateTrack);
  }

  function pointerDown(clientX) {
    dragging = true;
    startX = clientX;
    prevTranslate = -currentIndex * slideWidth;
    currentTranslate = prevTranslate;
    track.style.transition = 'none';
    if (timerId) { clearInterval(timerId); timerId = null; }
    animationFrame = requestAnimationFrame(animateTrack);
  }

  function pointerMove(clientX) {
    if (!dragging) return;
    const dx = clientX - startX;
    currentTranslate = prevTranslate + dx;
  }

  function pointerUp(clientX) {
    if (!dragging) return;
    dragging = false;
    cancelAnimationFrame(animationFrame);
    track.style.transition = 'transform 520ms cubic-bezier(.2,.9,.3,1)';
    const dx = clientX - startX;
    const threshold = Number(cfg.swipeThreshold) || 100;
    if (dx <= -threshold) gotoIndex(currentIndex + 1);
    else if (dx >= threshold) gotoIndex(currentIndex - 1);
    else setTranslate(-currentIndex * slideWidth, true);
    stopAutoPlay();
  }

  if (window.PointerEvent) {
    container.addEventListener('pointerdown', (e) => {
      // если клик правой кнопкой мыши — игнор
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      // Если клик пришёлся на элемент управления — не начинаем drag
      // (кнопки: .side-btn, .ctrl-btn; индикаторы .indicator)
      if (e.target && (e.target.closest('.side-btn') || e.target.closest('.ctrl-btn') || e.target.closest('.indicator') || e.target.closest('button'))) {
        return;
      }
      container.setPointerCapture?.(e.pointerId);
      pointerDown(e.clientX);
    }, { passive: true });
  } else {
    container.addEventListener('touchstart', (e) => {
      if (!e.touches || e.touches.length === 0) return;
      pointerDown(e.touches[0].clientX);
    }, { passive: true });
    container.addEventListener('touchmove', (e) => {
      if (!e.touches || e.touches.length === 0) return;
      pointerMove(e.touches[0].clientX);
    }, { passive: true });
    container.addEventListener('touchend', (e) => {
      const t = (e.changedTouches && e.changedTouches[0]) || null;
      if (t) pointerUp(t.clientX);
    });
    // mouse fallback
    container.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      pointerDown(e.clientX);
    });
    window.addEventListener('mouseup', (e) => pointerUp(e.clientX));
    window.addEventListener('mousemove', (e) => pointerMove(e.clientX));
  }

  window.addEventListener('resize', () => {
    updateDimensions();
  });
  updateDimensions();
  slides.forEach((s, i) => s.classList.toggle('active', i === currentIndex));
  indicators.forEach((ind, i) => ind.classList.toggle('active', i === currentIndex));

  const api = {
    next,
    prev,
    goto: gotoIndex,
    start: startAutoPlay,
    stop: stopAutoPlay,
    getIndex: () => currentIndex
  };

  window._myCarouselApi = api;
  return api;
}
