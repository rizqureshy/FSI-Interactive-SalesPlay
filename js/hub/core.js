/* =====================================================================
   Hub core — trends data + all DOM interactions for the immersive hub.
   (The WebGL scene lives in experience.js; play opening in play-overlay.js.)
   ===================================================================== */
(function () {
  var reduced = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Market trends by subvertical (source: FSI_trends.pptx) ---------- */
  var TRENDS = {
    banking: {
      label: 'Banking',
      theme: 'red',
      items: [
        'FSIs are still investing in infrastructure modernization',
        'AI is moving from pilots into production',
        'Tightening regulations are driving infrastructure transformation',
        'Workloads are shifting to real-time processing and decisioning',
        'Cloud and VMware renewals are forcing new infrastructure architecture decisions',
        'Hybrid and multicloud are becoming the default architecture',
        'Data sovereignty and AI sovereignty are becoming strategic priorities',
        'Operational resilience requirements are rising',
        'Business continuity and disaster recovery are being modernized'
      ]
    },
    capmarkets: {
      label: 'Capital Markets',
      theme: 'blue',
      items: [
        'Workloads are shifting to real-time processing and decisioning',
        'FSIs are exploring DeFi through tokenization and digital assets',
        'AI is moving from pilots into production',
        'Real-time, critical financial workloads are driving demand for cross-border, low-latency infrastructure',
        'Demand for low-latency ecosystem connectivity is increasing',
        'Interconnection and ecosystem density are becoming strategic differentiators',
        'Tokenization has crossed from experimental to production (2025-2026)',
        'Private AI and controlled AI environments are emerging',
        'Network modernization is replacing legacy MPLS architectures'
      ]
    },
    payments: {
      label: 'Payments',
      theme: 'green',
      items: [
        'Payment providers are extending beyond their core business',
        'AI is moving from pilots into production',
        'Workloads are shifting to real-time processing and decisioning',
        'Hybrid and multicloud are becoming the default architecture',
        'API-first, platform-based financial services are growing',
        'Fintechs are scaling globally while meeting local compliance requirements',
        'Customer expectations for real-time experiences are rising',
        'Demand for multi-cloud and neocloud flexibility is growing',
        'Pressure is growing to productionize AI with measurable ROI'
      ]
    }
  };

  var listEl = document.getElementById('trendList');
  var nameEl = document.getElementById('trendSvName');
  var countEl = document.getElementById('trendCount');
  var segEl = document.getElementById('svSeg');
  var segInd = document.getElementById('segInd');

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderTrends(sv) {
    var data = TRENDS[sv];
    if (!data || !listEl) return;
    listEl.className = 'trend-list theme-' + data.theme + ' revealed';
    listEl.innerHTML = data.items.map(function (t, i) {
      return '<li class="trend-row" style="--i:' + i + '"><span class="trend-idx">' + (i + 1) +
             '</span><span class="trend-text">' + esc(t) + '</span></li>';
    }).join('');
    if (nameEl) nameEl.textContent = data.label;
    if (countEl) countEl.textContent = data.items.length + ' trends';
    if (segEl) {
      segEl.classList.remove('theme-red', 'theme-blue', 'theme-green');
      segEl.classList.add('theme-' + data.theme);
    }
  }

  function moveSegIndicator(btn) {
    if (!segInd || !btn) return;
    segInd.style.left = btn.offsetLeft + 'px';
    segInd.style.width = btn.offsetWidth + 'px';
  }

  var segBtns = document.querySelectorAll('#svSeg .seg-btn');
  segBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      segBtns.forEach(function (b) {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      moveSegIndicator(btn);
      renderTrends(btn.getAttribute('data-sv'));
    });
  });

  renderTrends('banking');
  function initSeg() { moveSegIndicator(document.querySelector('#svSeg .seg-btn.active')); }
  window.addEventListener('load', initSeg);
  window.addEventListener('resize', initSeg);
  initSeg();

  /* ---------- Smooth-scroll triggers (topbar links, dots, hero CTAs) ---------- */
  document.querySelectorAll('[data-scroll]').forEach(function (el) {
    el.addEventListener('click', function () {
      var target = document.getElementById(el.getAttribute('data-scroll'));
      if (target) target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* ---------- Topbar condenses on scroll ---------- */
  var topbar = document.getElementById('topbar');
  function onScrollBar() {
    if (topbar) topbar.classList.toggle('scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScrollBar, { passive: true });
  onScrollBar();

  /* ---------- Scroll-spy for section dots ---------- */
  var dots = Array.prototype.slice.call(document.querySelectorAll('.dot'));
  var sections = dots.map(function (d) { return document.getElementById(d.getAttribute('data-scroll')); });
  function spy() {
    var mid = window.scrollY + window.innerHeight * 0.45;
    var idx = 0;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i] && sections[i].offsetTop <= mid) idx = i;
    }
    dots.forEach(function (d, i) { d.classList.toggle('active', i === idx); });
  }
  window.addEventListener('scroll', spy, { passive: true });
  spy();

  /* ---------- Reveal-on-scroll ---------- */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('revealed');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('revealed'); });
  }

  /* ---------- Animated stat counters ---------- */
  function animateCount(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduced) { el.textContent = target + suffix; return; }
    var t0 = null, DUR = 1400;
    function tick(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / DUR);
      p = 1 - Math.pow(1 - p, 3); // ease-out cubic
      el.textContent = Math.round(target * p) + (p === 1 ? suffix : '');
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  var counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          animateCount(en.target);
          cio.unobserve(en.target);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(animateCount);
  }

  /* ---------- 3D tilt + glare tracking on play cards ---------- */
  var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  if (fine && !reduced) {
    document.querySelectorAll('.play-card').forEach(function (card) {
      var raf = 0;
      card.addEventListener('pointermove', function (e) {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          var r = card.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width;
          var py = (e.clientY - r.top) / r.height;
          card.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
          card.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
          var rx = (0.5 - py) * 8;
          var ry = (px - 0.5) * 10;
          card.style.transform =
            'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px)';
        });
      });
      card.addEventListener('pointerleave', function () {
        card.style.transition = 'transform .6s cubic-bezier(.22,.9,.24,1), border-color .35s ease, box-shadow .45s ease';
        card.style.transform = '';
        setTimeout(function () { card.style.transition = ''; }, 620);
      });
    });
  }

  /* ---------- Cursor glow follows the pointer ---------- */
  var glow = document.getElementById('cursorGlow');
  if (glow && fine && !reduced) {
    document.body.classList.add('has-pointer');
    var gx = innerWidth / 2, gy = innerHeight / 2, cx = gx, cy = gy, gRun = false;
    window.addEventListener('pointermove', function (e) {
      gx = e.clientX; gy = e.clientY;
      if (!gRun) { gRun = true; requestAnimationFrame(glowTick); }
    }, { passive: true });
    function glowTick() {
      cx += (gx - cx) * 0.12;
      cy += (gy - cy) * 0.12;
      glow.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)';
      if (Math.abs(gx - cx) > 0.4 || Math.abs(gy - cy) > 0.4) requestAnimationFrame(glowTick);
      else gRun = false;
    }
  }
})();
