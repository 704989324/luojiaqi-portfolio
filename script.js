import { Scene, PerspectiveCamera, CSS3DObject, CSS3DRenderer } from './assets/vendor/three-scene.js';

const select = selector => document.querySelector(selector);
const links = [...document.querySelectorAll('.project')];
const cases = [...document.querySelectorAll('.detail-row')];
const gallery = select('.gallery');
const stage = select('.scene');
const caption = select('.current');
const pages = select('.pages');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const count = links.length;
const wrap = n => ((n % count) + count) % count;
let target = 1;
let position = target;
let showIndex = false;
let drag;
let frame;
let previousTime;
let width;
let focal;
let tilt = 0;
let desiredTilt = 0;

const scene = new Scene();
const camera = new PerspectiveCamera();
const renderer = new CSS3DRenderer();
stage.append(renderer.domElement);
const panels = links.map((link, index) => {
  const panel = document.createElement('a');
  panel.className = 'panel';
  panel.href = link.hash;
  panel.draggable = false;
  panel.tabIndex = -1;
  const name = link.querySelector('strong').textContent;
  panel.setAttribute('aria-label', name);
  panel.append(link.querySelector('img').cloneNode());
  const object = new CSS3DObject(panel);
  scene.add(object);
  const dot = document.createElement('button');
  dot.setAttribute('aria-label', 'Show ' + name);
  dot.onclick = () => {
    const delta = wrap(index - target);
    move(target + (delta > count / 2 ? delta - count : delta));
  };
  pages.append(dot);
  return object;
});

function draw() {
  // Place each photograph along a receding arc, wrapping beyond the viewport.
  panels.forEach((panel, index) => {
    const offset = wrap(index - position + count / 2) - count / 2;
    const distance = Math.abs(offset);
    const depth = 0.24 * distance;
    const projectedX = 1.20 * distance - 0.23 * distance * distance;
    panel.scale.setScalar(1 + .15 * Math.max(0, 1 - distance));
    const x = Math.sign(offset) * projectedX;
    panel.position.set(width * x * (1 + depth), 0, -focal * depth);
    panel.rotation.y = 0.35 * offset + tilt * 0.085;
    panel.element.style.opacity = Math.min(1, (2.5 - distance) * 2.6);
    panel.element.style.zIndex = Math.round(100 - distance * 20);
  });
  camera.position.x = tilt * width * 0.045;
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
}

function resize() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  if (!w || !h) return;
  const cardFraction = w >= window.innerHeight ? .30 : w <= 760 ? .70 : .50;
  width = Math.min(w * cardFraction, h * 1.30);
  const height = width * 9 / 16;
  focal = width * 2.55;
  camera.position.z = focal;
  camera.aspect = w / h;
  camera.fov = 2 * Math.atan(h / (2 * focal)) * 180 / Math.PI;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  for (const panel of panels) {
    panel.element.style.width = width + 'px';
    panel.element.style.height = height + 'px';
  }
  draw();
}

function tick(time) {
  frame = null;
  const dt = Math.min(60, time - (previousTime || time - 16));
  previousTime = time;
  if (!drag) position += (target - position) * (1 - Math.exp(-dt / 100));
  tilt += (desiredTilt - tilt) * (1 - Math.exp(-dt / 135));
  const moving = !drag && Math.abs(target - position) > .0005;
  if (!moving && !drag) position = target;
  draw();
  if (moving || Math.abs(desiredTilt - tilt) > .001) animate();
}

function animate() {
  if (!frame) frame = requestAnimationFrame(tick);
}

function move(to, immediate = false) {
  target = to;
  const active = wrap(target);
  const link = links[active];
  caption.href = link.hash;
  caption.querySelector('strong').textContent = link.querySelector('strong').textContent;
  caption.querySelector('span').textContent = link.querySelector('span').textContent;
  [...pages.children].forEach((dot, index) => {
    if (index === active) dot.setAttribute('aria-current', 'true');
    else dot.removeAttribute('aria-current');
  });
  if (immediate || reduced.matches) position = target;
  animate();
}

