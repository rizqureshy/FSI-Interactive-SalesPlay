/* =====================================================================
   Play overlay — opens each playbook in a full-screen iframe with a
   circular clip-path reveal that expands from the clicked card.
   ===================================================================== */
(function () {
  var overlay = document.getElementById('playOverlay');
  var frame   = document.getElementById('poFrame');
  var titleEl = document.getElementById('poTitle');
  var NAMES = {"net":"FSI sales play 1 · Interconnecting a network foundation","hybrid":"FSI sales play 2 · Building scalable hybrid infrastructure","eco":"FSI sales play 3 · Leveraging financial ecosystem at scale","sov":"FSI sales play 4 · Ensuring sovereignty & resilience for financial services","ai":"FSI sales play 5 · Building scalable AI infrastructure"};
  var FILES = {"net":"plays/play-net.html","hybrid":"plays/play-hybrid.html","eco":"plays/play-eco.html","sov":"plays/play-sov.html","ai":"plays/play-ai.html"};

  function openPlay(key, ev) {
    var src = FILES[key];
    if (!src) { alert('Could not load this playbook (' + key + ').'); return; }
    // Anchor the circular reveal on the click position (falls back to center).
    var cx = '50%', cy = '50%';
    if (ev && typeof ev.clientX === 'number' && (ev.clientX || ev.clientY)) {
      cx = ev.clientX + 'px';
      cy = ev.clientY + 'px';
    }
    overlay.style.setProperty('--cx', cx);
    overlay.style.setProperty('--cy', cy);
    titleEl.textContent = NAMES[key] || '';
    frame.removeAttribute('srcdoc');
    overlay.classList.add('loading');
    frame.src = src;
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closePlay() {
    overlay.classList.remove('open');
    overlay.classList.remove('loading');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    // Blank the iframe once the closing animation has finished.
    setTimeout(function () {
      if (!overlay.classList.contains('open')) frame.src = 'about:blank';
    }, 800);
  }

  frame.addEventListener('load', function () {
    overlay.classList.remove('loading');
  });

  // Capture phase so we intercept the hub's play cards before any other listener.
  document.addEventListener('click', function (e) {
    var trig = e.target.closest ? e.target.closest('[data-play]') : null;
    if (trig) {
      // Respect new-tab/window modifier clicks; the cards carry real hrefs.
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      openPlay(trig.getAttribute('data-play'), e);
      return;
    }
    var back = e.target.closest ? e.target.closest('#poBack, #poClose') : null;
    if (back) { e.preventDefault(); closePlay(); }
  }, true);

  window.addEventListener('message', function (e) { if (e.data === 'combined:back') closePlay(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closePlay();
  });
})();
