/* Paul Jewelers: header and mobile menu.
   - The bar tucks away when you scroll down and comes back when you scroll up.
   - A soft pearl glow slides under the link you point at, and rests on the section you're in.
   - The mobile menu opens as a plum circle from the button, closes on a link, Escape, or the button. */
(function () {
  'use strict';
  function start() {
    var root = document.documentElement, head = document.querySelector('.pj-header'); if (!head) return;
    var nav = head.querySelector('.pj-header__nav'), glow = head.querySelector('.pj-header__glow');
    var links = nav ? [].slice.call(nav.querySelectorAll('a')) : [];
    var burger = head.querySelector('.pj-burger'), menu = document.getElementById('pj-menu');

    /* hide on scroll down, show on scroll up */
    var lastY = window.scrollY, ticking = false, holdUntil = 0;
    function onScroll() {
      ticking = false;
      var y = window.scrollY, state = y < 40 ? 'top' : (y > lastY + 4 && y > 200 ? 'hidden' : (y < lastY - 4 ? 'scrolled' : head.dataset.state === 'top' ? 'scrolled' : head.dataset.state));
      if (root.classList.contains('pj-is-menu') || (state === 'hidden' && performance.now() < holdUntil)) state = 'scrolled';
      head.dataset.state = state; lastY = y;
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

    /* sliding glow */
    var current = null;
    function moveTo(a) {
      if (!glow) return;
      if (!a) { glow.style.setProperty('--go', 0); return; }
      glow.style.setProperty('--gx', a.offsetLeft + 'px'); glow.style.setProperty('--gw', a.offsetWidth + 'px'); glow.style.setProperty('--go', 1);
    }
    links.forEach(function (a) { a.addEventListener('click', function () { holdUntil = performance.now() + 1600; }); a.addEventListener('pointerenter', function () { moveTo(a); }); a.addEventListener('focus', function () { moveTo(a); }); });
    if (nav) nav.addEventListener('pointerleave', function () { moveTo(current); });
    /* which section is on screen */
    var targets = links.map(function (a) { return document.getElementById(a.dataset.sec); });
    function spy() {
      var mid = window.innerHeight * .4, pick = null;
      targets.forEach(function (t, i) { if (t) { var r = t.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) pick = links[i]; } });
      if (pick !== current) {
        current = pick;
        links.forEach(function (a) { a.setAttribute('aria-current', a === pick); });
        if (!nav.matches(':hover')) moveTo(current);
      }
    }
    window.addEventListener('scroll', spy, { passive: true }); window.addEventListener('resize', function () { moveTo(current); });
    spy();

    /* mobile menu */
    if (!burger || !menu) return;
    function open(on) {
      var r = burger.getBoundingClientRect();
      menu.style.setProperty('--ox', (r.left + r.width / 2) + 'px'); menu.style.setProperty('--oy', (r.top + r.height / 2) + 'px');
      if (on) menu.hidden = false;
      root.classList.toggle('pj-is-menu', on);
      burger.setAttribute('aria-expanded', on); burger.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
      head.dataset.state = window.scrollY < 40 ? 'top' : 'scrolled';
      if (on) { var f = menu.querySelector('a'); setTimeout(function () { f && f.focus({ preventScroll: true }); }, 350); }
      else { setTimeout(function () { if (!root.classList.contains('pj-is-menu')) menu.hidden = true; }, 820); }
    }
    burger.addEventListener('click', function () { open(!root.classList.contains('pj-is-menu')); });
    [].slice.call(menu.querySelectorAll('a')).forEach(function (a) { a.addEventListener('click', function () { holdUntil = performance.now() + 1600; open(false); }); });
    document.addEventListener('keydown', function (e) {
      if (!root.classList.contains('pj-is-menu')) return;
      if (e.key === 'Escape') { open(false); burger.focus(); }
      if (e.key === 'Tab') { /* keep focus inside the menu and its button */
        var f = [burger].concat([].slice.call(menu.querySelectorAll('a'))), i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 900 && root.classList.contains('pj-is-menu')) open(false); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
