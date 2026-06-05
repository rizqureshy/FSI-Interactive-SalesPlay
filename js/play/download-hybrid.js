
(function () {
  var FULL_NAME = "FSI - Building scalable hybrid infrastructure";
  var DECK_SHORT = "Hybrid playbook";
  var TAB_SLIDES = {"overview": [7, 8], "l2": [35, 36, 37, 38], "personas": [10, 11], "customization": [45, 46, 47, 48, 49], "customers": [41, 42, 43]};
  var INDUSTRY_MAP = {"banking": [15, 16, 17, 27, 28, 29, 30, 31, 32, 33], "capmkts": [18, 19, 20, 27, 28, 29, 30, 31, 32, 33], "payments": [21, 22, 23, 27, 28, 29, 30, 31, 32, 33], "fintech": [24, 25, 26, 27, 28, 29, 30, 31, 32, 33]};
  var MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  var PPTX_URL = '../assets/pptx/fsi-play-hybrid.pptx';
  var _bytes = null;
  function getBytes() {
    if (_bytes) return Promise.resolve(_bytes);
    return fetch(PPTX_URL).then(function (r) {
      if (!r.ok) throw new Error('Could not load the deck (HTTP ' + r.status + '). Serve this package over HTTP.');
      return r.arrayBuffer();
    }).then(function (buf) { _bytes = new Uint8Array(buf); return _bytes; });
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
  function setBusy(btn, on) {
    if (!btn) return;
    var span = btn.querySelector('.dl-slides-label');
    if (on) {
      btn.disabled = true;
      if (span) { btn.setAttribute('data-prev', span.textContent); span.textContent = 'Preparing\u2026'; }
    } else {
      btn.disabled = false;
      if (span && btn.getAttribute('data-prev') != null) span.textContent = btn.getAttribute('data-prev');
    }
  }
  function slidesForTab(tab) {
    if (tab === 'l1') {
      var sel = document.getElementById('industrySelect');
      var key = sel ? sel.value : Object.keys(INDUSTRY_MAP)[0];
      return INDUSTRY_MAP[key] || [];
    }
    return TAB_SLIDES[tab] || [];
  }
  function nameForTab(tab, label) {
    if (tab === 'l1') {
      var sel = document.getElementById('industrySelect');
      var seg = (sel && sel.options[sel.selectedIndex]) ? sel.options[sel.selectedIndex].text : '';
      return sanitize(DECK_SHORT + ' - Pitch deck' + (seg ? (' (' + seg + ')') : '')) + '.pptx';
    }
    return sanitize(DECK_SHORT + ' - ' + label) + '.pptx';
  }
  function onTabDownload(btn) {
    var tab = btn.getAttribute('data-dl-tab');
    var label = btn.getAttribute('data-dl-label') || '';
    var slides = slidesForTab(tab);
    if (!slides || !slides.length) { alert('No slides are available to download for this tab.'); return; }
    setBusy(btn, true);
    setTimeout(function () {
      getBytes().then(function (bytes) {
        return PptxSubset.subsetPptx(bytes, slides, JSZip);
      }).then(function (blob) {
        saveBlob(blob, nameForTab(tab, label));
        setBusy(btn, false);
      }).catch(function (e) {
        setBusy(btn, false);
        alert('Could not build the PowerPoint: ' + (e && e.message || e));
      });
    }, 30);
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var btn = (t && t.closest) ? t.closest('[data-dl-tab]') : null;
    if (btn) { ev.preventDefault(); onTabDownload(btn); return; }
    var full = (t && t.closest) ? t.closest('#dlFullDeck') : null;
    if (full) {
      ev.preventDefault();
      var a = document.createElement('a');
      a.href = PPTX_URL; a.download = sanitize(FULL_NAME) + '.pptx';
      document.body.appendChild(a); a.click();
      setTimeout(function () { a.remove(); }, 1500);
    }
  });
})();
