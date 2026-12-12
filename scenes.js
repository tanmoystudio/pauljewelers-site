/* Paul Jewelers: scenes, one piece at a time.
   Each scene is taller than the screen and pins while you scroll through it. Its photo grows from a small
   rounded tile into place (--g), then its words come in (--t). Plain JS, no library.
   In the Elementor editor and with reduced motion, every scene simply shows its finished state. */
(function () {
  'use strict';
  var editor = /[?&](elementor-preview|action=elementor)/.test(location.search) || document.body.classList.contains('elementor-editor-active');
  if (editor || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function start() {
    var wrap = document.querySelector('.pj-scenes'); if (!wrap) return;
    wrap.classList.add('pj-is-live');
    var scenes = [].slice.call(wrap.querySelectorAll('.pj-scene')), ticking = false;
    function draw() {
      ticking = false;
      var vh = window.innerHeight;
      scenes.forEach(function (sc) {
        var r = sc.getBoundingClientRect();
        if (r.bottom < -50 || r.top > vh + 50) return;
        /* 0 when the scene's top reaches the bottom of the screen, 1 once it has been pinned for a while */
        var p = clamp((vh - r.top) / (vh + (r.height - vh) * .55));
        var g = ease(clamp((p - .15) / .6)), t = ease(clamp((p - .55) / .35));
        if (sc.classList.contains('pj-scene--visit')) { g = 1; t = ease(clamp((p - .3) / .5)); }
        sc.style.setProperty('--g', g.toFixed(4));
        sc.style.setProperty('--t', t.toFixed(4));
      });
    }
    /* collection entrance: tiles drop from the top one by one, then the card rises */
    var drop = document.querySelector('.pj-drop');
    if (drop) drop.classList.add('pj-is-live');
    function dropDraw() {
      if (!drop) return;
      var r = drop.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -50 || r.top > vh + 50) return;
      /* starts while the section is still coming up, finishes before it unpins */
      /* nothing moves until the section has reached the top of the screen and pinned */
      var p = clamp(-r.top / (r.height - vh));
      for (var i = 0; i < 4; i++) drop.style.setProperty('--d' + i, ease(clamp((p - .04 - i * .12) / .3)).toFixed(4));
      drop.style.setProperty('--c', ease(clamp((p - .56) / .26)).toFixed(4));
    }
    /* closing bento: left pieces slide in from the left, the tall photo from the right */
    var bento = document.querySelector('.pj-bento');
    if (bento) bento.classList.add('pj-is-live');
    function bentoDraw() {
      if (!bento) return;
      var vh = window.innerHeight;
      /* each piece slides in as it comes into view */
      [['.pj-bento__card', '--l0'], ['.pj-bento__tall', '--r0'], ['.pj-bento__wide', '--l1']].forEach(function (d) {
        var el = bento.querySelector(d[0]); if (!el) return;
        var r = el.getBoundingClientRect();
        bento.style.setProperty(d[1], ease(clamp((vh * .98 - r.top) / (vh * .5))).toFixed(4));
      });
    }
    /* founder's note, pinned: the words and the photo slide down from the top, then the picture rises from the bottom.
       Values ease toward the scroll position each frame, so the motion stays smooth. */
    var note = document.querySelector('.pj-note'), nq, np, nw, nCur = [0, 0, 0], nTo = [0, 0, 0], nRaf = 0;
    if (note) {
      note.classList.add('pj-is-live');
      nq = note.querySelector('.pj-note__quote'); np = note.querySelector('.pj-note__photo'); nw = note.querySelector('.pj-note__wide');
    }
    function noteStep() {
      nRaf = 0;
      var moving = false;
      for (var i = 0; i < 3; i++) {
        nCur[i] += (nTo[i] - nCur[i]) * .14;
        if (Math.abs(nTo[i] - nCur[i]) > .001) moving = true; else nCur[i] = nTo[i];
      }
      nq.style.setProperty('--s', nCur[0].toFixed(4)); np.style.setProperty('--s', nCur[1].toFixed(4)); nw.style.setProperty('--s', nCur[2].toFixed(4));
      if (moving) nRaf = requestAnimationFrame(noteStep);
    }
    function noteDraw() {
      if (!note) return;
      var r = note.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -50 || r.top > vh + 50) return;
      if (window.innerWidth <= 800) {
        /* phones: not pinned; each piece comes in as it scrolls into view */
        nTo = [nq, np, nw].map(function (el) { return ease(clamp((vh * .95 - el.getBoundingClientRect().top) / (vh * .4))); });
        if (!nRaf) nRaf = requestAnimationFrame(noteStep);
        return;
      }
      var p = clamp(-r.top / Math.max(1, r.height - vh));
      nTo = [ease(clamp((p - .02) / .3)), ease(clamp((p - .12) / .3)), ease(clamp((p - .48) / .34))];
      if (!nRaf) nRaf = requestAnimationFrame(noteStep);
    }
    var _draw = draw; draw = function () { _draw(); dropDraw(); bentoDraw(); noteDraw(); };
    function ask() { if (!ticking) { ticking = true; requestAnimationFrame(draw); } }
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    draw();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
