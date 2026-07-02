/* =====================================================================
   Play motion layer — scroll reveals + slide-change pop for the playbook
   pages. Purely additive: observes the existing DOM, changes no content.
   Pairs with css/play-motion.css.
   ===================================================================== */
(function () {
  var reduced = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) return;

  document.body.classList.add('m-ready');

  /* ---------- scroll-in reveals ---------- */
  var SELECTOR = [
    '.info-card', '.prog-card', '.tk-tile', '.play-glance',
    '.overview-hero', '.sol-wrap', '.viewer', '.cust-ref-tile',
    '.dl-bar', '.sec-head', '.inline-embed-frame'
  ].join(',');

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) {
        en.target.classList.add('m-in');
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });

  var els = document.querySelectorAll(SELECTOR);
  // Stagger siblings that share a parent so grids cascade in.
  var groups = {};
  els.forEach(function (el) {
    var parent = el.parentElement;
    var key = parent ? Array.prototype.indexOf.call(document.querySelectorAll('*'), parent) : 0;
    groups[key] = (groups[key] || 0);
    el.style.setProperty('--md', Math.min(groups[key], 6));
    groups[key]++;
    el.classList.add('m-watch');
    io.observe(el);
  });

  /* ---------- slide-change pop in every viewer ---------- */
  document.querySelectorAll('.viewer').forEach(function (viewer) {
    viewer.addEventListener('load', function (e) {
      var img = e.target;
      if (!img || img.tagName !== 'IMG' || img.getAttribute('data-role') !== 'img') return;
      img.classList.remove('m-img-pop');
      void img.offsetWidth; // restart the animation
      img.classList.add('m-img-pop');
    }, true);
  });
})();
