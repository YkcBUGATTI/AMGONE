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
        lineOn: 'rgba(0,229,192,0.95)',
        ink: 'rgba(238,240,242,0.92)',
        dim: 'rgba(154,160,166,0.78)',
        accent: '#00e5c0',
        box: 'rgba(16,20,27,0.85)'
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
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bb.x, bb.y, bb.w, bb.h, 4);
        else ctx.rect(bb.x, bb.y, bb.w, bb.h);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = col.ink;
        ctx.font = '700 17px "JetBrains Mono", monospace';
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

  /* ---------------- 7. timeline: 钉住 + 随页面滚动横移 ---------------- */
  (function () {
    var tl = document.getElementById('tl');
    if (!tl) return;
    var pin = $('.tl__pin', tl);
    var vp = $('.tl__viewport', tl);
    var track = $('.tl__track', tl);
    var bar = document.getElementById('tlBar');
    if (!pin || !vp || !track) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var navH = 64, dist = 0, enabled = false;

    var readNavH = function () {
      var v = getComputedStyle(document.documentElement).getPropertyValue('--nav-h').trim();
      var n = parseFloat(v);
      if (!isNaN(n)) navH = n;
    };

    var move = function () {
      if (!enabled || dist <= 0) return;
      var rect = tl.getBoundingClientRect();
      var p = (navH - rect.top) / dist;
      p = Math.min(Math.max(p, 0), 1);
      track.style.transform = 'translate3d(' + (-p * dist).toFixed(1) + 'px,0,0)';
      if (bar) bar.style.width = (8 + p * 92).toFixed(1) + '%';
    };

    var measure = function () {
      enabled = window.innerWidth > 760 && !reduce;
      if (!enabled) {
        tl.style.height = '';
        track.style.transform = '';
        if (bar) bar.style.width = '8%';
        return;
      }
      dist = Math.max(0, track.scrollWidth - vp.clientWidth);
      var pinH = pin.clientHeight || (window.innerHeight - navH);
      tl.style.height = (dist + pinH) + 'px';
      move();
    };

    readNavH();
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', move, { passive: true });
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
      var visible = [];
      items.forEach(function (it, i) { if (!it.hidden) visible.push(i); });
      var total = visible.length || photos.length;
      var pos = visible.indexOf(cur);
      var idx = pos >= 0 ? pos + 1 : cur + 1;
      count.textContent = String(idx).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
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
      var n = photos.length;
      var i = cur;
      for (var k = 0; k < n; k++) {
        i = (i + d + n) % n;
        if (!items[i].hidden) { cur = i; render(); return; }
      }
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

/* ==========================================================================
   v6 · 动效与交互：标题/图像进场、视差、导航收起、折叠卡片、圈速对比、图集筛选
   ========================================================================== */
(function () {
  var doc = document;
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PLAIN = /[?&]plain=1/.test(location.search);
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }

  /* ---------------- A. 纸面章节导航反色 ---------------- */
  var nav = document.getElementById('nav');
  var gauge = $('.gauge');
  var papers = $$('.chapter--paper');
  function navScroll() {
    var y = window.pageYOffset || 0;
    var navH = parseInt(getComputedStyle(doc.documentElement).getPropertyValue('--nav-h'), 10) || 64;
    var probe = y + navH + 12;
    var onPaper = papers.some(function (s) {
      return s.offsetTop <= probe && s.offsetTop + s.offsetHeight > probe;
    });
    if (nav) nav.classList.toggle('is-paper', onPaper);
    if (gauge) gauge.classList.toggle('is-paper', onPaper);
  }

  /* ---------------- E. 折叠卡片：技术数据 ---------------- */
  var accs = $$('.acc');
  var allBtn = $('[data-spec-all]');
  function syncAll() {
    if (!allBtn) return;
    var allOpen = accs.length > 0 && accs.every(function (a) { return a.classList.contains('is-open'); });
    allBtn.setAttribute('aria-expanded', allOpen ? 'true' : 'false');
    var t = $('[data-spec-all-t]', allBtn);
    if (t) {
      var openTxt = allBtn.getAttribute('data-t-open') || t.textContent;
      var closeTxt = allBtn.getAttribute('data-t-close') || t.textContent;
      t.textContent = allOpen ? closeTxt : openTxt;
    }
  }
  accs.forEach(function (acc) {
    var head = $('.acc__head', acc);
    if (head) {
      head.addEventListener('click', function () {
        var open = acc.classList.toggle('is-open');
        head.setAttribute('aria-expanded', open ? 'true' : 'false');
        syncAll();
      });
    }
  });
  if (allBtn) {
    allBtn.addEventListener('click', function () {
      var openAll = allBtn.getAttribute('aria-expanded') !== 'true';
      accs.forEach(function (acc) {
        acc.classList.toggle('is-open', openAll);
        var head = $('.acc__head', acc);
        if (head) head.setAttribute('aria-expanded', openAll ? 'true' : 'false');
      });
      syncAll();
    });
  }

  /* ---------------- F. 折叠列表：驾驶模式（悬停即展开） ---------------- */
  var m2 = $('.m2');
  if (m2) {
    var mitems = $$('.m2__item', m2);
    function openMode(item) {
      mitems.forEach(function (it) {
        var on = it === item;
        it.classList.toggle('is-open', on);
        var row = $('.m2__row', it);
        var body = $('.m2__body', it);
        if (row) row.setAttribute('aria-expanded', on ? 'true' : 'false');
        if (body) body.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
    }
    mitems.forEach(function (it) {
      var row = $('.m2__row', it);
      if (!row) return;
      it.addEventListener('mouseenter', function () { if (!REDUCED) openMode(it); });
      row.addEventListener('click', function () { openMode(it); });
      row.addEventListener('focus', function () { openMode(it); });
    });
  }

  /* ---------------- G. 纽北双圈对比 ---------------- */
  var lc = $('[data-lapcmp]');
  if (lc) {
    var lcards = $$('.lapcmp__card', lc);
    var lrows = $$('.lapcmp__row', lc);
    var deltaEl = $('[data-delta]', lc);
    var secs = lcards.map(function (c) { return parseFloat(c.getAttribute('data-sec') || 'NaN'); });
    function selectLap(i) {
      lcards.forEach(function (c, k) {
        c.classList.toggle('is-on', k === i);
        c.setAttribute('aria-pressed', k === i ? 'true' : 'false');
      });
      lrows.forEach(function (r, k) { r.classList.toggle('is-on', k === i); });
      if (deltaEl && lcards.length > 1) {
        var ref = secs.filter(function (v, k) { return k !== i && isFinite(v); })[0];
        var cur = secs[i];
        if (isFinite(ref) && isFinite(cur)) {
          var d = cur - ref;
          var pct = Math.abs(d) / Math.max(cur, ref) * 100;
          var sign = d <= 0 ? '−' : '+';
          deltaEl.textContent = sign + Math.abs(d).toFixed(3) + ' s · ' + sign + pct.toFixed(2) + '%';
        }
      }
    }
    lcards.forEach(function (c, i) { c.addEventListener('click', function () { selectLap(i); }); });
    if (lcards.length) selectLap(lcards.length - 1);
  }

  /* ---------------- H. 图集筛选与折叠 ---------------- */
  var galbar = $('[data-galbar]');
  if (galbar) {
    var chips = $$('.galf', galbar);
    var gitems = $$('.gal__item');
    var gal = $('.gal');
    var moreBtn = $('[data-gal-more]');
    var LIMIT = 6;
    var galState = { cat: 'all', expanded: false };
    var renderGal = function () {
      var shown = 0;
      var total = 0;
      gitems.forEach(function (it) {
        var match = galState.cat === 'all' || it.getAttribute('data-cat') === galState.cat;
        if (!match) { it.hidden = true; return; }
        total++;
        if (!galState.expanded && shown >= LIMIT) { it.hidden = true; return; }
        it.hidden = false;
        shown++;
      });
      if (gal) gal.classList.toggle('is-folded', !galState.expanded);
      if (moreBtn) {
        moreBtn.hidden = total <= LIMIT;
        moreBtn.setAttribute('aria-expanded', galState.expanded ? 'true' : 'false');
        var t = $('[data-gal-more-t]', moreBtn);
        if (t) t.textContent = galState.expanded ? moreBtn.getAttribute('data-t-close') : moreBtn.getAttribute('data-t-open');
      }
    };
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        galState.cat = chip.getAttribute('data-cat') || 'all';
        galState.expanded = false;
        chips.forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('is-on', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        renderGal();
      });
    });
    if (moreBtn) {
      moreBtn.addEventListener('click', function () {
        galState.expanded = !galState.expanded;
        renderGal();
      });
    }
    renderGal();
  }

  /* ---------------- I. 滚动监听统一 ---------------- */
  window.addEventListener('scroll', navScroll, { passive: true });
  navScroll();
})();
