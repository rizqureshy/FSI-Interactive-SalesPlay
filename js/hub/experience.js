/* =====================================================================
   FSI Hub experience — Three.js interconnection globe.

   A dotted globe of financial "metros", pulsing hub nodes, bezier arcs
   carrying animated data pulses, a starfield and nebula glows. The globe
   drifts between scroll keyframes (hero -> trends -> plays -> CxO) and
   parallaxes with the pointer. Degrades gracefully: no WebGL -> CSS
   gradient background only; prefers-reduced-motion -> static frame.
   ===================================================================== */
(function () {
  var canvas = document.getElementById('bg');
  if (!canvas || !window.THREE) return;

  var reduced = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas, antialias: true, alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (e) {
    canvas.style.display = 'none';
    return;
  }
  var DPR = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(DPR);
  renderer.setSize(window.innerWidth, window.innerHeight);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 260);
  camera.position.set(0, 0, 30);

  // Group hierarchy: tilt (mouse parallax) > drift (scroll keyframes) > spin (auto-rotate)
  var tilt = new THREE.Group();
  var drift = new THREE.Group();
  var spin = new THREE.Group();
  drift.add(spin);
  tilt.add(drift);
  scene.add(tilt);

  var R = 10; // globe radius

  /* ---------- soft round sprite texture (shared) ---------- */
  function glowTexture(inner, outer) {
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.35, outer);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    var t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  }
  var dotTex = glowTexture('rgba(255,255,255,1)', 'rgba(160,200,255,0.55)');
  var pulseTex = glowTexture('rgba(255,255,255,1)', 'rgba(120,225,255,0.7)');

  /* ---------- fibonacci-sphere point cloud (the globe) ---------- */
  function fibSphere(n, r) {
    var pts = [];
    var golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < n; i++) {
      var y = 1 - (i / (n - 1)) * 2;
      var rad = Math.sqrt(1 - y * y);
      var th = golden * i;
      pts.push(new THREE.Vector3(Math.cos(th) * rad * r, y * r, Math.sin(th) * rad * r));
    }
    return pts;
  }

  var isSmall = window.innerWidth < 820;
  var GLOBE_N = isSmall ? 700 : 1300;
  var globePts = fibSphere(GLOBE_N, R);

  (function buildGlobeDots() {
    var geo = new THREE.BufferGeometry();
    var pos = new Float32Array(GLOBE_N * 3);
    for (var i = 0; i < GLOBE_N; i++) {
      pos[i * 3] = globePts[i].x;
      pos[i * 3 + 1] = globePts[i].y;
      pos[i * 3 + 2] = globePts[i].z;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({
      size: 0.16, map: dotTex, color: 0x4a6d96,
      transparent: true, opacity: 0.6,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    });
    spin.add(new THREE.Points(geo, mat));
  })();

  /* ---------- pulsing hub nodes (financial metros) ---------- */
  var HUB_N = isSmall ? 26 : 42;
  var hubs = [];
  (function buildHubs() {
    var step = Math.floor(GLOBE_N / HUB_N);
    for (var i = 0; i < HUB_N; i++) hubs.push(globePts[(i * step + 7) % GLOBE_N].clone());

    var geo = new THREE.BufferGeometry();
    var pos = new Float32Array(HUB_N * 3);
    var phase = new Float32Array(HUB_N);
    var size = new Float32Array(HUB_N);
    var color = new Float32Array(HUB_N * 3);
    var cRed = new THREE.Color(0xff4d57);
    var cCyan = new THREE.Color(0x38d9ff);
    for (var j = 0; j < HUB_N; j++) {
      pos[j * 3] = hubs[j].x; pos[j * 3 + 1] = hubs[j].y; pos[j * 3 + 2] = hubs[j].z;
      phase[j] = Math.PI * 2 * (j / HUB_N) * 7.3;
      size[j] = 26 + (j % 5) * 7;
      var c = (j % 3 === 0) ? cRed : cCyan;
      color[j * 3] = c.r; color[j * 3 + 1] = c.g; color[j * 3 + 2] = c.b;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3));

    hubMaterial = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: DPR } },
      vertexShader: [
        'attribute float aPhase;',
        'attribute float aSize;',
        'attribute vec3 aColor;',
        'uniform float uTime;',
        'uniform float uPixelRatio;',
        'varying float vPulse;',
        'varying vec3 vColor;',
        'void main() {',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  float pulse = 0.72 + 0.38 * sin(uTime * 1.7 + aPhase);',
        '  vPulse = pulse;',
        '  vColor = aColor;',
        '  gl_PointSize = aSize * pulse * uPixelRatio * (10.0 / -mv.z);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying float vPulse;',
        'varying vec3 vColor;',
        'void main() {',
        '  float d = length(gl_PointCoord - 0.5);',
        '  float a = smoothstep(0.5, 0.0, d);',
        '  a *= a * vPulse;',
        '  gl_FragColor = vec4(vColor, a);',
        '}'
      ].join('\n'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    });
    spin.add(new THREE.Points(geo, hubMaterial));
  })();
  var hubMaterial;

  /* ---------- interconnection arcs between hubs ---------- */
  var ARC_N = isSmall ? 16 : 28;
  var arcs = []; // { curve, line, mat, phase, speed }
  (function buildArcs() {
    var cA = new THREE.Color(0xff4d57);
    var cB = new THREE.Color(0x38d9ff);
    var tries = 0, made = 0;
    var seed = 13;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    while (made < ARC_N && tries < 600) {
      tries++;
      var a = hubs[Math.floor(rnd() * HUB_N)];
      var b = hubs[Math.floor(rnd() * HUB_N)];
      var d = a.distanceTo(b);
      if (d < R * 0.55 || d > R * 1.7) continue;
      var mid = a.clone().add(b).multiplyScalar(0.5).normalize()
        .multiplyScalar(R * (1.04 + (d / R) * 0.38));
      var curve = new THREE.QuadraticBezierCurve3(a.clone(), mid, b.clone());
      var pts = curve.getPoints(48);
      var geo = new THREE.BufferGeometry();
      var pos = new Float32Array(pts.length * 3);
      var col = new Float32Array(pts.length * 3);
      for (var i = 0; i < pts.length; i++) {
        pos[i * 3] = pts[i].x; pos[i * 3 + 1] = pts[i].y; pos[i * 3 + 2] = pts[i].z;
        var t = i / (pts.length - 1);
        var c = cA.clone().lerp(cB, t);
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      var mat = new THREE.LineBasicMaterial({
        vertexColors: true, transparent: true, opacity: 0.16,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      var line = new THREE.Line(geo, mat);
      spin.add(line);
      arcs.push({ curve: curve, mat: mat, phase: rnd() * Math.PI * 2, speed: 0.4 + rnd() * 0.8 });
      made++;
    }
  })();

  /* ---------- data pulses traveling along the arcs ---------- */
  var PULSE_N = arcs.length * 2;
  var pulses = [];
  var pulseGeo, pulsePos;
  (function buildPulses() {
    pulseGeo = new THREE.BufferGeometry();
    pulsePos = new Float32Array(PULSE_N * 3);
    for (var i = 0; i < PULSE_N; i++) {
      pulses.push({
        arc: arcs[i % arcs.length],
        t: (i * 0.37) % 1,
        speed: 0.06 + ((i * 7919) % 100) / 100 * 0.12
      });
    }
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3));
    var mat = new THREE.PointsMaterial({
      size: 0.42, map: pulseTex, color: 0xbfeaff,
      transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    });
    spin.add(new THREE.Points(pulseGeo, mat));
  })();

  function updatePulses() {
    var v = new THREE.Vector3();
    for (var i = 0; i < PULSE_N; i++) {
      var p = pulses[i];
      p.arc.curve.getPoint(p.t, v);
      pulsePos[i * 3] = v.x; pulsePos[i * 3 + 1] = v.y; pulsePos[i * 3 + 2] = v.z;
    }
    pulseGeo.attributes.position.needsUpdate = true;
  }

  /* ---------- ambient starfield ---------- */
  var stars;
  (function buildStars() {
    var N = isSmall ? 700 : 1400;
    var geo = new THREE.BufferGeometry();
    var pos = new Float32Array(N * 3);
    var seed = 99;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < N; i++) {
      var r = 42 + rnd() * 60;
      var u = rnd() * 2 - 1;
      var th = rnd() * Math.PI * 2;
      var rad = Math.sqrt(1 - u * u);
      pos[i * 3] = Math.cos(th) * rad * r;
      pos[i * 3 + 1] = u * r;
      pos[i * 3 + 2] = Math.sin(th) * rad * r - 20;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({
      size: 0.3, map: dotTex, color: 0x8fb4dd,
      transparent: true, opacity: 0.42,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    });
    stars = new THREE.Points(geo, mat);
    scene.add(stars);
  })();

  /* ---------- nebula glow sprites ---------- */
  (function buildNebulas() {
    function nebula(colorInner, colorOuter, x, y, z, s, o) {
      var mat = new THREE.SpriteMaterial({
        map: glowTexture(colorInner, colorOuter),
        transparent: true, opacity: o,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      var sp = new THREE.Sprite(mat);
      sp.position.set(x, y, z);
      sp.scale.set(s, s, 1);
      scene.add(sp);
    }
    nebula('rgba(237,28,36,0.55)', 'rgba(237,28,36,0.12)', -16, -9, -14, 46, 0.14);
    nebula('rgba(56,217,255,0.5)', 'rgba(56,217,255,0.1)', 17, 10, -18, 42, 0.12);
  })();

  /* ---------- scroll choreography ---------- */
  var KEYS = [
    { p: 0.00, x: 7.6, y: -0.6, s: 1.00 },
    { p: 0.34, x: -8.6, y: 0.2, s: 0.92 },
    { p: 0.66, x: 0.0, y: -1.2, s: 1.30 },
    { p: 1.00, x: 0.0, y: 2.6, s: 1.52 }
  ];
  function scrollProgress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }
  function applyScroll() {
    var p = scrollProgress();
    var a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (var i = 0; i < KEYS.length - 1; i++) {
      if (p >= KEYS[i].p && p <= KEYS[i + 1].p) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    }
    var span = (b.p - a.p) || 1;
    var t = (p - a.p) / span;
    t = t * t * (3 - 2 * t); // smoothstep between keyframes
    var narrow = window.innerWidth < 900 ? 0.25 : 1;
    drift.position.x = (a.x + (b.x - a.x) * t) * narrow * (1 - focusT);
    drift.position.y = (a.y + (b.y - a.y) * t) * (1 - focusT);
    var s = (a.s + (b.s - a.s) * t) * (1 - focusT) + 1.45 * focusT;
    drift.scale.set(s, s, s);
  }

  /* ---------- focus mode (a playbook is open) ---------- */
  // The globe slows, swells and settles while a play is read natively
  // on top of it; the canvas itself is dimmed via body.play-open CSS.
  var focusTarget = 0, focusT = 0;
  window.FSIExperience = {
    focus: function (on) { focusTarget = on ? 1 : 0; }
  };

  /* ---------- pointer parallax ---------- */
  var mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('pointermove', function (e) {
    mx = (e.clientX / window.innerWidth) * 2 - 1;
    my = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  /* ---------- render loop ---------- */
  var clock = new THREE.Clock();
  var running = false;
  var rafId = 0;

  function frame() {
    var dt = Math.min(clock.getDelta(), 0.05);
    var t = clock.elapsedTime;

    focusT += (focusTarget - focusT) * 0.035;
    spin.rotation.y += dt * 0.055 * (1 - 0.65 * focusT);
    if (stars) stars.rotation.y += dt * 0.004;

    tx += (my * 0.13 - tx) * 0.045;
    ty += (mx * 0.2 - ty) * 0.045;
    tilt.rotation.x = tx;
    tilt.rotation.y = ty;
    camera.position.x += (mx * 0.7 - camera.position.x) * 0.04;
    camera.position.y += (-my * 0.45 - camera.position.y) * 0.04;
    camera.lookAt(drift.position.x * 0.3, drift.position.y * 0.3, 0);

    if (hubMaterial) hubMaterial.uniforms.uTime.value = t;

    for (var i = 0; i < arcs.length; i++) {
      var a = arcs[i];
      a.mat.opacity = 0.09 + (Math.sin(t * a.speed + a.phase) * 0.5 + 0.5) * 0.2;
    }

    for (var j = 0; j < PULSE_N; j++) {
      var p = pulses[j];
      p.t += dt * p.speed;
      if (p.t > 1) p.t -= 1;
    }
    updatePulses();

    applyScroll();
    renderer.render(scene, camera);
    if (running) rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduced) return;
    running = true;
    clock.getDelta();
    rafId = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (reduced) renderStatic();
  });

  function renderStatic() {
    updatePulses();
    applyScroll();
    if (hubMaterial) hubMaterial.uniforms.uTime.value = 1.2;
    renderer.render(scene, camera);
  }

  if (reduced) {
    renderStatic();
    window.addEventListener('scroll', renderStatic, { passive: true });
  } else {
    start();
  }
})();
