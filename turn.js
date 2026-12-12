/* Paul Jewelers: "built to be handed down". A live pair of diamond stud earrings (ring.js with the band off,
   the pair mirrored and the posts on), white gold on plum. As you scroll they turn and tumble on the left,
   from the stones facing you to a close look along the side, while the text panel slides in from the right and stays.
   Stops in the Elementor editor (shows a photo); still with reduced motion. */
(function () {
  'use strict';
  var editor = /[?&](elementor-preview|action=elementor)/.test(location.search) || document.body.classList.contains('elementor-editor-active');
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function ease(t) { return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function start() {
    var sec = document.querySelector('.pj-turn'); if (!sec) return;
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canvas = sec.querySelector('.pj-turn__ring');
    var R = (!editor && canvas && window.PJRing) ? window.PJRing.create(canvas) : null;
    if (!R) { document.documentElement.classList.add('pj-no-gl'); return; }
    if (!calm) sec.classList.add('pj-is-live');
    /* p, yaw, pitch, dist, focus, spin */
    var K = [[0, 0, 1.15, 6.2, 1, 0], [.3, .8, .75, 5.9, 1, .5], [.6, 2.2, .3, 5.4, 1, 1.0], [.85, 3.3, .55, 4.9, 1, 1.4], [1, 3.8, .9, 4.6, 1, 1.8]];
    var cur = null, visible = true, raf = 0, t0 = performance.now();
    function cam(p) {
      for (var i = 1; i < K.length; i++) if (p <= K[i][0]) { var a = K[i - 1], b = K[i], t = ease((p - a[0]) / (b[0] - a[0])); return a.map(function (v, k) { return lerp(v, b[k], t); }); }
      return K[K.length - 1].slice();
    }
    function frame(now) {
      raf = 0;
      var r = sec.getBoundingClientRect(), vh = window.innerHeight;
      var p = calm ? .25 : clamp(-r.top / Math.max(1, r.height - vh));
      var k = cam(p), wide = window.innerWidth > 800;
      var target = { yaw: k[1] + (calm ? 0 : Math.sin((now - t0) / 2400) * .08), pitch: k[2], dist: k[3] * (wide ? 1 : 1.45), focus: k[4], spin: k[5] };
      if (!cur) cur = target; else for (var key in target) cur[key] = lerp(cur[key], target[key], .12);
      sec.style.setProperty('--tp', calm ? 1 : ease(clamp((vh - r.top) / (vh * .7))).toFixed(4));
      R.set({ yaw: cur.yaw, pitch: cur.pitch, dist: cur.dist, focus: cur.focus, spin: cur.spin, band: 0, claws: 1, pair: 1, fire: .45, metal: [.88, .88, .9], bg: [.12, .05, .11] });
      R.draw(now / 1000);
      if (visible && !calm) raf = requestAnimationFrame(frame);
    }
    function ask() { if (!raf) raf = requestAnimationFrame(frame); }
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', function () { R.size(); ask(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) ask(); }).observe(sec);
    ask();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
