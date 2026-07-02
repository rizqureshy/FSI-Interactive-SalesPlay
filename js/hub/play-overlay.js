/* =====================================================================
   Iframe overlay — FALLBACK ONLY. The play engine (play-engine.js)
   renders playbooks natively inside the hub; it calls FSIOverlay.open()
   only when it cannot fetch the play files (e.g. opened via file://).
   ===================================================================== */
(function () {
  var overlay = document.getElementById('playOverlay');
  var frame   = document.getElementById('poFrame');
  var titleEl = document.getElementById('poTitle');
  var NAMES = {"net":"FSI sales play 1 · Interconnecting a network foundation","hybrid":"FSI sales play 2 · Building scalable hybrid infrastructure","eco":"FSI sales play 3 · Leveraging financial ecosystem at scale","sov":"FSI sales play 4 · Ensuring sovereignty & resilience for financial services","ai":"FSI sales play 5 · Building scalable AI infrastructure"};
  var FILES = {"net":"plays/play-net.html","hybrid":"plays/play-hybrid.html","eco":"plays/play-eco.html","sov":"plays/play-sov.html","ai":"plays/play-ai.html"};

  function openPlay(key) {
    var src = FILES[key];
    if (!src || !overlay) return;
    titleEl.textContent = NAMES[key] || '';
    frame.removeAttribute('srcdoc');
    overlay.classList.add('loading');
    frame.src = src;
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closePlay() {
    if (!overlay) return;
    overlay.classList.remove('open');
    overlay.classList.remove('loading');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    setTimeout(function () {
      if (!overlay.classList.contains('open')) frame.src = 'about:blank';
    }, 800);
  }

  if (frame) frame.addEventListener('load', function () { overlay.classList.remove('loading'); });

  document.addEventListener('click', function (e) {
    var back = e.target.closest ? e.target.closest('#poBack, #poClose') : null;
    if (back) { e.preventDefault(); closePlay(); }
  });

  window.addEventListener('message', function (e) { if (e.data === 'combined:back') closePlay(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay && overlay.classList.contains('open')) closePlay();
  });

  window.FSIOverlay = { open: openPlay, close: closePlay };
})();
