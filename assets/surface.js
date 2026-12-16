/* Joint density of two standard normal variables tied together by a copula. */
(function () {
  var cv = document.getElementById('surface'); if (!cv) return;
  var ctx = cv.getContext('2d'), slider = document.getElementById('tau'),
      out = document.getElementById('tauValue'), note = document.getElementById('note'),
      buttons = [].slice.call(document.querySelectorAll('[data-copula]')),
      still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var N = 46, L = 3, family = 'gumbel', angle = -0.75, tilt = 0.55, visible = true,
      z = [], target = [], drag = null, last = 0;

  var notes = {
    independent: 'No link between the two variables: the density is a perfectly round hill.',
    gaussian: 'Symmetric dependence, with no extra clustering in either extreme.',
    clayton: 'The two variables tend to crash together: dependence is strongest in the lower tail.',
    gumbel: 'The two variables tend to boom together: dependence is strongest in the upper tail.'
  };

  function pdf(x) { return Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI); }
  function cdf(x) { // Abramowitz and Stegun 26.2.17
    var t = 1 / (1 + 0.2316419 * Math.abs(x));
    var p = pdf(x) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return x > 0 ? 1 - p : p;
  }
  function copula(x, y, tau) {
    if (family === 'independent' || tau === 0) return 1;
    if (family === 'gaussian') {
      var r = Math.sin(Math.PI * tau / 2), d = 1 - r * r;
      return Math.exp(-(r * r * (x * x + y * y) - 2 * r * x * y) / (2 * d)) / Math.sqrt(d);
    }
    var u = cdf(x), v = cdf(y);
    if (family === 'clayton') {
      var c = 2 * tau / (1 - tau);
      return (1 + c) * Math.pow(u * v, -1 - c) * Math.pow(Math.pow(u, -c) + Math.pow(v, -c) - 1, -2 - 1 / c);
    }
    var g = 1 / (1 - tau), a = -Math.log(u), b = -Math.log(v),
        s = Math.pow(a, g) + Math.pow(b, g), root = Math.pow(s, 1 / g);
    return Math.exp(-root) / (u * v) * Math.pow(a * b, g - 1) * Math.pow(s, 2 / g - 2) * (1 + (g - 1) / root);
  }

  function update() {
    var tau = +slider.value, max = 0, i, j;
    for (i = 0; i <= N; i++) {
      target[i] = [];
      for (j = 0; j <= N; j++) {
        var x = -L + 2 * L * i / N, y = -L + 2 * L * j / N;
        var h = copula(x, y, tau) * pdf(x) * pdf(y);
        target[i][j] = h; if (h > max) max = h;
      }
    }
    for (i = 0; i <= N; i++) for (j = 0; j <= N; j++) target[i][j] /= max;
    if (!z.length || still) z = target.map(function (row) { return row.slice(); });
    out.textContent = family === 'independent' ? '0.00' : tau.toFixed(2);
    slider.disabled = family === 'independent';
    note.textContent = notes[family];
  }

  // Height to colour: deep blue, cyan, marigold, near white.
  var stops = [[32, 48, 140], [40, 150, 230], [244, 180, 22], [255, 244, 214]];
  function colour(t, shade) {
    var k = Math.min(2.999, Math.max(0, t) * 3), i = Math.floor(k), f = k - i;
    return 'rgb(' + [0, 1, 2].map(function (n) {
      return Math.round((stops[i][n] + (stops[i + 1][n] - stops[i][n]) * f) * shade);
    }).join(',') + ')';
  }

  function draw() {
    var r = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = w * r; cv.height = h * r; }
    ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, w, h);
    var cos = Math.cos(angle), sin = Math.sin(angle), ct = Math.cos(tilt), st = Math.sin(tilt);
    var scale = Math.min(w / 2.9, h / 2.1), rise = 1.15;
    var p = [], cells = [], i, j;
    for (i = 0; i <= N; i++) {
      p[i] = [];
      for (j = 0; j <= N; j++) {
        var x = 2 * i / N - 1, y = 2 * j / N - 1, X = x * cos - y * sin, Y = x * sin + y * cos, H = z[i][j] * rise;
        p[i][j] = [w / 2 + X * scale, h * 0.62 + (Y * st - H * ct) * scale, Y * ct + H * st];
      }
    }
    for (i = 0; i < N; i++) for (j = 0; j < N; j++)
      cells.push([i, j, p[i][j][2] + p[i + 1][j + 1][2] + p[i + 1][j][2] + p[i][j + 1][2]]);
    cells.sort(function (a, b) { return a[2] - b[2]; });
    cells.forEach(function (c) {
      i = c[0]; j = c[1];
      var t = (z[i][j] + z[i + 1][j + 1]) / 2, slope = (z[i + 1][j] - z[i][j]) * 5;
      var q = [p[i][j], p[i + 1][j], p[i + 1][j + 1], p[i][j + 1]];
      ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]);
      for (var k = 1; k < 4; k++) ctx.lineTo(q[k][0], q[k][1]);
      ctx.closePath();
      ctx.fillStyle = colour(t, Math.max(0.6, Math.min(1, 0.85 - slope))); ctx.fill();
      ctx.strokeStyle = 'rgba(190,215,255,.28)'; ctx.lineWidth = 0.6; ctx.stroke();
    });
  }

  function frame(now) {
    var dt = Math.min(50, now - last); last = now;
    if (visible) {
      for (var i = 0; i <= N; i++) for (var j = 0; j <= N; j++) z[i][j] += (target[i][j] - z[i][j]) * 0.09;
      if (!drag) angle += dt * 0.00012;
      draw();
    }
    requestAnimationFrame(frame);
  }

  function refresh() { update(); if (still) draw(); }
  slider.addEventListener('input', refresh);
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      family = b.dataset.copula;
      buttons.forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
      refresh();
    });
  });
  function turn(dx, dy) {
    angle += dx * 0.008; tilt = Math.max(0.2, Math.min(1.2, tilt + dy * 0.006));
    if (still) draw();
  }
  cv.addEventListener('pointerdown', function (e) { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', function (e) {
    if (!drag) return;
    turn(e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY];
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { drag = null; }); });
  cv.addEventListener('keydown', function (e) {
    var k = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
    if (k) { e.preventDefault(); turn(k[0], k[1]); }
  });
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(cv);
  new ResizeObserver(function () { draw(); }).observe(cv);
  update();
  if (still) draw(); else requestAnimationFrame(frame);
})();
