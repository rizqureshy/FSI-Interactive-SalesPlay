
/* =====================================================================
   v6 extras:
   - Customer-reference popup (image-only)
   - Inline iframe embed activation (with font-scaling overrides)
   - Scroll-anchor for Play-at-a-glance
   - Solution-tile slide jump in Discovery
   - Static slide hydration for single-slide cards
   - Industry-aware Discovery viewer (dropdown swaps slide list)
   ===================================================================== */
(function () {
  const CASE_STUDIES = {
    banking: {"label": "Banking network modernization", "slide": 41, "tagline": "Global bank - hybrid network modernization across cloud and colocation"},
    payments: {"label": "Payments player network modernization", "slide": 42, "tagline": "Payments player - 80% faster payment processing than the industry average"},
    insurance: {"label": "Insurance multi-cloud modernization", "slide": 43, "tagline": "EMEA insurer - multi-cloud modernization across 20+ locations, shifting CAPEX to OPEX"}
  };
  const INDUSTRY_SLIDES = {"banking":[14,15,16,17,27,28,29,30,31,32,33],"capmkts":[14,18,19,20,27,28,29,30,31,32,33],"payments":[14,21,22,23,27,28,29,30,31,32,33],"fintech":[14,24,25,26,27,28,29,30,31,32,33]};

  // 1. Hydrate every <img data-static-slide="N"> with the corresponding image.
  document.querySelectorAll('img[data-static-slide]').forEach(img => {
    const n = img.dataset.staticSlide;
    if (typeof SLIDES !== 'undefined' && SLIDES[n]) {
      img.src = SLIDES[n];
    }
  });

  // 2. Inline iframe embeds (objection handling + competitive battlecard).
  //    Inject a small style block right before </head> so the embedded HTML
  //    fits the playbook context.
  document.querySelectorAll('iframe[data-embed-inline]').forEach(frame => {
    const key = frame.dataset.embedInline;
    const tool = (window.TOOL_FILES || {})[key];
    if (!tool || !tool.embedSrc) return;
    // Auto-size the iframe to its content so the embed never shows its own
    // scrollbar (only the playbook page scrolls). Re-fit on load, after layout
    // settles, on expand/collapse clicks, and via ResizeObserver.
    frame.setAttribute('scrolling', 'no');
    frame.addEventListener('load', () => {
      let doc;
      try { doc = frame.contentDocument || frame.contentWindow.document; } catch (e) { return; }
      const fit = () => {
        try {
          const h = Math.max(
            doc.documentElement.scrollHeight,
            doc.body ? doc.body.scrollHeight : 0
          );
          if (h > 0) frame.style.height = (h + 2) + 'px';
        } catch (e) {}
      };
      fit();
      setTimeout(fit, 120);
      setTimeout(fit, 450);
      try {
        const RO = frame.contentWindow.ResizeObserver || window.ResizeObserver;
        if (RO && doc.body) {
          const ro = new RO(() => fit());
          ro.observe(doc.documentElement);
          ro.observe(doc.body);
        }
        doc.addEventListener('click', () => { setTimeout(fit, 80); setTimeout(fit, 320); });
        if (frame.contentWindow) frame.contentWindow.addEventListener('resize', fit);
      } catch (e) {}
    });
    frame.src = tool.embedSrc;
  });

  // 3. Scroll-anchor click handlers (Play-at-a-glance tile).
  document.querySelectorAll('[data-go-anchor]').forEach(el => {
    el.addEventListener('click', () => {
      const target = document.getElementById(el.dataset.goAnchor);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // 3b. Solution tiles in Discovery deck jump the L1 viewer to a specific slide.
  document.querySelectorAll('[data-slide-jump]').forEach(el => {
    el.addEventListener('click', () => {
      const n = parseInt(el.dataset.slideJump, 10);
      if (!isNaN(n) && typeof setSlide === 'function') setSlide('l1', n);
      const viewer = document.querySelector('.viewer[data-viewer="l1"]');
      if (viewer) viewer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // 4. Customer reference popup - image only
  const refPopup = document.getElementById('refPopup');
  const refTitle = document.getElementById('refTitle');
  const refSub = document.getElementById('refSub');
  const refImg = document.getElementById('refImg');
  const refClose = document.getElementById('refClose');

  function openRef(key) {
    const c = CASE_STUDIES[key];
    if (!c) return;
    refTitle.textContent = c.label;
    refSub.textContent = c.tagline;
    refImg.src = (typeof SLIDES !== 'undefined' && SLIDES[c.slide]) ? SLIDES[c.slide] : '';
    refImg.alt = c.label + ' - ' + c.tagline;
    refPopup.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeRef() {
    refPopup.classList.remove('open');
    document.body.style.overflow = '';
  }
  document.querySelectorAll('[data-ref]').forEach(b => {
    if (!b.classList.contains('coming-soon')) {
      b.addEventListener('click', () => openRef(b.dataset.ref));
    }
  });
  if (refClose) refClose.addEventListener('click', closeRef);
  if (refPopup) refPopup.addEventListener('click', e => { if (e.target === refPopup) closeRef(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && refPopup && refPopup.classList.contains('open')) closeRef();
  });

  // 5. Industry dropdown - swap the L1 (Discovery) viewer's slide list.
  const industrySelect = document.getElementById('industrySelect');
  if (industrySelect && typeof setViewerSlides === 'function') {
    industrySelect.addEventListener('change', () => {
      const list = INDUSTRY_SLIDES[industrySelect.value];
      if (list && list.length) setViewerSlides('l1', list);
    });
  }

  // 6. v10 ribbon: horizontal-scroll journey with auto-center on click.
  //    Overview is pinned (outside the scroller). Clicking any journey item
  //    smoothly scrolls the track so that item is centered. Arrow buttons and
  //    vertical mouse-wheel also scroll the track horizontally.
  const scroller = document.getElementById('ribbonScroll');
  if (scroller) {
    const arrowL = document.getElementById('ribbonArrowL');
    const arrowR = document.getElementById('ribbonArrowR');

    function centerPill(pill) {
      if (!pill) return;
      const sRect = scroller.getBoundingClientRect();
      const pRect = pill.getBoundingClientRect();
      const delta = (pRect.left + pRect.width / 2) - (sRect.left + sRect.width / 2);
      scroller.scrollBy({ left: delta, behavior: 'smooth' });
    }

    function updateArrows() {
      const overflowing = scroller.scrollWidth > scroller.clientWidth + 2;
      const max = scroller.scrollWidth - scroller.clientWidth - 1;
      if (arrowL) {
        arrowL.style.display = overflowing ? '' : 'none';
        arrowL.classList.toggle('disabled', scroller.scrollLeft <= 0);
      }
      if (arrowR) {
        arrowR.style.display = overflowing ? '' : 'none';
        arrowR.classList.toggle('disabled', scroller.scrollLeft >= max);
      }
    }

    // Center whichever journey item is clicked.
    scroller.querySelectorAll('.ribbon-pill').forEach(pill => {
      pill.addEventListener('click', () => centerPill(pill));
    });

    // Overview tiles (data-go) that jump to a tab should also center its pill.
    document.querySelectorAll('[data-go]').forEach(el => {
      el.addEventListener('click', () => {
        const pill = scroller.querySelector('.ribbon-pill[data-tab="' + el.dataset.go + '"]');
        if (pill) setTimeout(() => centerPill(pill), 80);
      });
    });

    // Arrow buttons page the track left/right.
    if (arrowL) arrowL.addEventListener('click', () => scroller.scrollBy({ left: -scroller.clientWidth * 0.7, behavior: 'smooth' }));
    if (arrowR) arrowR.addEventListener('click', () => scroller.scrollBy({ left: scroller.clientWidth * 0.7, behavior: 'smooth' }));

    // Translate vertical wheel into horizontal scroll while hovering the track.
    scroller.addEventListener('wheel', (e) => {
      if (scroller.scrollWidth <= scroller.clientWidth) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        scroller.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }, { passive: false });

    scroller.addEventListener('scroll', updateArrows, { passive: true });
    window.addEventListener('resize', updateArrows);
    window.addEventListener('load', () => {
      updateArrows();
      const active = scroller.querySelector('.ribbon-pill.active');
      if (active) centerPill(active);
    });
    updateArrows();
  }
})();
