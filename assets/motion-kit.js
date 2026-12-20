/*!
 * motion-kit.js — 文言の差し込み + スクロールアニメーション
 * 1) content.js の window.SITE_CONTENT を [data-c] / [data-repeat] に流し込む
 * 2) GSAP + ScrollTrigger があれば、data 属性ごとにアニメーションを付ける
 *    （prefers-reduced-motion の場合・GSAP 読み込み失敗時は動かさずに全部表示）
 * レイアウト（HTML/CSS）と文言（content.js）が分かれているので、文言の修正は content.js だけで済みます。
 */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var C = window.SITE_CONTENT || {};

  /* ---------- 1. content rendering ---------- */
  function get(obj, path) {
    if (path === '.') return obj;
    return path.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, obj);
  }
  function setText(el, val) {
    el.textContent = '';
    String(val).split('\n').forEach(function (line, i) {
      if (i) el.appendChild(doc.createElement('br'));
      el.appendChild(doc.createTextNode(line));
    });
  }
  function fill(scope, data) {
    scope.querySelectorAll('[data-repeat]').forEach(function (host) {
      if (host.closest('[data-filled]')) return;
      var list = get(data, host.getAttribute('data-repeat'));
      var tpl = host.querySelector('template');
      if (!Array.isArray(list) || !tpl) return;
      list.forEach(function (item, i) {
        var frag = tpl.content.cloneNode(true);
        var wrap = doc.createElement('div');
        wrap.appendChild(frag);
        wrap.querySelectorAll('[data-index]').forEach(function (n) { n.textContent = String(i + 1).padStart(2, '0'); });
        fill(wrap, item);
        while (wrap.firstChild) host.appendChild(wrap.firstChild);
      });
      host.setAttribute('data-filled', '');
    });
    // 画像: data-img="key" → img/<値>-sm.webp / -lg.webp を設定
    scope.querySelectorAll('[data-img]').forEach(function (el) {
      var v = get(data, el.getAttribute('data-img'));
      if (!v) return;
      el.src = 'img/' + v + '-sm.webp';
      el.srcset = 'img/' + v + '-sm.webp 640w, img/' + v + '-lg.webp 1200w';
      el.removeAttribute('data-img');
    });
    scope.querySelectorAll('[data-c]').forEach(function (el) {
      var v = get(data, el.getAttribute('data-c'));
      if (v == null) return;
      var attr = el.getAttribute('data-c-attr');
      if (attr) el.setAttribute(attr, v); else setText(el, v);
      el.removeAttribute('data-c');
    });
  }
  fill(doc, C);
  if (C.meta) {
    if (C.meta.title) doc.title = C.meta.title;
    var md = doc.querySelector('meta[name="description"]');
    if (md && C.meta.description) md.setAttribute('content', C.meta.description);
  }

  /* ---------- 2. motion ---------- */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function showAll() { root.classList.remove('js-motion'); root.classList.add('no-motion'); }

  // header: hide on scroll down, show on scroll up (no GSAP needed)
  var header = doc.querySelector('[data-header]'), lastY = 0;
  if (header) {
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      header.classList.toggle('is-hidden', y > lastY && y > 200);
      header.classList.toggle('is-solid', y > 40);
      lastY = y;
    }, { passive: true });
  }

  // split text into spans (chars for Japanese-friendly reveal)
  function split(el, unit, cls) {
    var out = [];
    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var parts = unit === 'word' ? node.textContent.split(/(\s+)/) : Array.from(node.textContent);
        var frag = doc.createDocumentFragment();
        parts.forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(doc.createTextNode(p)); return; }
          var s = doc.createElement('span');
          s.className = cls || 'sp';
          s.textContent = p;
          frag.appendChild(s); out.push(s);
        });
        el.replaceChild(frag, node);
      } else if (node.nodeType === 1 && node.tagName !== 'BR') {
        out = out.concat(split(node, unit, cls));
      }
    });
    return out;
  }

  function init() {
    var gsap = window.gsap, ST = window.ScrollTrigger;
    if (reduce || !gsap || !ST) { showAll(); return; }
    gsap.registerPlugin(ST);
    ST.config({ ignoreMobileResize: true });
    var mm = gsap.matchMedia();

    // intro (first view)
    var intro = doc.querySelectorAll('[data-intro]');
    gsap.fromTo(intro, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'power3.out', stagger: 0.12, delay: 0.1 });
    root.classList.remove('js-motion');

    // split reveal
    doc.querySelectorAll('[data-split]').forEach(function (el) {
      var chars = split(el, el.getAttribute('data-split') || 'char');
      gsap.from(chars, {
        yPercent: 60, opacity: 0, rotate: 4, duration: 0.9, ease: 'power3.out',
        stagger: Math.min(0.04, 0.9 / chars.length),
        scrollTrigger: { trigger: el, start: 'top 88%' }
      });
    });

    // scrubbed word highlight (Apple style statement)
    doc.querySelectorAll('[data-scrub-text]').forEach(function (el) {
      var chars = split(el, el.getAttribute('data-scrub-text') || 'char', 'sp-i'); // inline: 禁則処理を保つ
      gsap.fromTo(chars, { opacity: 0.14 }, {
        opacity: 1, ease: 'none', stagger: 0.1,
        scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true }
      });
    });

    // fade up
    doc.querySelectorAll('[data-reveal]').forEach(function (el) {
      gsap.from(el, { y: 48, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    doc.querySelectorAll('[data-reveal-group]').forEach(function (el) {
      gsap.from(el.children, { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 85%' } });
    });

    // image mask reveal
    doc.querySelectorAll('[data-mask]').forEach(function (el) {
      var img = el.querySelector('img');
      var tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%' } });
      tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'power4.out' });
      if (img) tl.from(img, { scale: 1.3, duration: 1.6, ease: 'power3.out' }, 0);
    });

    // parallax
    doc.querySelectorAll('[data-parallax]').forEach(function (el) {
      var s = parseFloat(el.getAttribute('data-parallax')) || 0.2;
      gsap.fromTo(el, { yPercent: -s * 50 }, {
        yPercent: s * 50, ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    // counters
    doc.querySelectorAll('[data-count]').forEach(function (el) {
      var end = parseFloat(el.textContent.replace(/[^\d.]/g, '')) || 0, o = { v: 0 };
      gsap.to(o, { v: end, duration: 1.8, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%' },
        onUpdate: function () { el.textContent = Math.round(o.v).toLocaleString(); } });
    });

    // pinned hero
    doc.querySelectorAll('[data-hero]').forEach(function (sec) {
      var type = sec.getAttribute('data-hero');
      var media = sec.querySelector('.hero-media'), img = media && media.querySelector('img');
      var c1 = sec.querySelector('.hero-copy'), c2 = sec.querySelector('.hero-copy-2');
      var tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: '+=120%', pin: true, scrub: 0.6, anticipatePin: 1 } });
      if (type === 'zoomout') {
        tl.fromTo(media, { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, { clipPath: 'inset(12% 8% 12% 8% round 28px)', ease: 'none' }, 0)
          .fromTo(img, { scale: 1.25 }, { scale: 1, ease: 'none' }, 0);
      } else if (type === 'circle') {
        tl.fromTo(media, { clipPath: 'circle(22% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', ease: 'none' }, 0)
          .fromTo(img, { scale: 1.35 }, { scale: 1, ease: 'none' }, 0);
      } else if (type === 'zoomin') {
        tl.fromTo(img, { scale: 1 }, { scale: 1.45, ease: 'none' }, 0)
          .fromTo(sec.querySelector('.hero-giant'), { scale: 1, opacity: 1 }, { scale: 2.6, opacity: 0, ease: 'power1.in' }, 0);
      }
      if (c1) tl.to(c1, { y: -80, opacity: 0, ease: 'power1.in', duration: 0.45 }, 0);
      if (c2) tl.fromTo(c2, { y: 60, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', duration: 0.45 }, 0.5);
    });

    // horizontal scroll (desktop: pinned + scrub, mobile: native swipe w/ scroll-snap)
    mm.add('(min-width: 900px)', function () {
      doc.querySelectorAll('[data-hscroll]').forEach(function (sec) {
        var track = sec.querySelector('.h-track'), bar = sec.querySelector('.h-progress i');
        function dist() { return Math.max(0, track.scrollWidth - window.innerWidth); }
        gsap.to(track, {
          x: function () { return -dist(); }, ease: 'none',
          scrollTrigger: { trigger: sec, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 0.5, invalidateOnRefresh: true, anticipatePin: 1,
            onUpdate: function (self) { if (bar) bar.style.transform = 'scaleX(' + self.progress + ')'; } }
        });
      });
    });

    // page progress
    var bar = doc.querySelector('.scroll-progress');
    if (bar) gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

    // refresh after images load (layout may shift)
    window.addEventListener('load', function () { ST.refresh(); });
  }

  // sticky steps (Apple feature style) — works without GSAP too
  doc.querySelectorAll('[data-steps]').forEach(function (sec) {
    var imgs = sec.querySelectorAll('.step-img'), steps = Array.prototype.slice.call(sec.querySelectorAll('.step'));
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        sec.classList.add('steps-on');
        var i = steps.indexOf(e.target);
        imgs.forEach(function (im, j) { im.classList.toggle('is-active', j === i); });
        steps.forEach(function (s, j) { s.classList.toggle('is-active', j === i); });
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function (s) { io.observe(s); });
  });

  if (reduce) { showAll(); }
  // failsafe: if CDN is slow/blocked, show content anyway
  setTimeout(function () { if (!window.gsap) showAll(); }, 2500);
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
