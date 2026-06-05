
/* =====================================================================
   Slide titles - rendered as captions and used for the lightbox alt-text.
   ===================================================================== */
const SLIDE_TITLES = {
  7: "Play-at-a-Glance (1/2): What changed - pain points and business outcomes",
  8: "Play-at-a-Glance (2/2): Solutions to position and Equinix differentiation",
  10: "Sales play progression: tailoring the conversation to the right persona",
  11: "Key messages to land and information to capture from a successful conversation",
  14: "Leveraging the financial ecosystem at scale",
  15: "Banking: four outcomes targeted from ecosystem connectivity",
  16: "Banking: the infrastructure shift required for ecosystem access",
  17: "Banking: common pitfalls when using existing IT for ecosystem access",
  18: "Capital markets: four outcomes targeted from ecosystem connectivity",
  19: "Capital markets: the infrastructure shift required for ecosystem access",
  20: "Capital markets: common pitfalls when using existing IT for ecosystem access",
  21: "Payments: four outcomes targeted from ecosystem connectivity",
  22: "Payments: the infrastructure shift required for ecosystem access",
  23: "Payments: common pitfalls when using existing IT for ecosystem access",
  24: "Why Equinix is differentiated for ecosystem expansion",
  25: "Equinix solutions to avoid the pitfalls and leverage the ecosystem at scale",
  26: "Banking - 1. Financial ecosystem access hub: simple, flexible, low-latency connections",
  27: "Banking - 2. Configurable financial extranet: simplify connections, reduce operational burden",
  28: "Banking - 3. Cross-industry embedded access: extend into new lines of business",
  29: "Capital markets - 1. Financial ecosystem access hub: simple, flexible, low-latency connections",
  30: "Capital markets - 2. Configurable financial extranet: simplify connections, reduce operational burden",
  31: "Capital markets - 3. Cross-industry embedded access: extend into new lines of business",
  32: "Payments - 1. Financial ecosystem access hub: simple, flexible, low-latency connections",
  33: "Payments - 2. Configurable financial extranet: simplify connections, reduce operational burden",
  34: "Payments - 3. Cross-industry embedded access: extend into new lines of business",
  35: "Equinix has enhanced ecosystem connectivity before",
  36: "We will forecast the tailored value our ecosystem solutions could unlock",
  37: "Take the next step",
  39: "Leading FSIs are targeting four outcomes from ecosystem connectivity",
  40: "Ecosystem connectivity: the infrastructure mandate",
  41: "Architecture blueprint for ecosystem connectivity",
  42: "Why Equinix is differentiated",
  43: "Exec brief / leave-behind close-out",
  45: "Customer story: Payments ecosystem expansion (APAC)",
  46: "Customer story: Capital markets global ecosystem expansion",
  48: "Key personas for this play and typical deal flow",
  49: "Sales play progression: buying triggers and artefacts to initiate an L1",
  50: "Sales play progression: exploratory questions and exit criteria for L2 / L3",
  52: "Different players rely on different connections across the ecosystem",
  53: "Not all ecosystem connections are equal - requirements vary significantly",
  54: "Equinix is best suited for latency-sensitive, bandwidth-intensive workloads",
  55: "Workload mapping: connection requirements detail",
  56: "Workload mapping: connection requirements detail",
  57: "Workload mapping: connection requirements detail",
  58: "Workload mapping: connection requirements detail"
};

// Parse the embedded slide data once. SLIDES["13"] -> data URI for slide 13.
const SLIDES = JSON.parse(document.getElementById('slidesData').textContent);

/* =====================================================================
   Build each viewer: big slide + arrows + caption + thumbnail strip.
   Each viewer keeps its own current index.
   ===================================================================== */
const viewerState = {}; // { viewerId: { slides: [num,...], current: number } }

function _parseSlideList(el) {
  if (el.dataset.slides) {
    return el.dataset.slides.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
  }
  if (el.dataset.range) {
    const [a, b] = el.dataset.range.split('-').map(Number);
    const arr = [];
    for (let n = a; n <= b; n++) arr.push(n);
    return arr;
  }
  return [];
}

