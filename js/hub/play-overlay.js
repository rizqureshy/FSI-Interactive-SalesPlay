
  (function () {
    var overlay = document.getElementById('playOverlay');
    var frame   = document.getElementById('poFrame');
    var titleEl = document.getElementById('poTitle');
    var NAMES = {"net":"FSI sales play 1 \u00b7 Interconnecting a network foundation","hybrid":"FSI sales play 2 \u00b7 Building scalable hybrid infrastructure","eco":"FSI sales play 3 \u00b7 Leveraging financial ecosystem at scale","sov":"FSI sales play 4 \u00b7 Ensuring sovereignty & resilience for financial services","ai":"FSI sales play 5 \u00b7 Building scalable AI infrastructure"};
    var FILES = {"net":"plays/play-net.html","hybrid":"plays/play-hybrid.html","eco":"plays/play-eco.html","sov":"plays/play-sov.html","ai":"plays/play-ai.html"};

    function openPlay(key) {
      var src = FILES[key];
      if (!src) { alert('Could not load this playbook (' + key + ').'); return; }
      titleEl.textContent = NAMES[key] || '';
      frame.removeAttribute('srcdoc');
      frame.src = src;
      overlay.classList.add('open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }
    function closePlay() {
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
      frame.src = 'about:blank';
      document.body.style.overflow = '';
    }

    // Capture phase so we intercept the hub's play cards (incl. the AI card's
    // own click handler) before any other listener runs.
    document.addEventListener('click', function (e) {
      var trig = e.target.closest ? e.target.closest('[data-play]') : null;
      if (trig) { e.preventDefault(); e.stopPropagation(); openPlay(trig.getAttribute('data-play')); return; }
      var back = e.target.closest ? e.target.closest('#poBack, #poClose') : null;
      if (back) { e.preventDefault(); closePlay(); }
    }, true);

    window.addEventListener('message', function (e) { if (e.data === 'combined:back') closePlay(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.classList.contains('open')) closePlay();
    });
  })();
