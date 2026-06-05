(function () {
  document.addEventListener('click', function (e) {
    var t = (e.target && e.target.closest) ? e.target.closest('#backToHub') : null;
    if (!t) return;
    if (window.parent !== window) {
      // Opened inside the hub overlay: tell the hub to close it.
      e.preventDefault();
      try { parent.postMessage('combined:back', '*'); } catch (_) {}
    }
    // Opened standalone: fall through to the link's href (../index.html).
  }, true);
})();
