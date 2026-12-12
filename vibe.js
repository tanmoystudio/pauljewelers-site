/* Paul Jewelers: carries the story's mood through the rest of the page.
   - The page colour shifts gently from section to section, like the story's stage.
   - A soft light follows the pointer across the dark panels.
   - Small star glints twinkle on product photos.
   - A thin progress line runs along the top.
   Plain JS, no library. Stops in the Elementor editor; calmer with reduced motion. */
(function () {
  'use strict';
  if (/[?&](elementor-preview|action=elementor)/.test(location.search) || document.body.classList.contains('elementor-editor-active')) return;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function all(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }

  function start() {
    var root = document.documentElement;

    /* light that follows the pointer */
    if (fine && !calm) all('.pj-scene--piece .pj-scene__media, .pj-scene--words .pj-scene__media').forEach(function (el) {
      var l = document.createElement('span'); l.className = 'pj-lightspot'; l.setAttribute('aria-hidden', 'true');
      el.appendChild(l); el.classList.add('pj-has-light');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });

    /* glints on product photos */
    var spots = [[-.35, -.25, 0, 1], [.3, -.05, 1.1, .8], [-.05, .3, 2.2, .7]];
    all('.pj-scene--piece .pj-scene__media').forEach(function (pic, n) {
      var g = document.createElement('div'); g.className = 'pj-glints pj-glints--mini'; g.setAttribute('aria-hidden', 'true');
      spots.forEach(function (s, k) {
        var i = document.createElement('i');
        i.style.cssText = '--gx:' + s[0] + ';--gy:' + s[1] + ';--gd:' + ((s[2] + n * .37) % 3.6).toFixed(2) + 's;--gs:' + s[3];
        g.appendChild(i);
      });
      pic.appendChild(g);
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('pj-in', e.isIntersecting); }); }, { threshold: .35 });
      all('.pj-glints--mini').forEach(function (g) { io.observe(g.parentNode); });
    }

    /* scroll: page tone, progress */
    var bar = document.querySelector('.pj-progress span'), toned = all('[data-tone]'), tone = '', ticking = false;
    function draw() {
      ticking = false;
      var vh = window.innerHeight, doc = document.documentElement;
      if (bar) bar.style.transform = 'scaleX(' + (window.scrollY / Math.max(1, doc.scrollHeight - vh)).toFixed(4) + ')';
      var mid = vh * .5, t = '';
      for (var i = 0; i < toned.length; i++) { var b = toned[i].getBoundingClientRect(); if (b.top <= mid && b.bottom >= mid) { t = toned[i].dataset.tone; break; } }
      if (t !== tone) { tone = t; root.style.setProperty('--pj-pearl', t || '#100810'); }
    }
    function ask() { if (!ticking) { ticking = true; requestAnimationFrame(draw); } }
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    draw();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
