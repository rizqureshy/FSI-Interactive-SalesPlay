
    (function() {
      var SOL = {"banking":[26,27,28],"capmkts":[29,30,31],"payments":[32,33,34]};
      var sel = document.getElementById('industrySelect');
      function syncJumps() {
        var key = sel ? sel.value : 'banking';
        var arr = SOL[key] || SOL.banking;
        document.querySelectorAll('[data-sol-tile]').forEach(function(t) {
          var i = parseInt(t.getAttribute('data-sol-tile'), 10);
          if (arr[i] != null) t.setAttribute('data-slide-jump', String(arr[i]));
        });
      }
      if (sel) sel.addEventListener('change', syncJumps);
      syncJumps();
    })();
    