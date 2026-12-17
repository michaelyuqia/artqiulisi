const showcase = document.querySelector('[data-showcase]');
const stage = showcase.querySelector('.home-stage');
const slides = [...stage.querySelectorAll('.home-slide')];
const selectors = [...showcase.querySelectorAll('[data-feature]')];
const controls = showcase.querySelector('.home-controls');
const playback = showcase.querySelector('[data-playback]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const supportsHover = matchMedia('(hover: hover)');
const rotationInterval = 10500;
let active = 0;
let playing = !reducedMotion.matches;
let inView = false;
let hovered = false;
let rotation;
let touchStart;

function syncPlayback() {
  clearTimeout(rotation);
  playback.setAttribute('aria-label', playing ? playback.dataset.pauseLabel : playback.dataset.playLabel);
  showcase.classList.toggle('is-paused', !playing);
  stage.setAttribute('aria-live', playing ? 'off' : 'polite');
  const canPlay = playing && inView && !document.hidden;

  for (const [index, slide] of slides.entries()) {
    const video = slide.querySelector('video');
    if (!video) continue;
    if (canPlay && index === active) {
      if (!video.hasAttribute('src')) video.src = video.dataset.film;
      if (video.paused) video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  if (canPlay && !hovered) {
    rotation = setTimeout(() => show(active + 1), rotationInterval);
  }
}

function show(index, manual = false) {
  if (manual) playing = false;
  active = (index + slides.length) % slides.length;
  for (const [index, slide] of slides.entries()) {
    slide.hidden = index !== active;
    selectors[index].setAttribute('aria-pressed', String(index === active));
  }
  syncPlayback();
}

for (const video of stage.querySelectorAll('video')) {
  video.addEventListener('playing', () => video.classList.add('has-frame'));
  video.addEventListener('error', () => video.classList.remove('has-frame'));
}

selectors.forEach((button, index) => button.addEventListener('click', () => show(index, true)));
showcase.querySelector('[data-previous]').addEventListener('click', () => show(active - 1, true));
showcase.querySelector('[data-next]').addEventListener('click', () => show(active + 1, true));
playback.addEventListener('click', () => {
  playing = !playing;
  syncPlayback();
});

stage.addEventListener('focusin', () => {
  playing = false;
  syncPlayback();
});
showcase.addEventListener('pointerenter', () => {
  hovered = supportsHover.matches;
  syncPlayback();
});
showcase.addEventListener('pointerleave', () => {
  hovered = false;
  syncPlayback();
});
stage.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
stage.addEventListener('touchend', event => {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  const dy = end.clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    show(active + (dx < 0 ? 1 : -1), true);
  }
}, { passive: true });
stage.addEventListener('touchcancel', () => { touchStart = null; });

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    playing = false;
    stage.querySelectorAll('.has-frame').forEach(video => video.classList.remove('has-frame'));
    syncPlayback();
  }
});
document.addEventListener('visibilitychange', syncPlayback);

controls.hidden = false;
syncPlayback();
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  syncPlayback();
}, { threshold: 0.2 }).observe(stage);

// Keep the active work still when reduced motion is requested.
const motionAllowed=()=>!reducedMotion.matches&&playing&&inView
stage.addEventListener('pointermove',event=>{
 if(!motionAllowed()||!supportsHover.matches)return
 const box=stage.getBoundingClientRect()
 stage.style.setProperty('--drift-x',((event.clientX-box.left)/box.width-.5)*-2+'%')
 stage.style.setProperty('--drift-y',((event.clientY-box.top)/box.height-.5)*-2+'%')
})
showcase.addEventListener('keydown',event=>{
 if(!['ArrowLeft','ArrowRight'].includes(event.key))return
 event.preventDefault()
 show(active+(event.key==='ArrowRight'?1:-1),true)
 if(selectors.includes(event.target))selectors[active].focus()
})
