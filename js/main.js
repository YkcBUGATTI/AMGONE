/* ==========================================================================
   Mercedes-AMG ONE · V2 Core Header, Overlay, Lightbox, Deferred Video,
   Clamped Parallax, Generalized 100vw Cinema Stages & Spec Ledger Filter
   ========================================================================== */
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Minimal Fixed Header */
  var header = document.getElementById('siteHeader');
  function syncHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', (window.scrollY || window.pageYOffset) > 40);
  }
  window.addEventListener('scroll', syncHeader, { passive: true });
  syncHeader();

  /* 2. Fullscreen Index Overlay */
  var menuBtn = document.getElementById('menuBtn');
  var overlay = document.getElementById('indexOverlay');
  var closeBtn = document.getElementById('closeMenuBtn');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.index-link'));

  function setMenu(open) {
    if (!overlay || !menuBtn) return;
    overlay.classList.toggle('is-open', open);
    if (open) {
      overlay.removeAttribute('hidden');
      document.body.classList.add('is-locked');
      if (closeBtn) closeBtn.focus();
    } else {
      overlay.setAttribute('hidden', '');
      document.body.classList.remove('is-locked');
    }
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      setMenu(!(overlay && overlay.classList.contains('is-open')));
    });
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', function () {
      setMenu(false);
      if (menuBtn) menuBtn.focus();
    });
  }
  navLinks.forEach(function (link) {
    link.addEventListener('click', function () { setMenu(false); });
  });

  /* 3. Lightbox (Single + Grouped Prev/Next Navigation) */
  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lightboxImg');
  var lbCap = document.getElementById('lightboxCap');
  var lbCount = document.getElementById('lightboxCount');
  var lbClose = document.getElementById('lightboxClose');
  var lbPrev = document.getElementById('lightboxPrev');
  var lbNext = document.getElementById('lightboxNext');

  var lbItems = [];
  var lbIndex = 0;

  function renderLightboxItem() {
    if (!lbImg || !lbItems.length) return;
    var item = lbItems[lbIndex];
    lbImg.src = item.src;
    lbImg.alt = item.alt || '';
    if (lbCap) lbCap.textContent = item.cap || '';
    var hasMulti = lbItems.length > 1;
    if (lbPrev) lbPrev.hidden = !hasMulti;
    if (lbNext) lbNext.hidden = !hasMulti;
    if (lbCount) {
      lbCount.hidden = !hasMulti;
      lbCount.textContent = hasMulti
        ? String(lbIndex + 1).padStart(2, '0') + ' / ' + String(lbItems.length).padStart(2, '0')
        : '';
    }
  }

  function openLightbox(items, startIdx) {
    if (!lightbox || !items.length) return;
    lbItems = items;
    lbIndex = startIdx || 0;
    renderLightboxItem();
    lightbox.removeAttribute('hidden');
    document.body.classList.add('is-locked');
    void lightbox.offsetWidth;
    lightbox.classList.add('is-open');
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('hidden', '');
    document.body.classList.remove('is-locked');
  }

  function stepLightbox(dir) {
    if (lbItems.length <= 1) return;
    lbIndex = (lbIndex + dir + lbItems.length) % lbItems.length;
    renderLightboxItem();
  }

  document.addEventListener('click', function (ev) {
    var trigger = ev.target.closest ? ev.target.closest('[data-lightbox]') : null;
    if (!trigger) return;
    var groupName = trigger.getAttribute('data-lightbox-group');
    if (groupName) {
      var groupEls = Array.prototype.slice.call(
        document.querySelectorAll('[data-lightbox-group="' + groupName + '"]')
      );
      var items = groupEls.map(function (el) {
        var im = el.querySelector('img');
        return {
          src: el.getAttribute('data-lightbox-src') || (im && im.getAttribute('src')),
          alt: el.getAttribute('data-lightbox-alt') || (im && im.getAttribute('alt')) || '',
          cap: el.getAttribute('data-lightbox-cap') || ''
        };
      });
      openLightbox(items, Math.max(0, groupEls.indexOf(trigger)));
    } else {
      var img = trigger.querySelector('img');
      var src = trigger.getAttribute('data-lightbox-src') || (img && img.getAttribute('src'));
      if (!src) return;
      openLightbox([{
        src: src,
        alt: trigger.getAttribute('data-lightbox-alt') || (img && img.getAttribute('alt')) || '',
        cap: trigger.getAttribute('data-lightbox-cap') || ''
      }], 0);
    }
  });

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', function () { stepLightbox(-1); });
  if (lbNext) lbNext.addEventListener('click', function () { stepLightbox(1); });
  if (lightbox) {
    lightbox.addEventListener('click', function (ev) {
      if (ev.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (overlay && overlay.classList.contains('is-open')) setMenu(false);
      if (lightbox && lightbox.classList.contains('is-open')) closeLightbox();
    } else if (lightbox && lightbox.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      else if (e.key === 'ArrowRight') stepLightbox(1);
    }
  });

  /* 4. Scroll-Lit Manifesto & Reveals */
  var lines = Array.prototype.slice.call(document.querySelectorAll('.manifesto__line'));
  function syncManifesto() {
    if (!lines.length) return;
    var triggerY = window.innerHeight * 0.80;
    lines.forEach(function (line) {
      line.classList.toggle('is-lit', line.getBoundingClientRect().top < triggerY);
    });
  }
  window.addEventListener('scroll', syncManifesto, { passive: true });
  syncManifesto();

  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal-fade'));
  function revealVisible() {
    var vh = window.innerHeight || 900;
    reveals.forEach(function (el) {
      if (el.classList.contains('is-in')) return;
      if (el.getBoundingClientRect().top <= vh * 1.04) el.classList.add('is-in');
    });
  }
  if (!prefersReduced && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.02 });
    reveals.forEach(function (el) { io.observe(el); });
    window.addEventListener('scroll', revealVisible, { passive: true });
    revealVisible();
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* 5. Deferred Viewport-Aware Video Playback (clean networkidle) */
  function initVideos() {
    var videos = Array.prototype.slice.call(document.querySelectorAll('video'));
    if (!videos.length || !('IntersectionObserver' in window)) return;
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var v = entry.target;
        if (entry.isIntersecting) {
          if (v.getAttribute('preload') === 'none') v.setAttribute('preload', 'metadata');
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.08 });
    videos.forEach(function (v) { vio.observe(v); });
  }
  if (document.readyState === 'complete') {
    setTimeout(initVideos, 650);
  } else {
    window.addEventListener('load', function () { setTimeout(initVideos, 650); }, { once: true });
  }

  /* 6. Clamped GPU Parallax (--px-y in [-14px, +14px]) */
  var parallaxEls = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  if (!prefersReduced && parallaxEls.length) {
    var pxPending = false;
    var updateParallax = function () {
      pxPending = false;
      var vh = window.innerHeight || 900;
      parallaxEls.forEach(function (el) {
        var host = el.closest('section, .cinema-stage, .finale-stage') || el.parentElement;
        if (!host) return;
        var rect = host.getBoundingClientRect();
        if (rect.bottom < -60 || rect.top > vh + 60) return;
        var progress = (rect.top + rect.height * 0.5 - vh * 0.5) / (vh + rect.height);
        var shift = Math.max(-14, Math.min(14, progress * 24));
        el.style.setProperty('--px-y', shift.toFixed(1) + 'px');
      });
    };
    window.addEventListener('scroll', function () {
      if (!pxPending) {
        pxPending = true;
        requestAnimationFrame(updateParallax);
      }
    }, { passive: true });
    updateParallax();
  }

  /* 7. Generalized 100vw Cinema Stage Switchers */
  var stages = Array.prototype.slice.call(document.querySelectorAll('[data-stage]'));
  stages.forEach(function (stage) {
    var layers = Array.prototype.slice.call(stage.querySelectorAll('.cinema-stage__layer'));
    var tabs = Array.prototype.slice.call(stage.querySelectorAll('.stage-tab'));
    var titleEl = stage.querySelector('[data-stage-title]');
    var copyEl = stage.querySelector('[data-stage-copy]');
    var metaEl = stage.querySelector('[data-stage-meta]');

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var target = tab.getAttribute('data-target');
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        layers.forEach(function (layer) {
          layer.classList.toggle('is-active', layer.getAttribute('data-layer') === target);
        });
        if (titleEl && tab.hasAttribute('data-title')) {
          titleEl.textContent = tab.getAttribute('data-title') || '';
        }
        if (copyEl && tab.hasAttribute('data-copy')) {
          copyEl.textContent = tab.getAttribute('data-copy') || '';
        }
        if (metaEl && tab.hasAttribute('data-meta')) {
          metaEl.textContent = tab.getAttribute('data-meta') || '';
        }
      });
    });
  });

  /* 8. #specs Category Filter (default: overview, 8 rows) */
  var specTabs = Array.prototype.slice.call(document.querySelectorAll('[data-spec-filter]'));
  var specRows = Array.prototype.slice.call(document.querySelectorAll('#specLedger .ledger-row'));
  if (specTabs.length && specRows.length) {
    specTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var cat = tab.getAttribute('data-spec-filter');
        specTabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        specRows.forEach(function (row) {
          var cats = (row.getAttribute('data-cats') || '').split(/\s+/);
          row.hidden = cats.indexOf(cat) === -1;
        });
      });
    });
  }
})();
