
/* =====================================================================
   Embedded-tool modal: loads companion tools from plays/tools/ via the
   iframe src attribute (decomposed from the original inline payloads).
   ===================================================================== */
(function () {
  const modal = document.getElementById('toolModal');
  const frame = document.getElementById('tmFrame');
  const titleEl = document.getElementById('tmTitle');
  const subEl = document.getElementById('tmSub');
  const openNew = document.getElementById('tmOpenNew');
  const closeBtn = document.getElementById('tmClose');

  function lookup(key) {
    return (window.TOOL_FILES || {})[key] || null;
  }

  function openTool(key) {
    const tool = lookup(key);
    if (!tool) return;
    titleEl.textContent = tool.name || 'Tool';
    subEl.textContent = 'Embedded tool';
    frame.removeAttribute('srcdoc');
    frame.src = tool.src;
    openNew.href = tool.src;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeTool() {
    modal.classList.remove('open');
    frame.src = 'about:blank';
    document.body.style.overflow = '';
    openNew.href = '#';
  }

  closeBtn.addEventListener('click', closeTool);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeTool(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('open')) closeTool(); });

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-embed]');
    if (!trigger) return;
    const key = trigger.getAttribute('data-embed');
    if (!key) return;
    e.preventDefault();
    openTool(key);
  });
})();
