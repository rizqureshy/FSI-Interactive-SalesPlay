
(function () {
  const alertPopup = document.getElementById('alertPopup');
  const alertTitle = document.getElementById('alertTitle');
  const alertBody  = document.getElementById('alertBody');
  const alertClose = document.getElementById('alertClose');
  function showAlertPopup(title, body) {
    alertTitle.textContent = title || 'Notice';
    alertBody.textContent  = body || '';
    alertPopup.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeAlertPopup() {
    alertPopup.classList.remove('open');
    document.body.style.overflow = '';
  }
  if (alertClose) alertClose.addEventListener('click', closeAlertPopup);
  if (alertPopup) alertPopup.addEventListener('click', e => { if (e.target === alertPopup) closeAlertPopup(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && alertPopup && alertPopup.classList.contains('open')) closeAlertPopup();
  });
})();
