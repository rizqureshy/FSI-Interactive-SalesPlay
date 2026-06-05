
  (function () {
    var dl = document.getElementById('cxoDownload');
    if (!dl) return;
    dl.addEventListener('click', function () {
      var a = document.createElement('a');
      a.href = 'assets/pptx/equinix-fsi-cxo-document.pptx';
      a.download = 'Equinix FSI CxO document.pptx';
      document.body.appendChild(a); a.click();
      setTimeout(function () { a.remove(); }, 1500);
    });
  })();