select('.prev').onclick = () => move(target - 1);
select('.next').onclick = () => move(target + 1);
document.addEventListener('keydown', event => {
  if (stage.getBoundingClientRect().bottom <= 0 || gallery.hidden || select('#work').hidden || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowRight') move(target + 1);
  if (event.key === 'ArrowLeft') move(target - 1);
});

// One trackpad gesture advances one work. Let vertical scrolling leave the
// gallery at either end, or whenever the visitor has scrolled past its top.
let lastWheel = 0;
let wheelDistance = 0;
let advanced = false;
stage.addEventListener('wheel', event => {
  if (event.ctrlKey || event.metaKey || drag || !event.cancelable) return;
  const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
  const delta = horizontal ? event.deltaX : event.deltaY;
  if (!delta || (!horizontal && window.scrollY > 1)) return;

  const now = performance.now();
  if (now - lastWheel > 160 || wheelDistance * delta < 0) {
    wheelDistance = 0;
    advanced = false;
  }
  lastWheel = now;
  const next = wrap(target) + Math.sign(delta);
  if (!horizontal && !advanced && (next < 0 || next >= count)) return;
  event.preventDefault();
  if (advanced) return;

  wheelDistance += event.deltaMode === 0 ? delta : delta * 32;
  if (Math.abs(wheelDistance) >= 24) {
    advanced = true;
    move(target + Math.sign(delta));
  }
}, { passive: false });

let suppressClick = false;
stage.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  suppressClick = false;
  drag = { id: event.pointerId, start: event.clientX, origin: position };
});
stage.addEventListener('pointermove', event => {
  if (!event.isPrimary) return;
  if (!drag) {
    if (event.pointerType === 'mouse' && !reduced.matches) {
      desiredTilt = 2 * event.clientX / stage.clientWidth - 1;
      animate();
    }
    return;
  }
  const delta = event.clientX - drag.start;
  if (Math.abs(delta) < 6 && !suppressClick) return;
  if (!suppressClick) stage.setPointerCapture(drag.id);
  stage.classList.add('dragging');
  suppressClick = true;
  desiredTilt = 0;
  position = drag.origin - delta / (width * .85);
  draw();
});
// Keep a horizontal flick from starting browser momentum scrolling.
stage.addEventListener('touchmove', event => {
  if (suppressClick && drag && event.touches.length === 1 && event.cancelable) {
    event.preventDefault();
  }
}, { passive: false });

function release(event) {
  if (!drag || event.pointerId !== drag.id) return;
  const offset = position - drag.origin;
  drag = null;
  stage.classList.remove('dragging');
  const step = Math.abs(offset) > .13 ? Math.sign(offset) : 0;
  move(Math.abs(offset) > .85 ? Math.round(position) : target + step);
}
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);
stage.addEventListener('pointerleave', () => { desiredTilt = 0; animate(); });
stage.addEventListener('click', event => {
  if (suppressClick && event.detail) event.preventDefault();
  suppressClick = false;
}, true);

function view(indexMode) {
  showIndex = indexMode;
  gallery.hidden = indexMode;
  select('.index').hidden = !indexMode;
  select('.hint').hidden = indexMode;
  pages.hidden = indexMode;
  select('.show-gallery').setAttribute('aria-pressed', String(!indexMode));
  select('.show-index').setAttribute('aria-pressed', String(indexMode));
  if (!indexMode) resize();
}
select('.show-index').onclick = () => view(true);
select('.show-gallery').onclick = () => {
  view(false);
  window.scrollTo(0, 0);
};
select('.controls').hidden = false;

function route() {
  const hash = location.hash;
  const active = links.findIndex(link => link.hash === hash);
  const isCase = active >= 0;
  select('.cases').hidden = !isCase;
  select('.jump').hidden = !cases[active]?.querySelector('video');
  document.body.classList.toggle('reading', isCase);
  select('#work').hidden = isCase;
  cases.forEach((article, index) => {
    article.hidden = active !== index;
    if (article.hidden) article.querySelector('video')?.pause();
  });
  if (isCase) {
    move(active, true);
    select('.next-case').href = links[wrap(active + 1)].hash;
  }
  document.title = isCase ? links[active].querySelector('strong').textContent + ' — Luo Jia Qi' : 'Luo Jia Qi — Portfolio';
  const section = ['#about','#experience','#skills','#contact'].includes(hash) ? hash : '#work';
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === section) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
  if (!isCase) view(showIndex);
  if (section === '#work') window.scrollTo(0, 0);
  else select(section).scrollIntoView();
}
new ResizeObserver(resize).observe(stage);
move(target, true);
route();
window.addEventListener('hashchange', route);
