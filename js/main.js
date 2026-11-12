/* ==========================================================================
   MERCEDES-AMG ONE — interactions
   1 nav / menu / progress     2 reveal + counters   3 hero parallax
   4 energy canvas             5 hotspots           6 modes tabs
   7 timeline pin              8 PWA
   ========================================================================== */
(function () {
  'use strict';

  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isEN = (document.documentElement.lang || '').toLowerCase() === 'en';
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- 1. nav / menu / progress ---------------- */
  var nav = $('#nav'), navBar = $('#navBar'), navNow = $('#navNow');
  var menuBtn = $('#menuBtn'), menu = $('#menu');
  var chapters = $$('section[id^="ch"], section.hero');

  if (menuBtn && menu) {
    var setMenu = function (open) {
      menu.hidden = !open;
      menu.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.classList.toggle('is-locked', open);
    };
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) setMenu(false);
    });
  }

  var gauge = $('.gauge'), gaugeBar = $('.gauge__bar'), gaugeNum = $('.gauge__num');
  var onScroll = function () {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
    if (nav) nav.classList.toggle('is-solid', y > 40);
    if (navBar) navBar.style.width = (p * 100).toFixed(2) + '%';
    if (gauge) {
      gauge.classList.toggle('is-on', y > window.innerHeight * 0.6);
      if (gaugeBar) gaugeBar.style.strokeDashoffset = String(119.4 * (1 - p));
      if (gaugeNum) gaugeNum.textContent = String(Math.round(p * 100)).padStart(2, '0');
    }
    if (heroContent) {
      var h = hero ? hero.offsetHeight : window.innerHeight;
      if (y < h * 1.2) {
        heroContent.style.transform = 'translate3d(0,' + (y * 0.16).toFixed(1) + 'px,0)';
        heroContent.style.opacity = String(Math.max(0, 1 - y / (h * 0.85)));
      }
    }
  };

  /* 当前章节 → 导航文字 */
  if (navNow) {
    var current = '';
    var updateNow = function () {
      var y = window.pageYOffset + window.innerHeight * 0.32;
      var found = null;
      chapters.forEach(function (s) {
        if (s.offsetTop <= y) found = s;
      });
      var label = '';
      if (found && found.id !== 'hero') {
        label = found.getAttribute('data-nav') || '';
        if (!label) {
          var no = $('.chead__no', found), ti = $('.chead__title', found);
          label = ((no ? no.textContent.trim() : '') + ' · ' + (ti ? ti.textContent.trim() : '')).replace(/^ · /, '');
        }
      }
      if (label !== current) {
        current = label;
        navNow.innerHTML = label ? '<b>' + label.split(' · ')[0] + '</b> · ' + label.split(' · ').slice(1).join(' · ') : '';
        navNow.style.opacity = label ? '1' : '0';
        $$('.menu__nav a').forEach(function (a) {
          a.classList.toggle('is-current', !!found && a.getAttribute('href') === '#' + found.id);
        });
      }
    };
    window.addEventListener('scroll', updateNow, { passive: true });
    updateNow();
  }

  /* ---------------- 2. reveal + counters ---------------- */
  var fmtNum = function (v, decimals) {
    if (decimals > 0) return v.toFixed(decimals);
    return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };
  var countUp = function (el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var raw = el.getAttribute('data-count');
    if (raw === null) return;
    var target = parseFloat(raw);
    if (!isFinite(target)) return;
    var dec = (raw.split('.')[1] || '').length;
    if (REDUCED || !window.requestAnimationFrame) { el.textContent = fmtNum(target, dec); return; }
    var t0 = null, dur = 1500;
    var step = function (ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmtNum(target * e, dec);
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = fmtNum(target, dec);
    };
    requestAnimationFrame(step);
  };
  var runAnim = function (el) {
    el.classList.add('is-in');
    $$('[data-count]', el).forEach(countUp);
    if (el.hasAttribute && el.hasAttribute('data-count')) countUp(el);
  };
  var targets = $$('.reveal, [data-count]');
  if ('IntersectionObserver' in window && !REDUCED) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runAnim(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -4% 0px' });
    targets.forEach(function (el) { io.observe(el); });
    /* 兜底：锚点直达时视口内元素立即显示 */
    var showInView = function () {
      var vh = window.innerHeight;
      targets.forEach(function (el) {
        if (el.classList.contains('is-in')) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.96 && r.bottom > 0) runAnim(el);
      });
    };
    window.addEventListener('load', showInView);
    setTimeout(showInView, 600);
  } else {
    targets.forEach(runAnim);
  }

  /* 调试/验收：?plain=1 关闭动画；?shot=ch06 直接定位 */
  if (/[?&]plain=1/.test(location.search)) {
    targets.forEach(function (el) {
      el.classList.add('is-in');
      if (el.hasAttribute('data-count')) {
        var raw = el.getAttribute('data-count');
        var dec = (raw.split('.')[1] || '').length;
        el.textContent = fmtNum(parseFloat(raw), dec);
        el.dataset.done = '1';
      }
      $$('[data-count]', el).forEach(function (c) { c.textContent = c.getAttribute('data-count'); c.dataset.done = '1'; });
    });
    var m = location.search.match(/[?&]shot=([\w]+)/);
    if (m) {
      var sec = document.getElementById(m[1]);
      if (sec) {
        document.documentElement.style.scrollBehavior = 'auto';
        window.scrollTo(0, sec.offsetTop + 2);
      }
    }
  }

  /* ---------------- 3. hero ---------------- */
  var hero = $('.hero'), heroContent = $('.hero__grid');
  if (hero) {
    var heroMedia = $('.hero__media');
    window.addEventListener('scroll', function () {
      if (heroMedia && !REDUCED) {
        var y = window.pageYOffset;
        if (y < hero.offsetHeight) heroMedia.style.transform = 'translate3d(0,' + (y * 0.18).toFixed(1) + 'px,0)';
      }
    }, { passive: true });
  }

  /* ---------------- 4. energy canvas ---------------- */
  (function () {
    var canvas = document.getElementById('energyCanvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var stage = canvas.parentNode;
    var paths = $$('.epath');
    var descs = $$('.epath__desc');
    var active = 0;
    var raf = null, visible = false, t = 0;

    var NODES = [
      { id: 'engine', x: 0.13, y: 0.34, w: 0.19, h: 0.20, label: 'V6 TURBO', sub: '1.6 L · 11,000 rpm', align: 'left' },
      { id: 'mguk',   x: 0.40, y: 0.34, w: 0.15, h: 0.20, label: 'MGU-K', sub: '120 kW' },
      { id: 'mguh',   x: 0.13, y: 0.70, w: 0.19, h: 0.16, label: 'MGU-H', sub: 'TURBO' },
      { id: 'battery',x: 0.62, y: 0.52, w: 0.17, h: 0.20, label: 'BATTERY', sub: '800 V' },
      { id: 'front',  x: 0.86, y: 0.38, w: 0.12, h: 0.24, label: 'FRONT', sub: '2 × 120 kW' }
    ];
    var LINKS = [
      { id: 'mgu-k',   from: 'engine',  to: 'mguk',   color: 0 },
      { id: 'mgu-h',   from: 'mguh',    to: 'battery',color: 1 },
      { id: 'front',   from: 'battery', to: 'front',  color: 1 },
      { id: 'battery', from: 'mguk',    to: 'battery',color: 1 }
    ];
    var probe = document.createElement('canvas');
    probe.width = 40; probe.height = 40;

    var resize = function () {
      var rect = stage.getBoundingClientRect();
      var w = Math.max(rect.width, 320);
      var h = Math.max(rect.height, 260);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
    };

    var draw = function () {
      var W = canvas.width, H = canvas.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var S = Math.min(W / 1200, H / 560);
      var OX = (W - 1200 * S) / 2, OY = (H - 560 * S) / 2;
      ctx.save();
      ctx.translate(OX, OY);
      ctx.scale(S, S);

      var C = 1200, R = 560;
      var col = {
        line: 'rgba(255,255,255,0.14)',
        lineOn: 'rgba(0,161,154,0.9)',
        ink: 'rgba(238,240,242,0.92)',
        dim: 'rgba(154,160,166,0.78)',
        accent: '#00a19a',
        box: 'rgba(10,12,14,0.55)'
      };

      /* 连接线 */
      var box = function (n) {
        return { x: n.x * C, y: n.y * R, w: n.w * C, h: n.h * R };
      };
      var center = function (n) { var b = box(n); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; };
      for (var li = 0; li < LINKS.length; li++) {
        var L = LINKS[li];
        var a = NODES.filter(function (n) { return n.id === L.from; })[0];
        var b = NODES.filter(function (n) { return n.id === L.to; })[0];
        if (!a || !b) continue;
        var A = center(a), B = center(b);
        var on = li === active;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.strokeStyle = on ? col.lineOn : col.line;
        ctx.lineWidth = on ? 1.6 : 1;
        ctx.stroke();

        /* 流动粒子 */
        var n = 7;
        for (var k = 0; k < n; k++) {
          var ph = ((t / 2600) + k / n) % 1;
          var px = A.x + (B.x - A.x) * ph;
          var py = A.y + (B.y - A.y) * ph;
          ctx.beginPath();
          ctx.arc(px, py, on ? 2.4 : 1.6, 0, Math.PI * 2);
          ctx.fillStyle = on ? col.accent : 'rgba(238,240,242,0.35)';
          ctx.fill();
        }
      }

      /* 节点 */
      for (var i = 0; i < NODES.length; i++) {
        var nd = NODES[i], bb = box(nd);
        ctx.fillStyle = col.box;
        ctx.fillRect(bb.x, bb.y, bb.w, bb.h);
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bb.x, bb.y, bb.w, bb.h);

        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = col.ink;
        ctx.font = '700 19px "MB Corpo S Title", Arial, sans-serif';
        ctx.fillText(nd.label, bb.x + 14, bb.y + 30);
        ctx.fillStyle = col.dim;
        ctx.font = '400 12px "MB Corpo S Text", Arial, sans-serif';
        ctx.fillText(nd.sub, bb.x + 14, bb.y + 50);
      }

      /* 底部标注 */
      ctx.fillStyle = 'rgba(154,160,166,0.6)';
      ctx.font = '400 11px "MB Corpo S Text", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('E PERFORMANCE · ENERGY RECOVERY AND DEPLOYMENT', 14, R - 8);

      ctx.restore();
    };

    var loop = function (ts) {
      if (!visible) return;
      if (!t) t = ts;
      draw();
      raf = requestAnimationFrame(loop);
    };
    var setActive = function (i) {
      active = i;
      paths.forEach(function (p, k) { p.classList.toggle('is-on', k === i); });
      descs.forEach(function (d, k) { d.classList.toggle('is-on', k === i); });
      if (REDUCED) draw();
    };

    paths.forEach(function (p, i) {
      p.addEventListener('click', function () { setActive(i); });
      p.addEventListener('mouseenter', function () { setActive(i); });
    });

    resize();
    draw();
    setActive(0);
    window.addEventListener('resize', function () { resize(); draw(); });
    if (REDUCED) {
      visible = true;
      draw();
    } else if ('IntersectionObserver' in window) {
      var cio = new IntersectionObserver(function (entries) {
        var en = entries[0];
        visible = en.isIntersecting;
        if (visible) { if (!raf) raf = requestAnimationFrame(loop); }
        else if (raf) { cancelAnimationFrame(raf); raf = null; }
      }, { threshold: 0.05 });
      cio.observe(canvas);
    } else {
      visible = true;
      raf = requestAnimationFrame(loop);
    }
  })();

  /* ---------------- 5. hotspots（触屏点击切换） ---------------- */
  (function () {
    var spots = $$('.spot');
    if (!spots.length) return;
    var touch = window.matchMedia && window.matchMedia('(hover: none)').matches;
    spots.forEach(function (s) {
      if (touch) {
        s.addEventListener('click', function () {
          var on = s.classList.contains('is-on');
          spots.forEach(function (x) { x.classList.remove('is-on'); });
          if (!on) s.classList.add('is-on');
        });
      }
    });
  })();

  /* ---------------- 6. modes tabs ---------------- */
  (function () {
    var list = $('.modes__list');
    if (!list) return;
    var btns = $$('.mode', list);
    var panels = $$('.mode__panel');
    var set = function (i) {
      btns.forEach(function (b, k) { b.classList.toggle('is-on', k === i); b.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
      panels.forEach(function (p, k) { p.classList.toggle('is-on', k === i); });
    };
    var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { set(i); });
      if (canHover) {
        b.addEventListener('mouseenter', function () { set(i); });
        b.addEventListener('focus', function () { set(i); });
      }
    });
    set(0);
  })();

  /* ---------------- 7. timeline rail（原生横向滚动 + 进度） ---------------- */
  (function () {
    var tl = document.getElementById('tl');
    if (!tl) return;
    var vp = $('.tl__viewport', tl), track = $('.tl__track', tl), bar = document.getElementById('tlBar');
    if (!vp || !track) return;
    var sync = function () {
      var max = vp.scrollWidth - vp.clientWidth;
      var p = max > 0 ? vp.scrollLeft / max : 0;
      if (bar) bar.style.width = Math.max(8, p * 100) + '%';
    };
    vp.addEventListener('scroll', sync, { passive: true });
    sync();
    /* 鼠标滚轮 → 横向滚动（整个时间线区块都响应）；滚到两端后把滚动交还页面 */
    var wheelBox = tl;
    wheelBox.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      var max = vp.scrollWidth - vp.clientWidth;
      if (max <= 0) return;
      var next = vp.scrollLeft + e.deltaY;
      if ((next <= 0 && e.deltaY < 0) || (next >= max && e.deltaY > 0)) return;
      e.preventDefault();
      vp.scrollLeft = next;
    }, { passive: false });
  })();

  /* ---------------- 9. 左侧章节导轨 ---------------- */
  (function () {
    var rail = document.getElementById('rail');
    if (!rail) return;
    var secs = $$('section.chapter[id]');
    if (!secs.length) return;
    secs.forEach(function (sec) {
      var no = sec.getAttribute('data-num') || '';
      var nav = (sec.getAttribute('data-nav') || '').replace(/^\d+\s*·\s*/, '');
      var a = document.createElement('a');
      a.href = '#' + sec.id;
      a.innerHTML = '<span class="rail__dot"></span>' +
                    '<span class="rail__no mono">' + esc(no) + '</span>' +
                    '<span class="rail__name">' + esc(nav) + '</span>';
      rail.appendChild(a);
    });
    function esc(x) {
      return String(x || '').replace(/[&<>"]/g, function (m) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m];
      });
    }
    var links = $$('a', rail);
    var syncRail = function () {
      var y = window.pageYOffset + window.innerHeight * 0.4;
      var idx = 0;
      secs.forEach(function (sec, i) { if (sec.offsetTop <= y) idx = i; });
      links.forEach(function (a, i) { a.classList.toggle('is-on', i === idx); });
    };
    var heroGate = function () {
      var hero = document.querySelector('.hero');
      var past = hero ? window.pageYOffset > hero.offsetHeight * 0.75 : true;
      rail.classList.toggle('is-vis', past);
    };
    window.addEventListener('scroll', function () { syncRail(); heroGate(); }, { passive: true });
    syncRail();
    heroGate();
  })();

  /* ---------------- 10. 图集灯箱 ---------------- */
  (function () {
    var lb = document.getElementById('lightbox');
    if (!lb) return;
    var img = document.getElementById('lbImg');
    var cap = document.getElementById('lbCap');
    var count = document.getElementById('lbCount');
    var items = $$('.gal__item');
    if (!items.length) return;
    var photos = items.map(function (fig) {
      var im = fig.querySelector('img');
      var c = fig.querySelector('.fig__cap');
      return { src: im.getAttribute('src'), alt: im.getAttribute('alt') || '', cap: c ? c.textContent.replace(/\s+/g, ' ').trim() : '' };
    });
    var cur = 0, lastFocus = null;
    var render = function () {
      var p = photos[cur];
      img.src = p.src;
      img.alt = p.alt;
      cap.textContent = p.cap;
      count.textContent = String(cur + 1).padStart(2, '0') + ' / ' + String(photos.length).padStart(2, '0');
    };
    var open = function (i) {
      cur = i;
      lastFocus = document.activeElement;
      render();
      lb.hidden = false;
      requestAnimationFrame(function () { lb.classList.add('is-open'); });
      document.body.classList.add('is-locked');
      $('.lb__close', lb).focus();
    };
    var close = function () {
      lb.classList.remove('is-open');
      document.body.classList.remove('is-locked');
      setTimeout(function () { lb.hidden = true; }, 320);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };
    var step = function (d) {
      cur = (cur + d + photos.length) % photos.length;
      render();
    };
    items.forEach(function (fig, i) {
      fig.setAttribute('role', 'button');
      fig.setAttribute('tabindex', '0');
      fig.addEventListener('click', function () { open(i); });
      fig.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
      });
    });
    $('.lb__close', lb).addEventListener('click', close);
    $('.lb__nav--prev', lb).addEventListener('click', function () { step(-1); });
    $('.lb__nav--next', lb).addEventListener('click', function () { step(1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
  })();

  /* ---------------- 11. 交错进场 ---------------- */
  $$('.figrow, .cards, .gal, .statwall, .units').forEach(function (grid) {
    Array.prototype.forEach.call(grid.children, function (child, i) {
      if (child.style) child.style.transitionDelay = (i * 60) + 'ms';
    });
  });

  /* ---------------- 8. scroll listener & PWA ---------------- */
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (window.location.protocol === 'https:' && 'serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
