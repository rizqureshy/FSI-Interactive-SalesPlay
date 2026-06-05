
    (function () {
      // Market trends by subvertical (source: FSI_trends.pptx).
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

      function esc(s) {
        return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      }

      function renderTrends(sv) {
        var data = TRENDS[sv];
        if (!data) return;
        listEl.className = 'trend-list theme-' + data.theme;
        listEl.innerHTML = data.items.map(function (t, i) {
          return '<li class="trend-row"><span class="trend-idx">' + (i + 1) +
                 '</span><span class="trend-text">' + esc(t) + '</span></li>';
        }).join('');
        nameEl.textContent = data.label;
        countEl.textContent = data.items.length + ' trends';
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
          renderTrends(btn.getAttribute('data-sv'));
        });
      });

      renderTrends('banking');

      /* ============================================================
         Robust AI-playbook link resolution.
         The anchor's href is the plain fallback (no-JS, right-click,
         middle-click). On a normal left-click we resolve the real file
         so the link survives version bumps, file renames and case
         differences, and we surface guidance when it genuinely can't be
         reached (most often a sandboxed cloud preview).
         ============================================================ */
      var PLAYBOOK_PRIMARY = 'AI_playbook_v10_embed.html';
      // Tried in order only when the primary file isn't found at this origin.
      var PLAYBOOK_CANDIDATES = [
        PLAYBOOK_PRIMARY,
        'AI_playbook_v11_embed.html', 'AI_playbook_v12_embed.html',
        'AI_playbook_v13_embed.html', 'AI_playbook_v14_embed.html',
        'AI_playbook_v15_embed.html', 'AI_playbook_v16_embed.html',
        'AI_playbook_v9_embed.html',  'AI_playbook_v8_embed.html',
        'AI_playbook.html',           'AI_playbook_embed.html'
      ];

      // HEAD-probe a candidate. Resolves to:
      //   true  -> file exists, false -> got a response but missing (404/403),
      //   null  -> couldn't check (file:// or opaque cross-origin / blocked)
      function probe(url) {
        return fetch(url, { method: 'HEAD' }).then(
          function (r) { return r.ok ? true : false; },
          function () { return null; }
        );
      }

      // Walk the candidate list. Returns { url } if one is confirmed present,
      // { unknown:true } if existence couldn't be verified (assume local/same
      // folder and try the primary), or { missing:true } if every candidate
      // returned a real "not found" response.
      function resolvePlaybook() {
        var i = 0, sawUnknown = false;
        function step() {
          if (i >= PLAYBOOK_CANDIDATES.length) {
            return sawUnknown ? { unknown: true } : { missing: true };
          }
          var url = PLAYBOOK_CANDIDATES[i++];
          return probe(url).then(function (res) {
            if (res === true) return { url: url };
            if (res === null) sawUnknown = true;
            return step();
          });
        }
        return Promise.resolve().then(step);
      }

      function helpDocHtml() {
        return '<!doctype html><meta charset="utf-8"><title>Playbook not found</title>' +
          '<body style="margin:0;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;' +
          'background:#0F1B2A;color:#E8EDF3;display:flex;align-items:center;justify-content:center;min-height:100vh">' +
          '<div style="max-width:560px;padding:40px;line-height:1.6">' +
          '<h1 style="font-size:20px;margin:0 0 12px">Can&rsquo;t open the AI playbook</h1>' +
          '<p style="margin:0 0 14px;color:#AEB9C7">The hub couldn&rsquo;t find <code style="background:rgba(255,255,255,.1);padding:1px 5px;border-radius:4px">' +
          PLAYBOOK_PRIMARY + '</code> next to this page.</p>' +
          '<p style="margin:0 0 8px;color:#AEB9C7">This usually happens when the hub is opened from a cloud preview (SharePoint, OneDrive, Google Drive, Teams), which can&rsquo;t open a linked file. To fix it:</p>' +
          '<ol style="margin:0;color:#AEB9C7;padding-left:20px">' +
          '<li>Download <strong>both</strong> the hub and the AI playbook HTML files.</li>' +
          '<li>Put them in the <strong>same folder</strong>.</li>' +
          '<li>Open the hub from that folder, then click the play again.</li></ol>' +
          '</div></body>';
      }

      var playLink = document.getElementById('playbookLink');
      if (playLink) {
        playLink.addEventListener('click', function (e) {
          // Respect new-tab/window modifier clicks and let the browser do its thing.
          if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey ||
              e.shiftKey || e.altKey) return;
          e.preventDefault();

          // Open the tab synchronously to preserve the user gesture (popup blockers).
          var w = window.open('', '_blank');
          if (w) {
            try {
              w.document.write('<!doctype html><meta charset="utf-8"><title>Opening playbook&hellip;</title>' +
                '<body style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#555;padding:28px">' +
                'Opening the AI playbook&hellip;</body>');
              w.document.close();
            } catch (_) {}
          }

          var navigate = function (url) {
            if (w && !w.closed) { w.location.href = url; }
            else { window.open(url, '_blank', 'noopener'); }
          };

          resolvePlaybook().then(function (r) {
            if (r.url) { navigate(r.url); return; }
            if (r.unknown) { navigate(PLAYBOOK_PRIMARY); return; } // can't verify -> best effort (works locally)
            // Confirmed missing at this origin: show actionable guidance.
            if (w && !w.closed) {
              try { w.document.open(); w.document.write(helpDocHtml()); w.document.close(); }
              catch (_) { navigate(PLAYBOOK_PRIMARY); }
            } else {
              navigate(PLAYBOOK_PRIMARY);
            }
          }).catch(function () {
            navigate(PLAYBOOK_PRIMARY); // never strand the click
          });
        });
      }
    })();
  