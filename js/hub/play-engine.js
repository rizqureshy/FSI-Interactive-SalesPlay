/* =====================================================================
   Play engine — renders each playbook NATIVELY inside the hub experience.

   No iframe page-loads: the engine fetches the playbook's own HTML + JS
   (plays/play-X.html and its js/play/*.js files remain the single source
   of truth), decomposes them at runtime — content sections, ribbon tabs,
   slide map, slide titles, tool files, download configs, case studies,
   industry lists — and re-renders everything inside the dark immersive
   shell (#playView) with the WebGL globe still alive behind it.

   Feature parity with the standalone pages: tab ribbon (scroll, arrows,
   wheel, auto-center), slide viewers (thumbs, captions, keyboard),
   lightbox, industry-aware pitch deck, solution-tile slide jumps,
   customer-reference popups, inline tool embeds with auto-sizing, tool
   modal, ROI notice, per-tab .pptx subset downloads and full-deck
   download. Deep-linkable via #play/<key>/<tab> with browser-back
   support. Falls back to the iframe overlay if fetch is unavailable
   (e.g. file://).
   ===================================================================== */
(function () {
  'use strict';

  var ROOT = document.getElementById('playView');
  if (!ROOT) return;

  var META = {
    net:    { letter: 'A', num: '01', accent: '#ff5d64' },
    hybrid: { letter: 'B', num: '02', accent: '#38d9ff' },
    eco:    { letter: 'C', num: '03', accent: '#2ede8d' },
    sov:    { letter: 'D', num: '04', accent: '#ffc24d' },
    ai:     { letter: 'E', num: '05', accent: '#b785ff' }
  };
  var FILES = {
    net: 'plays/play-net.html', hybrid: 'plays/play-hybrid.html',
    eco: 'plays/play-eco.html', sov: 'plays/play-sov.html',
    ai: 'plays/play-ai.html'
  };

  var cache = {};        // key -> decomposed play data
  var current = null;    // key of the open play
  var play = null;       // data of the open play
  var viewers = {};      // viewerId -> { slides:[], current:n }
  var openedViaHash = false;

  /* =================================================================
     Decomposition: fetch + extract everything from the play's own files
     ================================================================= */
  function rewriteUrl(u) {
    if (!u) return u;
    if (u.indexOf('../') === 0) return u.slice(3);
    if (u.indexOf('tools/') === 0) return 'plays/' + u;
    return u;
  }

  function rewriteTree(rootEl) {
    ['src', 'href'].forEach(function (attr) {
      rootEl.querySelectorAll('[' + attr + ']').forEach(function (el) {
        var v = el.getAttribute(attr);
        if (v && (v.indexOf('../') === 0 || v.indexOf('tools/') === 0)) {
          el.setAttribute(attr, rewriteUrl(v));
        }
      });
    });
  }

  // Extract the LAST `NAME = {...};` object literal from trusted repo JS.
  // (Last wins: the AI play loads both extras.js and extras-2-ai.js, and
  // the later file's CASE_STUDIES / INDUSTRY_SLIDES are the ones in force.)
  function lastObj(js, name) {
    var re = new RegExp('\\b' + name + '\\s*=\\s*(\\{[\\s\\S]*?\\});', 'g');
    var m, last = null;
    while ((m = re.exec(js))) last = m[1];
    if (!last) return null;
    try { return (new Function('return (' + last + ')'))(); }
    catch (e) { return null; }
  }
  function lastStr(js, name) {
    var re = new RegExp('\\b' + name + '\\s*=\\s*[\'"]([^\'"]*)[\'"]', 'g');
    var m, last = null;
    while ((m = re.exec(js))) last = m[1];
    return last;
  }
  function roiNoticeFrom(js) {
    var re = /showAlertPopup\(\s*['"]([^'"]+)['"],\s*['"]([^'"]+)['"]/g;
    var m, last = null;
    while ((m = re.exec(js))) last = { title: m[1], body: m[2] };
    return last;
  }

  function loadPlay(key) {
    if (cache[key]) return Promise.resolve(cache[key]);
    if (cache[key + ':p']) return cache[key + ':p'];
    var p = fetch(FILES[key]).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');

      var slidesEl = doc.getElementById('slidesData');
      var slides = slidesEl ? JSON.parse(slidesEl.textContent) : {};
      Object.keys(slides).forEach(function (k) { slides[k] = rewriteUrl(slides[k]); });

      var toolFiles = null;
      doc.querySelectorAll('script:not([src])').forEach(function (s) {
        var o = lastObj(s.textContent, 'window\\.TOOL_FILES');
        if (o) toolFiles = o;
      });
      if (toolFiles) {
        Object.keys(toolFiles).forEach(function (k) {
          toolFiles[k].src = rewriteUrl(toolFiles[k].src);
          if (toolFiles[k].embedSrc) toolFiles[k].embedSrc = rewriteUrl(toolFiles[k].embedSrc);
        });
      }

      var pills = [];
      doc.querySelectorAll('.nav-pill[data-tab]').forEach(function (pl) {
        var side = /ribbon-pill-customer/.test(pl.className) ? 'customer'
          : /ribbon-pill-home/.test(pl.className) ? 'home' : 'seller';
        var iconEl = pl.querySelector('.rp-icon');
        var labelEl = pl.querySelector('.rp-label');
        pills.push({
          tab: pl.getAttribute('data-tab'),
          side: side,
          icon: iconEl ? iconEl.innerHTML : '',
          label: labelEl ? labelEl.textContent : pl.getAttribute('data-tab')
        });
      });

      var h1 = doc.querySelector('.titles h1');
      var kicker = doc.querySelector('.titles .play-kicker');
      var main = doc.querySelector('main');
      if (main) rewriteTree(main);

      var jsUrls = [];
      doc.querySelectorAll('script[src]').forEach(function (s) {
        var src = s.getAttribute('src') || '';
        if (/js\/play\//.test(src) && !/(motion|back|tool-modal)\.js/.test(src)) {
          jsUrls.push(rewriteUrl(src));
        }
      });

      return Promise.all(jsUrls.map(function (u) {
        return fetch(u).then(function (r) { return r.ok ? r.text() : ''; }, function () { return ''; });
      })).then(function (parts) {
        var js = parts.join('\n');
        var data = {
          key: key,
          title: h1 ? h1.textContent.trim() : (doc.title || ''),
          kicker: kicker ? kicker.textContent.trim() : 'GVA FSI Knowledge Spine',
          pills: pills,
          slides: slides,
          toolFiles: toolFiles || {},
          mainHTML: main ? main.innerHTML : '',
          titles: lastObj(js, 'SLIDE_TITLES') || {},
          caseStudies: lastObj(js, 'CASE_STUDIES') || {},
          industrySlides: lastObj(js, 'INDUSTRY_SLIDES'),
          tabSlides: lastObj(js, 'TAB_SLIDES') || {},
          industryMap: lastObj(js, 'INDUSTRY_MAP') || {},
          sol: lastObj(js, 'SOL'),
          fullName: lastStr(js, 'FULL_NAME') || '',
          deckShort: lastStr(js, 'DECK_SHORT') || '',
          pptxUrl: rewriteUrl(lastStr(js, 'PPTX_URL') || ''),
          roiNotice: roiNoticeFrom(js) ||
            { title: 'Value calculator', body: 'Please contact the Equinix owner of the calculator for access.' },
          _bytes: null
        };
        cache[key] = data;
        delete cache[key + ':p'];
        return data;
      });
    });
    cache[key + ':p'] = p;
    p['catch'](function () { delete cache[key + ':p']; });
    return p;
  }

  /* =================================================================
     Shell rendering
     ================================================================= */
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function shellHTML(data) {
    var m = META[data.key];
    var pillsHTML = data.pills.map(function (p) {
      return '<button type="button" class="pv-pill pv-pill-' + p.side + (p.tab === 'overview' ? ' active' : '') +
        '" data-tab="' + esc(p.tab) + '">' +
        '<span class="pv-pill-icon" aria-hidden="true">' + p.icon + '</span>' +
        '<span class="pv-pill-label">' + esc(p.label) + '</span></button>';
    }).join('');

    return '' +
      '<div class="pv-chrome">' +
      '  <div class="pv-topbar">' +
      '    <button type="button" class="pv-back" id="pvBack">&#8592; Hub</button>' +
      '    <span class="pv-letter">' + m.letter + '</span>' +
      '    <div class="pv-titles">' +
      '      <div class="pv-kicker">' + esc(data.kicker) + ' &middot; FSI sales play ' + m.num + '</div>' +
      '      <div class="pv-title">' + esc(data.title) + '</div>' +
      '    </div>' +
      '    <button type="button" class="pv-dl-full" id="pvDlFull">' +
      '      <svg viewBox="0 0 24 24"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>' +
      '      <span>Full playbook (.pptx)</span></button>' +
      '    <button type="button" class="pv-close" id="pvClose" aria-label="Close playbook">&#10005;</button>' +
      '  </div>' +
      '  <div class="pv-ribbon">' +
      '    <button type="button" class="pv-rarrow pv-rarrow-l" id="pvArrowL" aria-label="Scroll tabs left"><svg viewBox="0 0 24 24"><polyline points="15 6 9 12 15 18"/></svg></button>' +
      '    <div class="pv-ribbon-scroll" id="pvRibbonScroll">' + pillsHTML + '</div>' +
      '    <button type="button" class="pv-rarrow pv-rarrow-r" id="pvArrowR" aria-label="Scroll tabs right"><svg viewBox="0 0 24 24"><polyline points="9 6 15 12 9 18"/></svg></button>' +
      '    <div class="pv-legend" aria-hidden="true"><span class="pv-l-cust">Customer-facing</span><span class="pv-l-sell">Seller-facing</span></div>' +
      '  </div>' +
      '</div>' +
      '<div class="pv-body" id="pvBody"><div class="pv-main">' + data.mainHTML + '</div></div>' +

      '<div class="pv-lb" id="pvLb" role="dialog" aria-modal="true">' +
      '  <button class="pv-lb-arrow pv-lb-prev" id="pvLbPrev" type="button" aria-label="Previous slide">&lsaquo;</button>' +
      '  <img id="pvLbImg" alt="">' +
      '  <button class="pv-lb-arrow pv-lb-next" id="pvLbNext" type="button" aria-label="Next slide">&rsaquo;</button>' +
      '  <button class="pv-lb-close" id="pvLbClose" type="button" aria-label="Close">&times;</button>' +
      '</div>' +

      '<div class="pv-pop" id="pvRef" role="dialog" aria-modal="true">' +
      '  <div class="pv-pop-card pv-ref-card">' +
      '    <div class="pv-pop-bar"><h3 id="pvRefTitle"></h3><span class="pv-pop-sub" id="pvRefSub"></span>' +
      '    <button class="pv-pop-close" id="pvRefClose" type="button" aria-label="Close">&times;</button></div>' +
      '    <div class="pv-pop-body"><img id="pvRefImg" alt=""></div>' +
      '  </div>' +
      '</div>' +

      '<div class="pv-pop" id="pvAlert" role="dialog" aria-modal="true">' +
      '  <div class="pv-pop-card pv-alert-card">' +
      '    <h3 id="pvAlertTitle">Notice</h3><p id="pvAlertBody"></p>' +
      '    <button id="pvAlertClose" type="button" class="pv-alert-ok">OK</button>' +
      '  </div>' +
      '</div>' +

      '<div class="pv-tool" id="pvTool" role="dialog" aria-modal="true">' +
      '  <div class="pv-tool-bar"><div class="pv-tool-title"><span id="pvToolName">Tool</span><span class="pv-tool-sub">Interactive tool</span></div>' +
      '  <a class="pv-tool-new" id="pvToolNew" href="#" target="_blank" rel="noopener">Open in new tab &rarr;</a>' +
      '  <button class="pv-pop-close" id="pvToolClose" type="button" aria-label="Close">&times;</button></div>' +
      '  <div class="pv-tool-frame"><iframe id="pvToolFrame" title="Embedded interactive tool"></iframe></div>' +
      '</div>';
  }

  function skeletonHTML(key) {
    var m = META[key];
    return '<div class="pv-skel">' +
      '<span class="pv-letter pv-skel-letter">' + m.letter + '</span>' +
      '<div class="pv-skel-title">Decomposing playbook&hellip;</div>' +
      '<div class="pv-skel-bars"><span></span><span></span><span></span></div>' +
      '</div>';
  }

  /* =================================================================
     Viewers (feature parity with viewer-*.js)
     ================================================================= */
  function parseSlideList(el) {
    if (el.dataset.slides) {
      return el.dataset.slides.split(',').map(function (s) { return parseInt(s, 10); })
        .filter(function (n) { return !isNaN(n); });
    }
    if (el.dataset.range) {
      var ab = el.dataset.range.split('-').map(Number);
      var arr = [];
      for (var n = ab[0]; n <= ab[1]; n++) arr.push(n);
      return arr;
    }
    return [];
  }

  function buildViewer(el) {
    var id = el.dataset.viewer;
    var list = parseSlideList(el);
    if (!list.length) return;
    viewers[id] = { slides: list.slice(), current: list[0] };

    el.innerHTML =
      '<div class="viewer-head"><span class="vh-title" data-role="vh-title"></span><span class="vh-count" data-role="count"></span></div>' +
      '<div class="viewer-stage">' +
      '  <button class="viewer-arrow prev" data-role="prev" aria-label="Previous slide">&lsaquo;</button>' +
      '  <img data-role="img" alt="" loading="lazy">' +
      '  <button class="viewer-arrow next" data-role="next" aria-label="Next slide">&rsaquo;</button>' +
      '</div>' +
      '<div class="viewer-caption"><span class="num" data-role="num"></span><span class="title" data-role="title"></span></div>' +
      '<div class="viewer-thumbs" data-role="thumbs"></div>';

    el.querySelector('[data-role=prev]').addEventListener('click', function () { stepViewer(id, -1); });
    el.querySelector('[data-role=next]').addEventListener('click', function () { stepViewer(id, +1); });
    el.querySelector('[data-role=img]').addEventListener('click', function () { openLightbox(id); });

    renderThumbs(el, id);
    setSlide(id, list[0]);
  }

  function renderThumbs(el, id) {
    var thumbs = el.querySelector('[data-role=thumbs]');
    thumbs.innerHTML = '';
    viewers[id].slides.forEach(function (n) {
      var t = document.createElement('button');
      t.type = 'button';
      t.className = 'viewer-thumb';
      t.dataset.slide = n;
      t.innerHTML = '<span class="tnum">' + n + '</span><img src="' + (play.slides[n] || '') + '" alt="Slide ' + n + '" loading="lazy">';
      t.addEventListener('click', function () { setSlide(id, n); });
      thumbs.appendChild(t);
    });
  }

  function setSlide(viewerId, n) {
    var v = viewers[viewerId];
    if (!v) return;
    var idx = v.slides.indexOf(n);
    if (idx === -1) { // clamp to nearest available slide number
      var best = 0, bd = Math.abs(v.slides[0] - n);
      for (var i = 1; i < v.slides.length; i++) {
        var d = Math.abs(v.slides[i] - n);
        if (d < bd) { best = i; bd = d; }
      }
      idx = best; n = v.slides[idx];
    }
    v.current = n;
    var root = ROOT.querySelector('.viewer[data-viewer="' + viewerId + '"]');
    if (!root) return;
    var img = root.querySelector('[data-role=img]');
    img.src = play.slides[n] || '';
    img.alt = 'Slide ' + n + ' - ' + (play.titles[n] || '');
    var total = v.slides.length;
    root.querySelector('[data-role=vh-title]').textContent = total > 1
      ? 'Slide ' + v.slides[0] + ' - ' + v.slides[total - 1] : 'Slide ' + v.slides[0];
    root.querySelector('[data-role=count]').textContent = 'Slide ' + (idx + 1) + ' of ' + total;
    root.querySelector('[data-role=num]').textContent = 'Slide ' + n;
    root.querySelector('[data-role=title]').textContent = play.titles[n] || '';
    root.querySelector('[data-role=prev]').disabled = (idx === 0);
    root.querySelector('[data-role=next]').disabled = (idx === total - 1);
    root.querySelectorAll('.viewer-thumb').forEach(function (t) {
      var active = +t.dataset.slide === n;
      t.classList.toggle('active', active);
      if (active) t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    });
  }

  function stepViewer(viewerId, dir) {
    var v = viewers[viewerId];
    if (!v) return;
    var idx = v.slides.indexOf(v.current);
    setSlide(viewerId, v.slides[Math.max(0, Math.min(v.slides.length - 1, idx + dir))]);
  }

  function setViewerSlides(viewerId, list) {
    var v = viewers[viewerId];
    if (!v) return;
    v.slides = list.slice();
    v.current = list[0];
    var root = ROOT.querySelector('.viewer[data-viewer="' + viewerId + '"]');
    if (!root) return;
    renderThumbs(root, viewerId);
    setSlide(viewerId, list[0]);
  }

  /* =================================================================
     Lightbox
     ================================================================= */
  var lbViewer = null;
  function lbEl() { return ROOT.querySelector('#pvLb'); }
  function lbRender() {
    var v = lbViewer && viewers[lbViewer];
    if (!v) return;
    var img = ROOT.querySelector('#pvLbImg');
    img.src = play.slides[v.current] || '';
    img.alt = 'Slide ' + v.current + ' - ' + (play.titles[v.current] || '');
    var idx = v.slides.indexOf(v.current);
    ROOT.querySelector('#pvLbPrev').disabled = idx <= 0;
    ROOT.querySelector('#pvLbNext').disabled = idx >= v.slides.length - 1;
  }
  function openLightbox(viewerId) {
    lbViewer = viewerId;
    lbRender();
    lbEl().classList.add('open');
  }
  function lbStep(dir) {
    var v = lbViewer && viewers[lbViewer];
    if (!v) return;
    var idx = v.slides.indexOf(v.current);
    var ni = Math.max(0, Math.min(v.slides.length - 1, idx + dir));
    if (ni === idx) return;
    setSlide(lbViewer, v.slides[ni]);
    lbRender();
  }

  /* =================================================================
     Tabs + ribbon
     ================================================================= */
  function tabIds() {
    return Array.prototype.map.call(ROOT.querySelectorAll('.pv-pill[data-tab]'), function (p) {
      return p.dataset.tab;
    });
  }

  function selectTab(id, silent) {
    if (tabIds().indexOf(id) === -1) id = 'overview';
    ROOT.querySelectorAll('.pv-pill[data-tab]').forEach(function (p) {
      p.classList.toggle('active', p.dataset.tab === id);
    });
    ROOT.querySelectorAll('.pv-main section.tab').forEach(function (s) {
      s.classList.toggle('active', s.id === 'tab-' + id);
    });
    var body = ROOT.querySelector('#pvBody');
    if (body) body.scrollTo({ top: 0, behavior: 'auto' });
    initEmbeds(id);
    centerPill(ROOT.querySelector('.pv-pill[data-tab="' + id + '"]'));
    if (!silent && current) {
      history.replaceState(null, '', '#play/' + current + '/' + id);
    }
  }
  function activeTab() {
    var p = ROOT.querySelector('.pv-pill.active');
    return p ? p.dataset.tab : 'overview';
  }

  function centerPill(pill) {
    var scroller = ROOT.querySelector('#pvRibbonScroll');
    if (!scroller || !pill) return;
    var sRect = scroller.getBoundingClientRect();
    var pRect = pill.getBoundingClientRect();
    scroller.scrollBy({ left: (pRect.left + pRect.width / 2) - (sRect.left + sRect.width / 2), behavior: 'smooth' });
  }
  function updateArrows() {
    var scroller = ROOT.querySelector('#pvRibbonScroll');
    if (!scroller) return;
    var overflowing = scroller.scrollWidth > scroller.clientWidth + 2;
    var max = scroller.scrollWidth - scroller.clientWidth - 1;
    var l = ROOT.querySelector('#pvArrowL'), r = ROOT.querySelector('#pvArrowR');
    if (l) { l.style.display = overflowing ? '' : 'none'; l.classList.toggle('disabled', scroller.scrollLeft <= 0); }
    if (r) { r.style.display = overflowing ? '' : 'none'; r.classList.toggle('disabled', scroller.scrollLeft >= max); }
  }

  /* =================================================================
     Inline embeds + tool modal
     ================================================================= */
  function fitFrame(frame) {
    var doc;
    try { doc = frame.contentDocument || frame.contentWindow.document; } catch (e) { return; }
    var fit = function () {
      try {
        var h = Math.max(doc.documentElement.scrollHeight, doc.body ? doc.body.scrollHeight : 0);
        if (h > 0) frame.style.height = (h + 2) + 'px';
      } catch (e) {}
    };
    fit();
    setTimeout(fit, 120);
    setTimeout(fit, 450);
    try {
      var RO = frame.contentWindow.ResizeObserver || window.ResizeObserver;
      if (RO && doc.body) {
        var ro = new RO(function () { fit(); });
        ro.observe(doc.documentElement);
        ro.observe(doc.body);
      }
      doc.addEventListener('click', function () { setTimeout(fit, 80); setTimeout(fit, 320); });
      if (frame.contentWindow) frame.contentWindow.addEventListener('resize', fit);
    } catch (e) {}
  }

  function initEmbeds(tabId) {
    var section = ROOT.querySelector('#tab-' + tabId);
    if (!section) return;
    section.querySelectorAll('iframe[data-embed-inline]').forEach(function (frame) {
      if (frame.getAttribute('src')) return; // already initialized
      var tool = play.toolFiles[frame.dataset.embedInline];
      if (!tool || !tool.embedSrc) return;
      frame.setAttribute('scrolling', 'no');
      frame.addEventListener('load', function () { fitFrame(frame); });
      frame.src = tool.embedSrc;
    });
  }

  function openTool(key) {
    var tool = play.toolFiles[key];
    if (!tool) {
      // No tool file (e.g. the AI ROI calculator): show the contact notice.
      showAlert(play.roiNotice.title, play.roiNotice.body);
      return;
    }
    ROOT.querySelector('#pvToolName').textContent = tool.name || 'Tool';
    ROOT.querySelector('#pvToolNew').href = tool.src;
    ROOT.querySelector('#pvToolFrame').src = tool.src;
    ROOT.querySelector('#pvTool').classList.add('open');
  }
  function closeTool() {
    ROOT.querySelector('#pvTool').classList.remove('open');
    ROOT.querySelector('#pvToolFrame').src = 'about:blank';
  }

  function showAlert(title, body) {
    ROOT.querySelector('#pvAlertTitle').textContent = title || 'Notice';
    ROOT.querySelector('#pvAlertBody').textContent = body || '';
    ROOT.querySelector('#pvAlert').classList.add('open');
  }

  function openRef(key) {
    var c = play.caseStudies[key];
    if (!c) return;
    ROOT.querySelector('#pvRefTitle').textContent = c.label;
    ROOT.querySelector('#pvRefSub').textContent = c.tagline || '';
    var img = ROOT.querySelector('#pvRefImg');
    img.src = play.slides[c.slide] || '';
    img.alt = c.label + ' - ' + (c.tagline || '');
    ROOT.querySelector('#pvRef').classList.add('open');
  }

  /* =================================================================
     Downloads (JSZip + PptxSubset lazy-loaded; per-tab subset builds)
     ================================================================= */
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  var libsP = null;
  function ensureLibs() {
    if (window.JSZip && window.PptxSubset) return Promise.resolve();
    if (!libsP) {
      libsP = (window.JSZip ? Promise.resolve() : loadScript('js/lib/jszip.min.js'))
        .then(function () { return window.PptxSubset ? null : loadScript('js/lib/pptx-subset.js'); });
    }
    return libsP;
  }
  function getBytes() {
    if (play._bytes) return Promise.resolve(play._bytes);
    var p = play;
    return fetch(p.pptxUrl).then(function (r) {
      if (!r.ok) throw new Error('Could not load the deck (HTTP ' + r.status + ').');
      return r.arrayBuffer();
    }).then(function (buf) {
      p._bytes = new Uint8Array(buf);
      return p._bytes;
    });
  }
  function sanitize(s) {
    return String(s).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function saveBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2000);
  }
  function slidesForTab(tab) {
    if (tab === 'l1') {
      var sel = ROOT.querySelector('#industrySelect');
      var key = sel ? sel.value : Object.keys(play.industryMap)[0];
      return play.industryMap[key] || [];
    }
    return play.tabSlides[tab] || [];
  }
  function nameForTab(tab, label) {
    if (tab === 'l1') {
      var sel = ROOT.querySelector('#industrySelect');
      var seg = (sel && sel.options[sel.selectedIndex]) ? sel.options[sel.selectedIndex].text : '';
      return sanitize(play.deckShort + ' - Pitch deck' + (seg ? ' (' + seg + ')' : '')) + '.pptx';
    }
    return sanitize(play.deckShort + ' - ' + label) + '.pptx';
  }
  function setBusy(btn, on) {
    var span = btn.querySelector('.dl-slides-label');
    if (on) {
      btn.disabled = true;
      if (span) { btn.setAttribute('data-prev', span.textContent); span.textContent = 'Preparing…'; }
    } else {
      btn.disabled = false;
      if (span && btn.getAttribute('data-prev') != null) span.textContent = btn.getAttribute('data-prev');
    }
  }
  function onTabDownload(btn) {
    var tab = btn.getAttribute('data-dl-tab');
    var label = btn.getAttribute('data-dl-label') || '';
    var list = slidesForTab(tab);
    if (!list.length) { showAlert('Download', 'No slides are available to download for this tab.'); return; }
    setBusy(btn, true);
    ensureLibs().then(getBytes).then(function (bytes) {
      return window.PptxSubset.subsetPptx(bytes, list, window.JSZip);
    }).then(function (blob) {
      saveBlob(blob, nameForTab(tab, label));
      setBusy(btn, false);
    }).catch(function (e) {
      setBusy(btn, false);
      showAlert('Download failed', 'Could not build the PowerPoint: ' + (e && e.message || e));
    });
  }
  function downloadFullDeck() {
    var a = document.createElement('a');
    a.href = play.pptxUrl;
    a.download = sanitize(play.fullName || play.title) + '.pptx';
    document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); }, 1500);
  }

  /* =================================================================
     Hydration after render
     ================================================================= */
  function hydrate(data) {
    play = data;
    viewers = {};
    ROOT.querySelectorAll('.viewer[data-viewer]').forEach(buildViewer);

    // Static single-slide images
    ROOT.querySelectorAll('img[data-static-slide]').forEach(function (img) {
      var n = img.dataset.staticSlide;
      if (data.slides[n]) img.src = data.slides[n];
    });

    // Industry dropdown: swap the l1 viewer + (eco) re-point solution tiles
    var sel = ROOT.querySelector('#industrySelect');
    function syncSolTiles() {
      if (!data.sol || !sel) return;
      var arr = data.sol[sel.value] || data.sol[Object.keys(data.sol)[0]] || [];
      ROOT.querySelectorAll('[data-sol-tile]').forEach(function (t) {
        var i = parseInt(t.getAttribute('data-sol-tile'), 10);
        if (arr[i] != null) t.setAttribute('data-slide-jump', String(arr[i]));
      });
    }
    if (sel) {
      sel.addEventListener('change', function () {
        var list = data.industrySlides && data.industrySlides[sel.value];
        if (list && list.length) setViewerSlides('l1', list);
        syncSolTiles();
      });
      syncSolTiles();
    }

    // Ribbon scroller behaviors
    var scroller = ROOT.querySelector('#pvRibbonScroll');
    if (scroller) {
      scroller.addEventListener('scroll', updateArrows, { passive: true });
      scroller.addEventListener('wheel', function (e) {
        if (scroller.scrollWidth <= scroller.clientWidth) return;
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          scroller.scrollLeft += e.deltaY;
          e.preventDefault();
        }
      }, { passive: false });
      updateArrows();
    }
  }

  /* =================================================================
     Open / close with hash routing
     ================================================================= */
  function setOrigin(ev) {
    var cx = '50%', cy = '50%';
    if (ev && typeof ev.clientX === 'number' && (ev.clientX || ev.clientY)) {
      cx = ev.clientX + 'px'; cy = ev.clientY + 'px';
    }
    ROOT.style.setProperty('--cx', cx);
    ROOT.style.setProperty('--cy', cy);
  }

  function open(key, ev, tab, viaHash) {
    if (!FILES[key] || current === key) return;
    setOrigin(ev);
    openedViaHash = !!viaHash;
    document.body.classList.add('play-open');
    ROOT.classList.add('open', 'loading');
    ROOT.setAttribute('aria-hidden', 'false');
    ROOT.style.setProperty('--pv-accent', META[key].accent);
    ROOT.innerHTML = skeletonHTML(key);
    if (window.FSIExperience) window.FSIExperience.focus(true);

    loadPlay(key).then(function (data) {
      current = key;
      ROOT.innerHTML = shellHTML(data);
      hydrate(data);
      ROOT.classList.remove('loading');
      selectTab(tab || 'overview', true);
      if (!viaHash) {
        history.pushState(null, '', '#play/' + key + '/' + (tab || 'overview'));
      } else {
        history.replaceState(null, '', '#play/' + key + '/' + (tab || 'overview'));
      }
    }).catch(function () {
      // Fetch unavailable (e.g. file://): fall back to the iframe overlay.
      closeView(true);
      if (window.FSIOverlay) window.FSIOverlay.open(key);
    });
  }

  function closeView(skipHistory) {
    current = null;
    play = null;
    viewers = {};
    document.body.classList.remove('play-open');
    ROOT.classList.remove('open', 'loading');
    ROOT.setAttribute('aria-hidden', 'true');
    if (window.FSIExperience) window.FSIExperience.focus(false);
    setTimeout(function () { if (!current) ROOT.innerHTML = ''; }, 800);
    if (!skipHistory && /^#play\//.test(location.hash)) {
      history.replaceState(null, '', location.pathname + location.search + '#plays');
    }
  }

  function requestClose() {
    if (!openedViaHash && /^#play\//.test(location.hash)) {
      history.back(); // pops our pushState entry -> hashchange closes the view
    } else {
      closeView();
    }
  }

  window.addEventListener('hashchange', function () {
    var m = location.hash.match(/^#play\/(\w+)(?:\/([\w-]+))?/);
    if (m && FILES[m[1]]) {
      if (current === m[1]) {
        if (m[2] && m[2] !== activeTab()) selectTab(m[2], true);
      } else {
        if (current) closeView(true);
        open(m[1], null, m[2], true);
      }
    } else if (current) {
      closeView(true);
    }
  });

  /* =================================================================
     Delegated interactions
     ================================================================= */
  // Hub play cards -> open natively (capture phase beats other handlers).
  document.addEventListener('click', function (e) {
    var trig = e.target.closest ? e.target.closest('[data-play]') : null;
    if (!trig) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    open(trig.getAttribute('data-play'), e);
  }, true);

  // Everything inside the play view.
  ROOT.addEventListener('click', function (e) {
    var t = function (sel) { return e.target.closest ? e.target.closest(sel) : null; };
    var el;

    if (t('#pvBack') || t('#pvClose')) { requestClose(); return; }
    if (t('#pvDlFull')) { downloadFullDeck(); return; }

    if ((el = t('.pv-pill[data-tab]'))) { selectTab(el.dataset.tab); return; }
    if ((el = t('#pvArrowL'))) { pageRibbon(-1); return; }
    if ((el = t('#pvArrowR'))) { pageRibbon(1); return; }

    if ((el = t('[data-dl-tab]'))) { e.preventDefault(); onTabDownload(el); return; }

    if ((el = t('[data-go]'))) { e.preventDefault(); selectTab(el.dataset.go); return; }
    if ((el = t('[data-go-anchor]'))) {
      var anchor = ROOT.querySelector('#' + el.dataset.goAnchor);
      if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if ((el = t('[data-slide-jump]'))) {
      var n = parseInt(el.dataset.slideJump, 10);
      if (!isNaN(n)) setSlide('l1', n);
      var viewer = ROOT.querySelector('.viewer[data-viewer="l1"]');
      if (viewer) viewer.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if ((el = t('[data-ref]'))) {
      if (!el.classList.contains('coming-soon')) openRef(el.dataset.ref);
      return;
    }
    if ((el = t('[data-embed]'))) { e.preventDefault(); openTool(el.dataset.embed); return; }

    if (t('#pvLbClose')) { lbEl().classList.remove('open'); return; }
    if (t('#pvLbPrev')) { lbStep(-1); return; }
    if (t('#pvLbNext')) { lbStep(1); return; }
    if ((el = t('.pv-lb')) && e.target === el) { el.classList.remove('open'); return; }

    if (t('#pvRefClose')) { ROOT.querySelector('#pvRef').classList.remove('open'); return; }
    if (t('#pvAlertClose')) { ROOT.querySelector('#pvAlert').classList.remove('open'); return; }
    if (t('#pvToolClose')) { closeTool(); return; }
    if ((el = t('.pv-pop')) && e.target === el) { el.classList.remove('open'); return; }
  });

  function pageRibbon(dir) {
    var scroller = ROOT.querySelector('#pvRibbonScroll');
    if (scroller) scroller.scrollBy({ left: dir * scroller.clientWidth * 0.7, behavior: 'smooth' });
  }

  // Keyboard: Escape closes (popups first), arrows drive the active viewer.
  document.addEventListener('keydown', function (e) {
    if (!current) return;
    var lb = lbEl();
    if (e.key === 'Escape') {
      var popup = ROOT.querySelector('.pv-pop.open, .pv-tool.open');
      if (lb && lb.classList.contains('open')) { lb.classList.remove('open'); return; }
      if (popup) {
        popup.classList.remove('open');
        if (popup.id === 'pvTool') closeTool();
        return;
      }
      requestClose();
      return;
    }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.isContentEditable)) return;
    var dir = e.key === 'ArrowLeft' ? -1 : 1;
    if (lb && lb.classList.contains('open')) { e.preventDefault(); lbStep(dir); return; }
    var active = ROOT.querySelector('.pv-main section.tab.active .viewer[data-viewer]');
    if (active) { e.preventDefault(); stepViewer(active.dataset.viewer, dir); }
  });

  window.addEventListener('resize', updateArrows);

  // Deep link on load + background prefetch for instant opens.
  var m = location.hash.match(/^#play\/(\w+)(?:\/([\w-]+))?/);
  if (m && FILES[m[1]]) open(m[1], null, m[2], true);
  setTimeout(function () {
    Object.keys(FILES).forEach(function (k) { loadPlay(k)['catch'](function () {}); });
  }, 2500);

  window.PlayEngine = { open: open, close: requestClose };
})();
