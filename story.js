/* Paul Jewelers: the scroll story.
   The section is tall and its stage is pinned; scrolling moves a value p from 0 to 1.
   p picks the chapter, sets the camera and the ring's build (stone, claws, band), and drives the light effects.
   Needs ring.js. Without WebGL the stage shows a photo and the chapters still change with the scroll. */
(function () {
  'use strict';
  var editor = /[?&](elementor-preview|action=elementor)/.test(location.search) || document.body.classList.contains('elementor-editor-active');

  function start() {
    var sec = document.querySelector('.pj-story'); if (!sec) return;
    var stage = sec.querySelector('.pj-story__stage'), canvas = sec.querySelector('.pj-story__ring');
    var chaps = [].slice.call(sec.querySelectorAll('.pj-chap')), rail = [].slice.call(sec.querySelectorAll('.pj-story__rail button'));
    var lines = sec.querySelector('.pj-story__lines'), data = [].slice.call(sec.querySelectorAll('.pj-data li'));
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    var R = (window.PJRing && !editor) ? window.PJRing.create(canvas) : null;
    if (!R) document.documentElement.classList.add('pj-no-gl');

    /* chapter starts, as a share of the scroll */
    var CH = [0, .12, .26, .40, .58, .74, .88];
    /* camera and build keyframes: p, yaw, pitch, dist, focus, band, claws, fire, spin */
    var K = [
      [0.00, 0.35, .28, 2.9, 1, 0, 0, .3, 0],
      [0.10, 0.70, .28, 2.7, 1, 0, 0, .3, .2],
      [0.23, 1.55, .22, 2.25, 1, 0, 0, .5, .55],
      [0.31, 1.95, .30, 2.9, 1, 0, 1, .4, .7],
      [0.38, 2.30, .25, 5.4, .4, 1, 1, .3, .8],
      [0.45, 2.60, .18, 7.2, 0, 1, 1, .2, .8],
      [0.58, 8.88, .18, 7.2, 0, 1, 1, .2, .8],
      [0.66, 9.20, 1.0, 3.1, 1, 1, 1, .4, .9],
      [0.74, 9.60, 1.1, 3.0, 1, 1, 1, .6, 1.2],
      [0.84, 10.2, .45, 4.6, .8, 1, 1, 1, 1.6],
      [0.90, 10.5, .38, 5.0, .6, 1, 1, 1, 1.8],
      [1.00, 10.8, .30, 4.8, .5, 1, 1, .6, 2.0]
    ];
    /* background: page colour and the glow behind the ring */
    var BG = [
      [0.00, [8, 7, 10], [28, 22, 30]],
      [0.26, [8, 7, 10], [30, 24, 32]],
      [0.32, [18, 13, 11], [52, 38, 30]],
      [0.40, [16, 12, 11], [44, 33, 28]],
      [0.46, [8, 7, 10], [26, 21, 28]],
      [0.60, [14, 18, 24], [44, 54, 68]],
      [0.74, [14, 18, 24], [48, 58, 74]],
      [0.80, [9, 10, 15], [34, 38, 56]],
      [0.90, [12, 9, 12], [30, 22, 30]],
      [1.00, [12, 9, 12], [30, 22, 30]]
    ];
    var METALS = { yellow: [1, .77, .36], white: [.86, .86, .88], rose: [.98, .66, .56] };
    var metal = METALS.yellow.slice(), metalTo = METALS.yellow;

    function ease(t) { return t * t * (3 - 2 * t); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function seg(arr, p) {
      for (var i = 1; i < arr.length; i++) if (p <= arr[i][0]) { var a = arr[i - 1], b = arr[i]; return [a, b, ease((p - a[0]) / Math.max(1e-6, b[0] - a[0]))]; }
      var l = arr[arr.length - 1]; return [l, l, 0];
    }
    function cam(p) {
      var s = seg(K, p), a = s[0], b = s[1], t = s[2], o = [];
      for (var i = 1; i < 9; i++) o.push(lerp(a[i], b[i], t));
      return { yaw: o[0], pitch: o[1], dist: o[2], focus: o[3], band: o[4], claws: o[5], fire: o[6], spin: o[7] };
    }
    function bg(p) {
      var s = seg(BG, p), a = s[0], b = s[1], t = s[2];
      return [0, 1, 2].map(function (k) { return Math.round(lerp(a[1][k], b[1][k], t)); }).concat([0, 1, 2].map(function (k) { return Math.round(lerp(a[2][k], b[2][k], t)); }));
    }
    function chapterOf(p) { var c = 0; for (var i = 0; i < CH.length; i++) if (p >= CH[i] - .001) c = i; return c; }
    function band(p, a, b, c, d) { return Math.max(0, Math.min(1, Math.min((p - a) / (b - a), (d - p) / (d - c)))); }

    var cur = null, p = 0, chap = -1, t0 = performance.now(), visible = true, raf = 0;
    var frames = [], lastT = 0;

    function progress() {
      var r = sec.getBoundingClientRect(), span = r.height - window.innerHeight;
      return Math.max(0, Math.min(1, -r.top / Math.max(1, span)));
    }
    function wide() { return window.innerWidth > 900; }

    /* where the diamond lands on screen, matching the shader's camera */
    function project(c, pt) {
      var W = canvas.clientWidth, H = canvas.clientHeight;
      var ta = [0, lerp(.42, 1.41, c.focus), 0];
      var ro = [ta[0] + c.dist * Math.cos(c.pitch) * Math.sin(c.yaw), ta[1] + c.dist * Math.sin(c.pitch), ta[2] + c.dist * Math.cos(c.pitch) * Math.cos(c.yaw)];
      var f = norm(sub(ta, ro)), r = norm(cross([0, 1, 0], f)), u = cross(f, r);
      var v = sub(pt, ro), z = dot(v, f);
      return [W / 2 + dot(v, r) / z * 2.2 * H, H / 2 - dot(v, u) / z * 2.2 * H, 1 / z * 2.2 * H];
    }
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

    function frame(now) {
      raf = 0;
      var target = cam(p);
      /* portrait screens: step the camera back so the whole ring fits */
      var asp = canvas.clientWidth / Math.max(1, canvas.clientHeight);
      if (asp < 1.05) target.dist *= Math.min(2.1, 1.05 / Math.max(.45, asp));
      if (!calm.matches) target.yaw += Math.sin((now - t0) / 2600) * .06;
      if (!cur || calm.matches) cur = target;
      else for (var k in target) cur[k] = lerp(cur[k], target[k], .14);
      for (var m = 0; m < 3; m++) metal[m] = calm.matches ? metalTo[m] : lerp(metal[m], metalTo[m], .12);

      var col = bg(p);
      stage.style.setProperty('--bg1', 'rgb(' + col[0] + ',' + col[1] + ',' + col[2] + ')');
      stage.style.setProperty('--bg2', 'rgb(' + col[3] + ',' + col[4] + ',' + col[5] + ')');

      /* move the ring aside for the spec card and the data */
      var sx = 0, sy = 0;
      if (wide()) { sx = -8 * band(p, .28, .33, .38, .42) - 16 * band(p, .40, .45, .55, .60) + 12 * band(p, .58, .63, .86, .90); }
      else { sy = -14 * band(p, .40, .45, .55, .60) + 6 * band(p, .58, .63, .72, .75) - 10 * band(p, .74, .78, .86, .9) - 4 * band(p, .0, .02, .10, .12); }
      canvas.style.setProperty('--sx', sx + 'vw');
      canvas.style.transform = 'translate(' + sx + 'vw,' + sy + 'vh)';
      canvas.style.opacity = 1 - band(p, .88, .93, 1.1, 1.2);

      var pos = project(cur, [0, 1.40, 0]);
      var ox = sx * window.innerWidth / 100, oy = sy * window.innerHeight / 100;
      stage.style.setProperty('--dx', (pos[0] + ox) + 'px');
      stage.style.setProperty('--dy', (pos[1] + oy) + 'px');
      stage.style.setProperty('--rx', ((pos[0] + ox) / window.innerWidth * 100) + '%');
      stage.style.setProperty('--ry', ((pos[1] + oy) / window.innerHeight * 100) + '%');
      stage.style.setProperty('--fx', band(p, .74, .80, .88, .92).toFixed(3));
      stage.style.setProperty('--dr', Math.max(20, .42 * pos[2]).toFixed(1) + 'px');
      stage.style.setProperty('--gl', (1 - band(p, .56, .60, .64, .68) * .7 - band(p, .86, .9, 1.1, 1.2)).toFixed(3));
      stage.style.setProperty('--rot', (p * 120) + 'deg');

      /* leader lines from the stone to the numbers */
      var showLines = band(p, .60, .64, .72, .75);
      stage.style.setProperty('--lines', wide() ? showLines.toFixed(3) : 0);
      if (showLines > 0 && data.length && wide()) placeData(pos[0] + ox, pos[1] + oy, .42 * pos[2]);

      if (R) {
        R.set({ yaw: cur.yaw, pitch: cur.pitch, dist: cur.dist, focus: cur.focus, band: cur.band, claws: cur.claws, fire: cur.fire, spin: cur.spin, metal: metal,
          bg: [col[0] / 255 * 1.2, col[1] / 255 * 1.2, col[2] / 255 * 1.2] });
        R.draw(now / 1000);
        /* drop the resolution if frames are slow */
        if (lastT) { frames.push(now - lastT); if (frames.length > 40) { var avg = frames.reduce(function (a, b) { return a + b; }) / frames.length; frames = []; if (avg > 30) R.slower(); } }
        lastT = now;
      }

      var c = chapterOf(p);
      if (c !== chap) {
        chap = c;
        chaps.forEach(function (el) { el.classList.toggle('pj-is-on', +el.dataset.c === c); el.inert = +el.dataset.c !== c; });
        rail.forEach(function (b) { b.setAttribute('aria-current', +b.dataset.c === c); });
      }
      if (visible && !calm.matches) raf = requestAnimationFrame(frame);
    }

    function placeData(cx, cy, r) {
      var host = data[0].offsetParent || stage, hr = host.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      var angs = wide() ? [-58, -18, 22, 62] : [200, 160, 20, -20];
      var out = '';
      data.forEach(function (li, i) {
        var a = angs[i] * Math.PI / 180, ex = cx + Math.cos(a) * r, ey = cy + Math.sin(a) * r;
        var lx = cx + Math.cos(a) * (r + (wide() ? 120 : 60)) + (Math.cos(a) >= 0 ? 0 : -li.offsetWidth), ly = cy + Math.sin(a) * (r + (wide() ? 90 : 50)) - 18;
        lx = Math.max(12, Math.min(window.innerWidth - li.offsetWidth - 12, lx));
        li.style.left = (lx - (hr.left - sr.left)) + 'px'; li.style.top = (ly - (hr.top - sr.top)) + 'px';
        var ax = Math.cos(a) >= 0 ? lx - 8 : lx + li.offsetWidth + 8;
        out += '<line x1="' + ex.toFixed(1) + '" y1="' + ey.toFixed(1) + '" x2="' + ax.toFixed(1) + '" y2="' + (ly + 18).toFixed(1) + '"/><circle cx="' + ex.toFixed(1) + '" cy="' + ey.toFixed(1) + '" r="2.5"/>';
      });
      lines.innerHTML = out;
    }

    function ask() { p = progress(); if (!raf) raf = requestAnimationFrame(frame); }
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', function () { if (R) R.size(); ask(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) ask(); }).observe(sec);

    /* metal switch */
    [].slice.call(sec.querySelectorAll('.pj-metal button')).forEach(function (b) {
      b.addEventListener('click', function () {
        metalTo = METALS[b.dataset.metal] || METALS.yellow;
        [].slice.call(sec.querySelectorAll('.pj-metal button')).forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
        ask();
      });
    });
    /* chapter rail: jump to the middle of a chapter */
    rail.forEach(function (b) {
      b.addEventListener('click', function () {
        var c = +b.dataset.c, a = CH[c], z = c + 1 < CH.length ? CH[c + 1] : 1;
        var top = sec.getBoundingClientRect().top + window.scrollY, span = sec.offsetHeight - window.innerHeight;
        window.scrollTo({ top: top + span * (a + (z - a) * .45), behavior: calm.matches ? 'auto' : 'smooth' });
      });
    });
    ask();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
