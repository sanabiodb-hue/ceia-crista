(() => {
  const rail = document.querySelector('.rail');
  const pages = Array.from(rail.children);
  const controls = document.querySelector('.controls');
  const previous = controls.querySelector('.prev');
  const next = controls.querySelector('.next');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let stops = [];
  let destination = null;
  let drag = null;

  function measure() {
    const start = pages[0].getBoundingClientRect().left;
    const end = Math.max(0, rail.scrollWidth - rail.clientWidth);
    // No fim da faixa pode caber mais de uma página inteira.
    stops = [...new Set(pages.map(page =>
      Math.min(end, Math.round(page.getBoundingClientRect().left - start))
    ))];
    destination = null;
    updateArrows();
  }

  function updateArrows() {
    const position = destination ?? rail.scrollLeft;
    previous.disabled = position <= 1;
    next.disabled = position >= stops[stops.length - 1] - 1;
  }

  function go(position) {
    if (position === undefined) return;
    destination = position;
    rail.scrollTo({ left: position, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    updateArrows();
  }

  function step(direction) {
    const from = destination ?? rail.scrollLeft;
    const target = direction > 0
      ? stops.find(offset => offset > from + 1)
      : stops.slice().reverse().find(offset => offset < from - 1);
    go(target);
  }

  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  rail.addEventListener('keydown', event => {
    switch (event.key) {
      case 'ArrowLeft': step(-1); break;
      case 'ArrowRight': step(1); break;
      case 'Home': go(stops[0]); break;
      case 'End': go(stops[stops.length - 1]); break;
      default: return;
    }
    event.preventDefault();
  });
  rail.addEventListener('scroll', () => {
    if (destination !== null && Math.abs(rail.scrollLeft - destination) < 1) destination = null;
    updateArrows();
  }, { passive: true });
  rail.addEventListener('wheel', () => { destination = null; }, { passive: true });

  // O gesto de toque é nativo. Com mouse, a folha acompanha a mão até soltar.
  rail.addEventListener('pointerdown', event => {
    destination = null;
    if (event.pointerType !== 'mouse' || event.button !== 0 ||
        event.clientY >= rail.getBoundingClientRect().top + rail.clientHeight) return;
    drag = { start: event.clientX, left: rail.scrollLeft };
    rail.setPointerCapture(event.pointerId);
    rail.classList.add('dragging');
  });
  rail.addEventListener('dragstart', event => event.preventDefault());
  rail.addEventListener('pointermove', event => {
    if (drag) rail.scrollLeft = drag.left + drag.start - event.clientX;
  });
  rail.addEventListener('lostpointercapture', () => {
    if (!drag) return;
    const position = rail.scrollLeft;
    drag = null;
    rail.classList.remove('dragging');
    go(stops.reduce((nearest, offset) =>
      Math.abs(offset - position) < Math.abs(nearest - position) ? offset : nearest
    ));
  });

  measure();
  controls.hidden = false;
  window.addEventListener('resize', measure, { passive: true });

  const sticky = document.querySelector('.sticky');
  const hero = document.querySelector('.hero');
  const video = hero.querySelector('video');

  function syncMotion() {
    if (reducedMotion.matches) video.pause();
    else video.play().catch(() => {});
  }
  reducedMotion.addEventListener('change', syncMotion);
  syncMotion();
  const demo = document.querySelector('#demo video');
  const playDemo = document.querySelector('.play-demo');
  function startDemo() {
    demo.play().catch(() => { playDemo.hidden = false; });
  }
  playDemo.addEventListener('click', event => {
    event.preventDefault();
    startDemo();
  });
  document.querySelector('.watch').addEventListener('click', startDemo);
  demo.addEventListener('play', () => { playDemo.hidden = true; });
  demo.addEventListener('ended', () => { playDemo.hidden = false; });

  const inlineButtons = document.querySelectorAll('.feature .buy, .offer-order .buy, .final .buy');
  const mobile = matchMedia('(max-width: 700px)');
  let frame = 0;

  function updateSticky() {
    frame = 0;
    const pastHero = mobile.matches && hero.getBoundingClientRect().bottom <= 0;
    const visibleButton = pastHero && Array.from(inlineButtons).some(button => {
      const rect = button.getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= window.innerHeight;
    });
    sticky.hidden = !pastHero || visibleButton;
  }

  function scheduleSticky() {
    if (!frame) frame = requestAnimationFrame(updateSticky);
  }
  window.addEventListener('scroll', scheduleSticky, { passive: true });
  window.addEventListener('resize', scheduleSticky, { passive: true });
  window.addEventListener('pageshow', scheduleSticky);
  updateSticky();
})();