function buildViewer(el) {
  const id = el.dataset.viewer;
  const slides = _parseSlideList(el);
  if (!slides.length) return;
  viewerState[id] = { slides: slides.slice(), current: slides[0] };

  el.innerHTML = `
    <div class="viewer-head">
      <span class="vh-title" data-role="vh-title"></span>
      <span class="vh-count" data-role="count"></span>
    </div>
    <div class="viewer-stage">
      <button class="viewer-arrow prev" data-role="prev" aria-label="Previous slide">&lsaquo;</button>
      <img data-role="img" alt="" loading="lazy">
      <button class="viewer-arrow next" data-role="next" aria-label="Next slide">&rsaquo;</button>
    </div>
    <div class="viewer-caption">
      <span class="num" data-role="num"></span>
      <span class="title" data-role="title"></span>
    </div>
    <div class="viewer-thumbs" data-role="thumbs"></div>
  `;

  el.querySelector('[data-role=prev]').addEventListener('click', () => stepViewer(id, -1));
  el.querySelector('[data-role=next]').addEventListener('click', () => stepViewer(id, +1));
  el.querySelector('[data-role=img]').addEventListener('click', () => openLightbox(id));

  _renderThumbs(el, id);
  setSlide(id, viewerState[id].slides[0]);
}

function _renderThumbs(el, id) {
  const thumbs = el.querySelector('[data-role=thumbs]');
  thumbs.innerHTML = '';
  const v = viewerState[id];
  for (const n of v.slides) {
    const t = document.createElement('button');
    t.className = 'viewer-thumb';
    t.dataset.slide = n;
    t.innerHTML = `<span class="tnum">${n}</span><img src="${SLIDES[n] || ''}" alt="Slide ${n}">`;
    t.addEventListener('click', () => setSlide(id, n));
    thumbs.appendChild(t);
  }
}

function setSlide(viewerId, n) {
  const v = viewerState[viewerId];
  if (!v) return;
  let idx = v.slides.indexOf(n);
  if (idx === -1) {
    // Fallback: clamp to nearest available slide number
    let best = 0, bestDelta = Math.abs(v.slides[0] - n);
    for (let i = 1; i < v.slides.length; i++) {
      const d = Math.abs(v.slides[i] - n);
      if (d < bestDelta) { best = i; bestDelta = d; }
    }
    idx = best;
    n = v.slides[idx];
  }
  v.current = n;
  const root = document.querySelector(`.viewer[data-viewer="${viewerId}"]`);
  if (!root) return;
  const img = root.querySelector('[data-role=img]');
  img.src = SLIDES[n] || '';
  img.alt = `Slide ${n} - ${SLIDE_TITLES[n] || ''}`;
  const total = v.slides.length;
  root.querySelector('[data-role=vh-title]').textContent = total > 1
    ? `Slide ${v.slides[0]} - ${v.slides[total - 1]}`
    : `Slide ${v.slides[0]}`;
  root.querySelector('[data-role=count]').textContent = `Slide ${idx + 1} of ${total}`;
  root.querySelector('[data-role=num]').textContent = `Slide ${n}`;
  root.querySelector('[data-role=title]').textContent = SLIDE_TITLES[n] || '';
  root.querySelector('[data-role=prev]').disabled = (idx === 0);
  root.querySelector('[data-role=next]').disabled = (idx === total - 1);
  root.querySelectorAll('.viewer-thumb').forEach(t => {
    t.classList.toggle('active', +t.dataset.slide === n);
    if (+t.dataset.slide === n) t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  });
}

function stepViewer(viewerId, dir) {
  const v = viewerState[viewerId];
  if (!v) return;
  const idx = v.slides.indexOf(v.current);
  const next = Math.max(0, Math.min(v.slides.length - 1, idx + dir));
  setSlide(viewerId, v.slides[next]);
}

function setViewerSlides(viewerId, newSlides) {
  const v = viewerState[viewerId];
  if (!v) return;
  v.slides = newSlides.slice();
  v.current = v.slides[0];
  const root = document.querySelector(`.viewer[data-viewer="${viewerId}"]`);
  if (!root) return;
  _renderThumbs(root, viewerId);
  setSlide(viewerId, v.slides[0]);
}

