// Shared by the main portfolio and both Interrupt Protocol editions.
const toolbar = document.querySelector('.case-tools');
const currentArticle = () => document.querySelector('.detail-row:not([hidden])');
// Keep the poster clear of browser controls until the first play.
for (const video of document.querySelectorAll('.project-video')) {
  const player = document.createElement('div');
  const play = document.createElement('button');
  player.className = 'film';
  play.className = 'play';
  play.innerHTML = '<span>Play film</span>';
  video.before(player);
  player.append(video, play);
  video.controls = false;
  const reveal = () => {
    play.hidden = true;
    video.controls = true;
  };
  video.addEventListener('play', reveal, { once: true });
  play.onclick = () => {
    reveal();
    video.focus({ preventScroll: true });
    video.play().catch(() => { /* The native player remains available for retry. */ });
  };
}

for (const title of document.querySelectorAll('.board-title span')) {
  title.prepend('Select to enlarge  ·  ');
}
const dialog = document.createElement('dialog');
dialog.setAttribute('aria-label', 'Project board viewer');
dialog.innerHTML = `
  <div class="viewer-tools">
    <button data-step="-1" aria-label="Previous board">←</button>
    <span role="status"></span>
    <button data-step="1" aria-label="Next board">→</button>
    <button class="zoom" aria-label="Zoom in">＋</button>
    <a target="_blank" rel="noopener" aria-label="Open original image" title="Open original image">↗</a>
    <button class="close" aria-label="Close viewer" autofocus>×</button>
  </div>
  <div class="viewport"><img alt=""></div>`;
document.body.append(dialog);
const viewport = dialog.querySelector('.viewport');
const picture = viewport.firstElementChild;
const zoom = dialog.querySelector('.zoom');
let boards, index;

function magnify(value) {
  viewport.classList.toggle('large', value);
  zoom.textContent = value ? '−' : '＋';
  zoom.setAttribute('aria-label', value ? 'Zoom out' : 'Zoom in');
  viewport.scrollTo(0, 0);
}
function display(next) {
  index = (next + boards.length) % boards.length;
  const source = boards[index];
  picture.src = source.href;
  picture.alt = source.querySelector('img').alt;
  dialog.querySelector('a').href = source.href;
  dialog.querySelector('[role=status]').textContent = (index + 1) + ' / ' + boards.length;
  magnify(false);
}
document.addEventListener('click', event => {
  const jump = event.target.closest('[data-jump]');
  if (jump) {
    const selector = jump.dataset.jump;
    if (selector === 'top') window.scrollTo(0, 0);
    else currentArticle()?.querySelector(selector)?.scrollIntoView();
  }
  const link = event.target.closest('figure > a');
  if (!link || event.metaKey || event.shiftKey || event.ctrlKey || event.altKey || !dialog.showModal) return;
  event.preventDefault();
  boards = [...link.closest('.project-gallery').querySelectorAll('figure > a')];
  display(boards.indexOf(link));
  dialog.showModal();
});
dialog.addEventListener('click', event => {
  const el = event.target;
  if (el.dataset.step) display(index + Number(el.dataset.step));
  if (el === picture || el === zoom) {
    const before = picture.getBoundingClientRect();
    const scale = !viewport.classList.contains('large');
    magnify(scale);
    if (scale && el === picture) {
      viewport.scrollTo(
        (event.clientX - before.left) / before.width * picture.clientWidth - viewport.clientWidth / 2,
        (event.clientY - before.top) / before.height * picture.clientHeight - viewport.clientHeight / 2
      );
    }
  }
  if (el === viewport || el === dialog || el.closest('.close')) dialog.close();
});
dialog.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  display(index + (event.key === 'ArrowLeft' ? -1 : 1));
});
dialog.addEventListener('close', () => picture.removeAttribute('src'));
window.addEventListener('hashchange', () => dialog.close());

const copy = document.querySelector('.copy');
if (copy && navigator.clipboard?.writeText) {
  copy.hidden = false;
  let clearStatus;
  copy.onclick = async () => {
    const message = document.querySelector('.copy-state');
    try {
      await navigator.clipboard.writeText(document.querySelector('.contact-email').href.slice(7));
      message.textContent = 'Email copied';
    } catch {
      message.textContent = 'Select the address to copy it';
    }
    clearTimeout(clearStatus);
    clearStatus = setTimeout(() => { message.textContent = ''; }, 2400);
  };
}

const header = document.querySelector('.topbar');
const sections = [...document.querySelectorAll('#work,.section-pad')];
const navLinks = [...header.querySelectorAll('nav a')];
let highlighted;
function updatePosition() {
  header.classList.toggle('raised', window.scrollY > 10);
  const article = currentArticle();
  if (!article) {
    const active = sections.findLast(section => section.getBoundingClientRect().top <= header.offsetHeight + 20);
    if (active && highlighted !== active) {
      highlighted = active;
      for (const link of navLinks) {
        if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
  } else if (toolbar.offsetHeight) {
    const bounds = article.getBoundingClientRect();
    const distance = Math.max(bounds.height - innerHeight, 1);
    toolbar.style.setProperty('--progress', Math.max(0, Math.min(1, -bounds.top / distance)));
  }
}
window.addEventListener('scroll', updatePosition, { passive: true });
window.addEventListener('resize', updatePosition);
window.addEventListener('hashchange', () => requestAnimationFrame(updatePosition));
window.addEventListener('pageshow', updatePosition);
