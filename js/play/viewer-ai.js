
/* =====================================================================
   Slide titles - rendered as captions and used for the lightbox alt-text.
   ===================================================================== */
const SLIDE_TITLES = {
  7: "Play-at-a-Glance (1/2): What changed - pain points and business outcomes",
  8: "Play-at-a-Glance (2/2): Solutions to position and Equinix differentiation",
  9: "Why is this hard today?",
  11: "Sales play progression: Who to engage and what each level must achieve",
  12: "Key messages to land and information to capture from a successful conversation",
  15: "Building scalable AI infrastructure",
  16: "FinTech / Digital natives: Five goals scaling AI from pilots to production",
  17: "FinTech / Digital natives: IT infrastructure shift required",
  18: "FinTech / Digital natives: Common pitfalls using existing IT infra",
  19: "Payments: Five goals scaling AI from pilots to production",
  20: "Payments: IT infrastructure shift for real-time transaction ecosystems",
  21: "Payments: Common pitfalls using existing IT infra",
  22: "Capital markets: Five goals scaling AI from pilots to production",
  23: "Capital markets: IT infrastructure shift required",
  24: "Capital markets: Common pitfalls using existing IT infra",
  25: "Banking: Five goals scaling AI from pilots to production",
  26: "Banking: IT infrastructure shift required",
  27: "Banking: Common pitfalls using existing IT infra",
  28: "How Equinix helps deliver regulated AI at scale",
  29: "Equinix has four solutions to help you avoid the pitfalls and reach your AI goals",
  30: "1. Make your network AI-ready for real-time AI with lower TTFT and audit risk",
  31: "1. Build AI-grade distributed hubs as an extension of your platform",
  32: "2. Vendor-neutral data strategy for flexibility and lower costs",
  33: "2. Control AI data costs while preserving cloud / model optionality",
  34: "3. Multi-jurisdiction metro-edge with low latency and sovereign control",
  35: "4. AI factory for governed, cost-predictable scale",
  36: "4. Choose the AI factory design that fits your workload profile",
  37: "4. Why leading firms choose Equinix for AI CoE",
  38: "Equinix can customize solutions based on the AI workloads you run",
  39: "Example: >40% savings on AI for a Q&A chatbot vs cloud",
  40: "Equinix has delivered measurable AI outcomes before",
  41: "Take the next step",
  43: "From AI Pilots to Production: the CIO Infrastructure Mandate",
  44: "Architecture blueprint for regulated AI at scale",
  45: "Why Equinix is differentiated",
  46: "Leave-behind close-out",
  48: "AI-grade Network: Large online retailer",
  49: "Flexible AI data strategy: Zetaris",
  50: "Metro-edge inference: Global Healthcare",
  51: "AI factory: Block",
  53: "Conversation starters: top-of-mind Agentic AI domains",
  54: "Typical deal flow, key personas, and digital-native nuances",
  55: "Sales play progression: Buying triggers to initiate an L1 and artefacts",
  56: "Sales play progression: Exploratory questions and exit criteria for L2/L3",
  57: "Sales play customization: Digital natives vs large established FSI",
  59: "Fintechs and large established players: range of financial AI use cases",
  60: "Each AI workload has sharply different requirements",
  61: "Equinix is best suited for latency-sensitive, capacity-intensive workloads",
  62: "Real-time payment AI: fast, trusted decisions across the ecosystem",
  63: "Capital markets AI: speed, proximity, and reliable venue access",
  64: "Banking AI: governed access to sensitive customer / risk data",
  65: "Reference architecture across Equinix AI Solutions",
  78: "Equinix is best positioned to deliver your AI infra-related business outcomes"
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
  el.querySelector('[data-role=img]').addEventListener('click', () => openLightbox(viewerState[id].current));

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
