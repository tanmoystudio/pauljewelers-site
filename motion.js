/* Paul Jewelers: all motion lives here.
   Needs gsap + ScrollTrigger. Everything is attached by class name, nothing by attribute.
   Nothing is hidden in CSS, so if this file fails to load, or while you edit in Elementor, the page is complete and readable. */
(function () {
  'use strict';

  function start() {
    var body = document.body, root = document.documentElement;
    var all = function (s, p) { return Array.prototype.slice.call((p || document).querySelectorAll(s)); };
    var one = function (s, p) { return (p || document).querySelector(s); };

    /* ---- Never run inside the Elementor editor ---- */
    var editing = body.classList.contains('elementor-editor-active') ||
      /[?&](elementor-preview|action=elementor)/.test(location.search) ||
      (window.elementorFrontend && elementorFrontend.isEditMode && elementorFrontend.isEditMode());
    if (editing) return;

    /* ---- Works without GSAP: header, menu, reviews ---- */
    var onScroll = function () { root.classList.toggle('pj-is-scrolled', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();


    /* ---- Reviews coverflow ----
       Cards sit in a 3D row: the one in front is flat, the others turn away, shrink and blur.
       Drag (with a fling), the arrow buttons, the dots, or the arrow keys move between them. */
    all('.pj-reviews').forEach(function (sec) {
      var flow = one('.pj-flow', sec), list = one('.pj-flow__list', sec);
      if (!flow || !list) return;
      var items = all('.pj-flow__item', list), dots = all('.pj-flow__dot', sec);
      var prev = one('.pj-flow__prev', sec), next = one('.pj-flow__next', sec), bar = one('.pj-flow__bar span', sec);
      var n = items.length; if (n < 2) return;
      var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
      var pos = 0, vel = 0, target = 0, index = 0, w = 380, raf = 0, drag = null;
      flow.classList.add('pj-is-flow');

      function size() {
        w = Math.min(440, flow.clientWidth - 40);
        var h = 0;
        items.forEach(function (it) { it.style.width = w + 'px'; it.style.marginLeft = (-w / 2) + 'px'; it.style.height = ''; });
        items.forEach(function (it) { h = Math.max(h, one('.pj-flow__card', it).offsetHeight); });
        items.forEach(function (it) { it.style.height = h + 'px'; });
        flow.style.height = (h + 24) + 'px';
        paint();
      }
      function paint() {
        var reduce = calm.matches;
        items.forEach(function (it, i) {
          var d = i - pos, a = Math.abs(d), s = d < 0 ? -1 : 1;
          var x = reduce ? d * (w + 16) : s * Math.min(a, 1) * w * 0.62 + Math.max(0, a - 1) * w * 0.3 * s;
          var ry = reduce ? 0 : Math.max(-1.4, Math.min(1.4, d)) * -38;
          var sc = reduce ? 1 : 1 - Math.min(a, 2) * 0.12;
          var z = reduce ? 0 : -Math.min(a, 2) * 120;
          it.style.transform = 'translateX(' + x + 'px) translateZ(' + z + 'px) rotateY(' + ry + 'deg) scale(' + sc + ')';
          it.style.opacity = Math.max(0, 1 - a * (reduce ? 1 : 0.38));
          it.style.zIndex = 100 - Math.round(a * 10);
          it.style.filter = reduce ? '' : 'blur(' + (Math.min(a, 2) * 1.6) + 'px)';
          var glow = one('.pj-flow__glow', it), quote = one('.pj-flow__quote', it), mark = one('.pj-flow__mark', it);
          if (!reduce) { glow.style.transform = 'translateX(' + d * 18 + 'px)'; quote.style.transform = 'translateX(' + d * -26 + 'px)'; mark.style.transform = 'translateX(' + d * -12 + 'px)'; }
        });
        if (bar) bar.style.width = (pos / (n - 1) * 100) + '%';
      }
      function tick() {
        // spring toward the target card (stiffness 140, damping 17)
        var dt = 1 / 60;
        for (var k = 0; k < 2; k++) { var f = -140 * (pos - target) - 17 * vel; vel += f * dt / 2; pos += vel * dt / 2; }
        paint();
        if (Math.abs(pos - target) < 0.0005 && Math.abs(vel) < 0.001) { pos = target; vel = 0; paint(); raf = 0; return; }
        raf = requestAnimationFrame(tick);
      }
      function mark(t) {
        index = t;
        items.forEach(function (it, i) { it.setAttribute('aria-hidden', i !== t); });
        dots.forEach(function (d, i) { d.setAttribute('aria-current', i === t); });
        if (prev) prev.disabled = t === 0;
        if (next) next.disabled = t === n - 1;
      }
      function go(t, v) {
        t = Math.max(0, Math.min(n - 1, t));
        if (pinned) {
          // pinned to the page scroll: scroll to the spot that shows this card
          mark(t);
          window.scrollTo({ top: pinStart() + t / (n - 1) * travel + 1, behavior: calm.matches ? 'auto' : 'smooth' });
          return;
        }
        index = t; target = t;
        items.forEach(function (it, i) { it.setAttribute('aria-hidden', i !== t); });
        dots.forEach(function (d, i) { d.setAttribute('aria-current', i === t); });
        if (prev) prev.disabled = t === 0;
        if (next) next.disabled = t === n - 1;
        if (calm.matches) { pos = t; vel = 0; paint(); return; }
        if (typeof v === 'number') vel = v;
        if (!raf) raf = requestAnimationFrame(tick);
      }
      if (prev) prev.addEventListener('click', function () { go(index - 1); });
      if (next) next.addEventListener('click', function () { go(index + 1); });
      dots.forEach(function (d, i) { d.addEventListener('click', function () { go(i); }); });
      flow.addEventListener('keydown', function (e) {
        var k = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: n - 1 }[e.key];
        if (k !== undefined) { e.preventDefault(); go(k); }
      });
      flow.addEventListener('pointerdown', function (e) {
        if (calm.matches || e.button > 0) return;
        flow.setPointerCapture(e.pointerId);
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        drag = { x: e.clientX, p: pos, t: performance.now(), last: pos, v: 0, moved: false };
        flow.classList.add('pj-is-grabbing');
      });
      flow.addEventListener('pointermove', function (e) {
        if (!drag) return;
        var np = drag.p - (e.clientX - drag.x) / (w * 0.62);
        np = Math.max(-0.4, Math.min(n - 0.6, np));
        var now = performance.now();
        drag.v = (np - drag.last) / Math.max(1, now - drag.t) * 1000; drag.t = now; drag.last = np;
        if (Math.abs(e.clientX - drag.x) > 4) drag.moved = true;
        pos = np; paint();
      });
      function up() {
        if (!drag) return;
        var d = drag; drag = null; flow.classList.remove('pj-is-grabbing');
        if (!d.moved) { go(index); return; }
        go(Math.round(pos + d.v * 0.12), d.v);
      }
      flow.addEventListener('pointerup', up);
      flow.addEventListener('pointercancel', up);
      /* Horizontal scroll: on screens tall enough, the section pins while you scroll down
         and the cards turn past one by one. A sideways trackpad swipe moves them too. */
      var shell = document.createElement('div'), pinned = false, travel = 0, topGap = 0;
      shell.className = 'pj-reviews-pin';
      sec.parentNode.insertBefore(shell, sec); shell.appendChild(sec);
      function pinStart() { return shell.getBoundingClientRect().top + window.scrollY - topGap; }
      function follow() {
        if (!pinned || drag) return;
        var p = Math.max(0, Math.min(1, (topGap - shell.getBoundingClientRect().top) / travel));
        target = p * (n - 1);
        var r = Math.round(target); if (r !== index) mark(r);
        if (calm.matches) { pos = target; paint(); } else if (!raf) raf = requestAnimationFrame(tick);
      }
      function layout() {
        sec.classList.remove('pj-is-stuck'); shell.style.height = ''; sec.style.top = '';
        size();
        pinned = window.innerHeight >= 520 && !calm.matches;
        if (pinned) {
          sec.classList.add('pj-is-stuck'); size();
          var head = one('.pj-header'), hh = head ? head.offsetHeight : 0;
          var room = window.innerHeight - hh - 16, h = sec.offsetHeight;
          if (h > room) { pinned = false; sec.classList.remove('pj-is-stuck'); size(); }
          else {
            topGap = hh + 8 + Math.max(0, (room - h) / 2);
            travel = (n - 1) * Math.max(240, window.innerHeight * 0.42);
            sec.style.top = topGap + 'px';
            shell.style.height = (h + travel) + 'px';
          }
        }
        if (pinned) follow(); else { pos = target = index; vel = 0; paint(); }
      }
      window.addEventListener('scroll', follow, { passive: true });
      var wheelEnd = 0;
      flow.addEventListener('wheel', function (e) {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        pos = Math.max(-0.3, Math.min(n - 0.7, pos + e.deltaX / (w * 0.62))); vel = 0; paint();
        clearTimeout(wheelEnd);
        wheelEnd = setTimeout(function () { var t = Math.round(pos); if (pinned) go(t); else go(t, 0); }, 120);
      }, { passive: false });
      window.addEventListener('resize', layout);
      window.addEventListener('load', layout);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
      mark(0); layout();
    });

    /* ---- Gifting: the ring box opens as you scroll, then the ring rises out of the cushion ---- */
    all('.pj-rb').forEach(function (rb) {
      var stage = rb.parentNode, calm = window.matchMedia('(prefers-reduced-motion: reduce)'), ticking = false;
      function ease(t) { return 1 - Math.pow(1 - t, 3); }
      function clamp(t) { return Math.max(0, Math.min(1, t)); }
      function draw() {
        ticking = false;
        if (calm.matches) { rb.style.removeProperty('--pj-open'); rb.style.removeProperty('--pj-rise'); rb.classList.add('pj-is-open'); return; }
        var r = stage.getBoundingClientRect(), vh = window.innerHeight;
        // follows the box itself (it sits 60% down its frame): closed as it enters, fully open by 42% of the screen
        var y = r.top + r.height * 0.6;
        var p = clamp((vh * 0.92 - y) / (vh * 0.5));
        var open = ease(clamp(p / 0.75)), rise = ease(clamp((p - 0.45) / 0.5));
        rb.style.setProperty('--pj-open', open.toFixed(4));
        rb.style.setProperty('--pj-rise', rise.toFixed(4));
        rb.style.setProperty('--pj-glint', rise > 0.98 ? 1 : 0);
        rb.classList.toggle('pj-is-open', rise > 0.98);
      }
      function ask() { if (!ticking) { ticking = true; requestAnimationFrame(draw); } }
      window.addEventListener('scroll', ask, { passive: true });
      window.addEventListener('resize', ask);
      draw();
    });

    /* ---- Shop the look: dots on the photo pick a piece; the looks scroll sideways ---- */
    all('.pj-looks').forEach(function (sec) {
      var track = one('.pj-looks__track', sec), looks = all('.pj-look', sec), dots = all('.pj-looks__dot', sec);
      var prev = one('.pj-looks__prev', sec), next = one('.pj-looks__next', sec), at = 0;
      looks.forEach(function (lk) {
        var spots = all('.pj-spot', lk), chips = all('.pj-look__chip', lk), pieces = all('.pj-piece', lk);
        function pick(i) {
          spots.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.i == i); });
          chips.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.i == i); });
          pieces.forEach(function (p) { p.classList.toggle('pj-is-on', p.dataset.i == i); });
        }
        spots.concat(chips).forEach(function (b) { b.addEventListener('click', function () { pick(b.dataset.i); }); });
      });
      function goTo(i) {
        i = Math.max(0, Math.min(looks.length - 1, i));
        track.scrollTo({ left: looks[i].offsetLeft - track.offsetLeft, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
      function mark() {
        at = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
        dots.forEach(function (d, k) { d.setAttribute('aria-current', k === at); });
        looks.forEach(function (lk, k) { lk.setAttribute('aria-hidden', k !== at); lk.inert = k !== at; });
        if (prev) prev.disabled = at === 0;
        if (next) next.disabled = at === looks.length - 1;
      }
      if (prev) prev.addEventListener('click', function () { goTo(at - 1); });
      if (next) next.addEventListener('click', function () { goTo(at + 1); });
      dots.forEach(function (d, k) { d.addEventListener('click', function () { goTo(k); }); });
      track.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); goTo(at + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(at - 1); }
      });
      var t = 0; track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(mark, 60); }, { passive: true });
      window.addEventListener('resize', function () { goTo(at); });
      mark();
    });

    /* ---- Carousels ----
       4 cards across on desktop, 2 on phones (set in CSS). On screens at least 520px tall the carousel pins
       while you scroll down and moves one card at a time; otherwise it's a swipeable row with snap points. */
    var tallEnough = window.matchMedia('(min-height: 520px)');
    var calmMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    all('.pj-rail').forEach(function (rail) {
      var track = one('.pj-rail__track', rail), prev = one('.pj-rail__prev', rail), next = one('.pj-rail__next', rail), bar = one('.pj-rail__bar span', rail);
      if (!track) return;
      var cards = all('.pj-card', track), pinned = false, steps = 0, stepPx = 0, travel = 0, idx = 0;
      function per() { return parseInt(getComputedStyle(track).getPropertyValue('--pj-per'), 10) || 4; }
      function gap() { return parseFloat(getComputedStyle(track).columnGap) || 16; }
      function setBar(at, total, visible) {
        if (prev) prev.disabled = at <= 0;
        if (next) next.disabled = at >= total;
        if (bar) { var share = Math.min(1, visible / cards.length); bar.style.width = share * 100 + '%'; bar.style.transform = 'translateX(' + (total ? at / total : 0) * (1 / share - 1) * 100 + '%)'; }
      }
      function layout() {
        pinned = tallEnough.matches && !calmMotion.matches;
        rail.classList.toggle('pj-is-hscroll', pinned);
        rail.style.height = ''; rail.style.removeProperty('--pj-pic-max');
        steps = Math.max(0, cards.length - per());
        stepPx = cards.length ? cards[0].getBoundingClientRect().width + gap() : 0;
        if (pinned) {
          /* Keep the whole card, with its name, price and link, on screen.
             Shrink the photos until everything fits; if it still can't fit, fall back to the swipe row. */
          var pin = one('.pj-rail__pin', rail), cs = getComputedStyle(pin);
          var avail = pin.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
          var first = pin.firstElementChild, last = pin.lastElementChild;
          var used = function () { return last.getBoundingClientRect().bottom - first.getBoundingClientRect().top; };
          var picMax = one('.pj-card__pic', cards[0]).offsetHeight;
          for (var k = 0; k < 4; k++) {
            var over = used() - avail;
            if (over <= 0) break;
            picMax = Math.floor(picMax - over - 4);
            rail.style.setProperty('--pj-pic-max', Math.max(120, picMax) + 'px');
          }
          if (used() > avail + 2) {
            pinned = false; rail.classList.remove('pj-is-hscroll'); rail.style.removeProperty('--pj-pic-max');
          } else {
            travel = steps * Math.max(260, window.innerHeight * 0.45);
            rail.style.height = window.innerHeight + travel + 'px';
          }
        }
        idx = -1; update();
      }
      function update() {
        if (pinned) {
          var p = travel ? Math.min(1, Math.max(0, -rail.getBoundingClientRect().top / travel)) : 0;
          var n = Math.round(p * steps);
          if (n !== idx) { var first = idx < 0; idx = n; track.scrollTo({ left: idx * stepPx, behavior: first || calmMotion.matches ? 'auto' : 'smooth' }); }
          setBar(idx, steps, per());
        } else {
          var at = stepPx ? Math.round(track.scrollLeft / stepPx) : 0;
          idx = at;
          setBar(at, steps, per());
        }
      }
      function go(dir) {
        if (pinned) {
          var target = Math.min(steps, Math.max(0, idx + dir));
          var top = window.scrollY + rail.getBoundingClientRect().top + (steps ? target / steps : 0) * travel;
          window.scrollTo({ top: top, behavior: calmMotion.matches ? 'auto' : 'smooth' });
        } else {
          track.scrollBy({ left: dir * stepPx, behavior: calmMotion.matches ? 'auto' : 'smooth' });
        }
      }
      if (prev) prev.addEventListener('click', function () { go(-1); });
      if (next) next.addEventListener('click', function () { go(1); });
      track.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      });
      /* Tabbing to a card that's off to the side brings it into view */
      track.addEventListener('focusin', function (e) {
        if (!pinned) return;
        var k = cards.indexOf(e.target.closest('.pj-card')); if (k < 0) return;
        var want = Math.min(steps, Math.max(0, k - per() + 1, Math.min(idx, k)));
        if (want !== idx) window.scrollTo({ top: window.scrollY + rail.getBoundingClientRect().top + (steps ? want / steps : 0) * travel });
      });
      track.addEventListener('scroll', update, { passive: true });
      window.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', layout);
      window.addEventListener('load', layout);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
      layout();
    });

    /* ---- Hero videos: play one after another, crossfading. Off for reduced motion and data saver. ---- */
    (function () {
      var hero = one('.pj-hero'), vids = all('.pj-hero__video', hero || document), btn = one('.pj-hero__pause');
      if (!hero || !vids.length) return;
      var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var saver = navigator.connection && navigator.connection.saveData;
      if (calm || saver) {
        vids.forEach(function (v) { v.autoplay = false; v.pause(); v.style.display = 'none'; });
        return;
      }
      var now = 0, stopped = false, fading = false;
      var begin = vids.map(function (v) { var m = /#t=([\d.]+)/.exec(v.currentSrc || v.src); return m ? +m[1] : 0; });
      var stop = vids.map(function (v) { var m = /#t=[\d.]+,([\d.]+)/.exec(v.currentSrc || v.src); return m ? +m[1] : 0; });
      vids.forEach(function (v) { v.muted = true; v.loop = vids.length < 2; });
      hero.classList.add('pj-has-video');
      function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      function swap() {
        if (vids.length < 2) return;
        var from = now, to = (now + 1) % vids.length, a = vids[from], b = vids[to];
        if (fading || b.readyState < 2) { if (a.ended) { a.currentTime = begin[from]; play(a); } return; }
        fading = true; now = to; b.currentTime = begin[to]; play(b);
        /* The first video stays underneath; the one on top fades in and out */
        if (to) b.style.opacity = 1; else a.style.opacity = 0;
        setTimeout(function () { a.pause(); fading = false; }, 1300);
      }
      vids.forEach(function (v, k) {
        if (k) v.preload = 'auto';
        v.addEventListener('timeupdate', function () { if (k === now && v.duration && (stop[k] || v.duration) - v.currentTime < 1.3) swap(); });
        v.addEventListener('ended', function () { if (k === now) swap(); });
      });
      play(vids[0]);
      if (btn) btn.addEventListener('click', function () {
        stopped = !stopped;
        if (stopped) vids.forEach(function (v) { v.pause(); }); else play(vids[now]);
        btn.textContent = stopped ? 'Play video' : 'Pause video';
      });
      /* Don't spend battery once the hero is off screen */
      if ('IntersectionObserver' in window) new IntersectionObserver(function (e) {
        if (stopped) return;
        if (e[0].isIntersecting) play(vids[now]); else vids.forEach(function (v) { v.pause(); });
      }).observe(hero);
    })();

    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.registerPlugin(ScrollTrigger);
    var small = window.matchMedia('(max-width: 767px)').matches;
    var narrow = window.matchMedia('(max-width: 1024px)').matches;
    var wide = window.matchMedia('(min-width: 1025px) and (min-height: 600px)');

    /* cubic-bezier(0.22, 1, 0.36, 1) as a GSAP ease */
    var ease = (function (x1, y1, x2, y2) {
      var f = function (a, b, t) { return ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t; };
      return function (x) {
        if (x <= 0) return 0; if (x >= 1) return 1;
        var lo = 0, hi = 1, t = x;
        for (var k = 0; k < 24; k++) { if (f(x1, x2, t) < x) lo = t; else hi = t; t = (lo + hi) / 2; }
        return f(y1, y2, t);
      };
    })(0.22, 1, 0.36, 1);

    /* Play once, when 20% of the element is showing */
    function reveal(el, prepare, play) {
      if (prepare) prepare();
      ScrollTrigger.create({ trigger: el, start: '20% bottom', once: true, onEnter: play });
    }

    /* Scrubbed progress, 0 to 1, between two scroll positions */
    function scrub(el, startAt, endAt, fn) {
      ScrollTrigger.create({ trigger: el, start: startAt, end: endAt,
        onUpdate: function (s) { fn(s.progress); },
        onRefresh: function (s) { fn(s.progress); } });
    }

    /* ---- Section 6: pinned hallmark. First, because it changes the page height. ---- */
    var hm = one('.pj-hallmark'), pinReady = false;
    function setPin() { if (hm) hm.classList.toggle('pj-is-pinned', wide.matches); }
    if (hm) {
      setPin();
      var steps = all('.pj-step', hm), marks = all('.pj-band .pj-mark', hm), light = one('.pj-band__light', hm);
      var spots = [0, -348, 0, 358, 0], drop = [0, 26, 0, 28, 0], last = -1;
      var readStep = function (p) {
        if (!wide.matches) return;
        var n = Math.min(4, Math.floor(p * 5));
        if (n === last) return; last = n;
        steps.forEach(function (s) { s.classList.toggle('pj-is-on', s.classList.contains('pj-step--' + n)); });
        marks.forEach(function (m, k) {
          m.classList.toggle('pj-is-on', n === k + 1 || n === 4);
          m.classList.toggle('pj-is-read', n > k + 1);
        });
        if (light) gsap.to(light, { x: spots[n], y: drop[n], opacity: n === 0 ? 0.35 : 0.9, duration: 1, ease: ease, overwrite: true });
      };
      scrub(hm, 'top top', 'bottom bottom', readStep);
      wide.addEventListener('change', function () { setPin(); last = -1; ScrollTrigger.refresh(); });
    }

    /* ---- Headings: lines rise from behind a mask. Text is split now and put back afterwards. ---- */
    function splitLines(el) {
      var html = el.innerHTML, words = el.textContent.trim().split(/\s+/), tops = [], lines = [];
      el.setAttribute('aria-label', el.textContent.trim());
      el.innerHTML = words.map(function (w) { return '<span style="display:inline-block">' + w.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>'; }).join(' ');
      all('span', el).forEach(function (s) {
        var t = s.offsetTop, k = tops.indexOf(t);
        if (k < 0) { tops.push(t); lines.push([s.innerHTML]); } else lines[k].push(s.innerHTML);
      });
      el.innerHTML = lines.map(function (l) { return '<span class="pj-line" aria-hidden="true"><span class="pj-line__in">' + l.join(' ') + '</span></span>'; }).join('');
      return { inner: all('.pj-line__in', el), undo: function () { el.innerHTML = html; el.removeAttribute('aria-label'); } };
    }
    function headings() {
      all('.pj-lines').forEach(function (box) {
        /* In Elementor the class sits on the widget wrapper, so find the real heading inside it */
        var el = /^(H[1-6]|P)$/.test(box.tagName) ? box : one('h1,h2,h3,h4,p', box);
        if (!el) return;
        if (el.getBoundingClientRect().bottom < 0) return;
        var parts = splitLines(el);
        gsap.set(parts.inner, { yPercent: 115 });
        ScrollTrigger.create({ trigger: el, start: '20% bottom', once: true, onEnter: function () {
          gsap.to(parts.inner, { yPercent: 0, duration: 0.8, stagger: 0.09, ease: ease, onComplete: parts.undo });
        } });
      });
    }

    /* ---- Paragraphs: fade up 24px ---- */
    all('.pj-fade').forEach(function (el) {
      reveal(el, function () { gsap.set(el, { y: 24, opacity: 0 }); },
        function () { gsap.to(el, { y: 0, opacity: 1, duration: 0.7, ease: ease, clearProps: 'transform,opacity' }); });
    });

    /* ---- Hero glass cards: rise one after another ---- */
    all('.pj-rise').forEach(function (el, n) {
      gsap.set(el, { y: 24, opacity: 0 });
      gsap.to(el, { y: 0, opacity: 1, duration: 0.7, delay: 0.25 + n * 0.12, ease: ease, clearProps: 'transform,opacity' });
    });

    /* ---- Images: uncover. The bench photo opens sideways, the rest open upwards. ---- */
    all('.pj-uncover').forEach(function (el) {
      var side = !!el.closest('.pj-bench');
      var shut = side ? 'inset(0% 100% 0% 0%)' : 'inset(100% 0% 0% 0%)';
      var wait = 0;
      reveal(el, function () { gsap.set(el, { clipPath: shut }); },
        function () { gsap.to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, delay: wait, ease: ease, clearProps: 'clipPath' }); });
    });

    /* ---- Category windows: open like an eye ---- */
    all('.pj-iris').forEach(function (el, k) {
      var win = one('.pj-cat__window', el) || el;
      reveal(el, function () { gsap.set(win, { clipPath: 'circle(0% at 50% 50%)' }); },
        function () { gsap.to(win, { clipPath: 'circle(51% at 50% 50%)', duration: 0.8, delay: (k % 3) * 0.09, ease: ease, clearProps: 'clipPath' }); });
    });

    /* ---- Statement: words brighten with the scroll ---- */
    all('.pj-words').forEach(function (box) {
      var el = /^(H[1-6]|P)$/.test(box.tagName) ? box : (one('h1,h2,h3,p', box) || box);
      var text = el.textContent.trim();
      el.innerHTML = text.split(/\s+/).map(function (w) { return '<span class="pj-word">' + w + '</span>'; }).join(' ');
      var w = all('.pj-word', el);
      scrub(el, 'top 85%', 'bottom 45%', function (p) {
        w.forEach(function (s, k) { s.style.opacity = Math.max(0.22, Math.min(1, p * (w.length + 3) - k)); });
      });
    });

    /* ---- Parallax ---- */
    var k = small ? 0.4 : 1;
    function move(el, sec, startAt, endAt, from, to) {
      if (!el || !sec) return;
      scrub(sec, startAt, endAt, function (p) { gsap.set(el, { y: (from + (to - from) * p) * sec.offsetHeight * k }); });
    }
    var hero = one('.pj-hero');
    if (hero) { /* three layers, three speeds */
      move(one('.pj-layer-back', hero), hero, 'top top', 'bottom top', 0, 0.075);
      move(one('.pj-layer-mid', hero), hero, 'top top', 'bottom top', 0, narrow ? 0 : -0.1);
      move(one('.pj-layer-front', hero), hero, 'top top', 'bottom top', 0, 0.03);
    }
    var foot = one('.pj-footer');
    if (foot) move(one('.pj-layer-back', foot), foot, 'top bottom', 'bottom bottom', -0.07, 0);
    all('.pj-drift').forEach(function (el) {
      scrub(el, 'top bottom', 'bottom top', function (p) { gsap.set(el, { y: (0.5 - p) * 70 * k }); });
    });

    /* ---- Hanging pieces swing once, like an earring that's just been put down ---- */
    all('.pj-swing').forEach(function (el) {
      gsap.set(el, { transformOrigin: '50% 0%' });
      reveal(el, function () { gsap.set(el, { rotation: -5 }); },
        function () { gsap.to(el, { rotation: 0, duration: 1.3, ease: 'elastic.out(1.1, 0.45)' }); });
    });

    /* ---- Price: the total inside the ring grows as each line of the bill arrives.
       It adds up whatever amounts are written in the bill, and ends on the figure already in the HTML. ---- */
    var total = one('.pj-total'), bills = all('.pj-bill');
    if (total && bills.length && !small) {
      var out = one('.elementor-heading-title,p', total) || total, finalText = out.textContent;
      var sum = 0, counter = { v: 0 };
      var rupees = function (el) { return parseInt(el.textContent.replace(/[^\d]/g, ''), 10) || 0; };
      out.textContent = '₹0';
      bills.forEach(function (row, n) {
        sum += rupees(one('.pj-amount', row)); var upTo = sum;
        ScrollTrigger.create({ trigger: row, start: n === bills.length - 1 ? '20% 92%' : '20% 80%', once: true, onEnter: function () {
          gsap.to(counter, { v: upTo, duration: 1.1, ease: ease, overwrite: true,
            onUpdate: function () { out.textContent = '₹' + Math.round(counter.v).toLocaleString('en-IN'); },
            onComplete: function () { if (n === bills.length - 1) out.textContent = finalText; } });
        } });
      });
    }

    /* ---- Bridal: the lit photograph comes up over the dark one ---- */
    var br = one('.pj-bridal'), lit = one('.pj-bridal__lit');
    if (br && lit) {
      var both = all('.pj-bridal__images img', br);
      scrub(br, 'top 75%', narrow ? 'top 5%' : 'top top', function (p) {
        var r = 12 + p * 110;
        var m = p >= 1 ? 'none' : 'radial-gradient(ellipse at 68% 40%, #000 ' + Math.max(0, r - 45) + '%, rgba(0,0,0,' + (p * p) + ') ' + r + '%)';
        lit.style.webkitMaskImage = m; lit.style.maskImage = m; lit.style.opacity = Math.min(1, p * 1.25);
      });
      scrub(br, 'top bottom', 'bottom top', function (p) { gsap.set(both, { y: (p - 0.5) * 0.12 * br.offsetHeight * k }); });
    }

    /* Split headings once the real font is in, so lines break in the right places */
    var split = false, go = function () { if (split) return; split = true; headings(); ScrollTrigger.refresh(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    setTimeout(go, 900);
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