document.querySelectorAll('.viewer[data-viewer]').forEach(buildViewer);

/* =====================================================================
   Tab switching
   ===================================================================== */
const TAB_IDS = Array.from(document.querySelectorAll('.nav-pill[data-tab]')).map(p => p.dataset.tab);

function selectTab(id) {
  if (!TAB_IDS.includes(id)) id = 'overview';
  document.querySelectorAll('.nav-pill[data-tab]').forEach(p => p.classList.toggle('active', p.dataset.tab === id));
  document.querySelectorAll('section.tab').forEach(s => s.classList.toggle('active', s.id === 'tab-' + id));
  window.scrollTo({ top: 0, behavior: 'smooth' });
  history.replaceState(null, '', '#' + id);
}
document.querySelectorAll('.nav-pill[data-tab]').forEach(p =>
  p.addEventListener('click', () => selectTab(p.dataset.tab)));

/* Overview navigation cards/tiles: any element with [data-go] jumps to that tab */
document.querySelectorAll('[data-go]').forEach(el =>
  el.addEventListener('click', (e) => {
    const target = el.dataset.go;
    if (!target) return;
    e.preventDefault();
    selectTab(target);
  }));

/* =====================================================================
   Keyboard navigation - left/right step the active tab's viewer
   ===================================================================== */
document.addEventListener('keydown', (e) => {
  if (document.getElementById('lb').classList.contains('open')) return; // handled separately
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.isContentEditable)) return;
  const active = document.querySelector('section.tab.active .viewer[data-viewer]');
  if (!active) return;
  stepViewer(active.dataset.viewer, e.key === 'ArrowLeft' ? -1 : +1);
  e.preventDefault();
});

/* =====================================================================
   Zoom lightbox - click any big slide to enlarge it.
   ===================================================================== */
const lb = document.getElementById('lb');
const lbImg = document.getElementById('lbImg');
let lbViewer = null;
function lbRender() {
  const v = lbViewer && viewerState[lbViewer];
  if (!v) return;
  const n = v.current;
  lbImg.src = SLIDES[n] || '';
  lbImg.alt = `Slide ${n} - ${SLIDE_TITLES[n] || ''}`;
  const idx = v.slides.indexOf(n);
  const p = document.getElementById('lbPrev'), nx = document.getElementById('lbNext');
  if (p) p.disabled = (idx <= 0);
  if (nx) nx.disabled = (idx >= v.slides.length - 1);
}
function openLightbox(viewerId) {
  lbViewer = (typeof viewerId === 'string') ? viewerId : null;
  lbRender();
  lb.classList.add('open');
}
function lbStep(dir) {
  const v = lbViewer && viewerState[lbViewer];
  if (!v) return;
  const idx = v.slides.indexOf(v.current);
  const ni = Math.max(0, Math.min(v.slides.length - 1, idx + dir));
  if (ni === idx) return;
  setSlide(lbViewer, v.slides[ni]);
  lbRender();
}
document.getElementById('lbClose').addEventListener('click', () => lb.classList.remove('open'));
(function () {
  const p = document.getElementById('lbPrev'), nx = document.getElementById('lbNext');
  if (p) p.addEventListener('click', (e) => { e.stopPropagation(); lbStep(-1); });
  if (nx) nx.addEventListener('click', (e) => { e.stopPropagation(); lbStep(1); });
})();
lb.addEventListener('click', (e) => { if (e.target === lb) lb.classList.remove('open'); });
document.addEventListener('keydown', (e) => {
  if (!lb.classList.contains('open')) return;
  if (e.key === 'Escape') { lb.classList.remove('open'); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); lbStep(-1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); lbStep(1); }
});

/* =====================================================================
   Init: respect URL hash if it points at a known tab
   ===================================================================== */
const initial = (location.hash || '#overview').slice(1);
selectTab(TAB_IDS.includes(initial) ? initial : 'overview');
