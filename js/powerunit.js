/* ==========================================================================
   Mercedes-AMG ONE · V2 E PERFORMANCE Silent Flow Canvas & Physics State Machine
   Strict Physical Invariants:
     - EV mode locks ICE = 0 rpm, MGU-H = 0 rpm, DRS locked
     - DRS unlocks only in Race Plus / Strat 2 above threshold & non-braking
     - Braking (< 0% load) sets drive output = 0 kW, locks DRS OFF, reverses flow
     - Strat 2 @ +100% settles on exact 782 kW / 1,063 hp, 11,000 rpm, 100,000 rpm
     - IntersectionObserver pauses rAF when off-screen
   ========================================================================== */
(function () {
  'use strict';

  var sec = document.getElementById('powerunit');
  if (!sec) return;

  var canvas = document.getElementById('puCanvas');
  var slider = document.getElementById('puLoadSlider');
  var loadTextEl = document.getElementById('puLoadValText');

  var totalKwEl = document.getElementById('puTotalKw');
  var totalHpEl = document.getElementById('puTotalHp');
  var iceValEl = document.getElementById('puIceVal');
  var mguhValEl = document.getElementById('puMguhVal');
  var aeroValEl = document.getElementById('puAeroVal');
  var aeroSubEl = document.getElementById('puAeroSub');

  var modeBtns = Array.prototype.slice.call(sec.querySelectorAll('[data-mode]'));
  var drsBtn = document.getElementById('puDrsBtn');
  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var LBL = {
    drsLocked: sec.getAttribute('data-lbl-drs-locked') || 'LOCKED',
    drsArmed: sec.getAttribute('data-lbl-drs-armed') || 'ARMED',
    drsOpen: sec.getAttribute('data-lbl-drs-open') || 'OPEN',
    highway: sec.getAttribute('data-lbl-highway') || 'Highway',
    track: sec.getAttribute('data-lbl-track') || 'Track',
    regenPrefix: sec.getAttribute('data-lbl-regen-prefix') || 'REGEN '
  };

  var MODES = {
    ev:       { name: 'EV',        track: false },
    safe:     { name: 'RACE SAFE', track: false },
    race:     { name: 'RACE',      track: false },
    raceplus: { name: 'RACE PLUS', track: true  },
    strat2:   { name: 'STRAT 2',   track: true  }
  };

  /* Calibrated normalized coordinates on chassis-tech-cutaway.webp (1600x1131) */
  var PT = {
    flWheel:   [0.175, 0.415],
    frWheel:   [0.365, 0.770],
    mFrontL:   [0.215, 0.545],
    mFrontR:   [0.278, 0.652],
    frontHub:  [0.245, 0.600],
    battLower: [0.428, 0.595],
    bms:       [0.412, 0.478],
    tunnelMid: [0.502, 0.435],
    peMguh:    [0.515, 0.352],
    peMguk:    [0.592, 0.440],
    v6Core:    [0.625, 0.345],
    mguh:      [0.648, 0.278],
    mguk:      [0.618, 0.388],
    gearbox:   [0.708, 0.225],
    exhaust:   [0.760, 0.155],
    rlWheel:   [0.585, 0.135],
    rrWheel:   [0.818, 0.355]
  };

  var PATHS = {
    evLeft:   [PT.bms, PT.battLower, PT.frontHub, PT.mFrontL, PT.flWheel],
    evRight:  [PT.frontHub, PT.mFrontR, PT.frWheel],
    hvMguk:   [PT.bms, PT.tunnelMid, PT.peMguk, PT.mguk],
    hvMguh:   [PT.bms, PT.tunnelMid, PT.peMguh, PT.mguh],
    iceRearL: [PT.v6Core, PT.gearbox, PT.rlWheel],
    iceRearR: [PT.v6Core, PT.gearbox, PT.rrWheel],
    exhaust:  [PT.v6Core, PT.mguh, PT.exhaust]
  };

  var state = {
    mode: 'strat2',
    load: 100,
    drsRequested: false,
    userInteracted: false,
    visible: false,
    awakened: false,
    rafId: null,
    phase: 0,
    lastTs: 0,
    tel: null
  };

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function fmtInt(n) {
    return Math.round(n).toLocaleString('en-US');
  }

  function computeTelemetry(mode, loadPct, drsReq) {
    var m = MODES[mode] || MODES.strat2;
    var isBraking = loadPct < 0;
    var throttle = isBraking ? 0 : loadPct / 100;
    var brake = isBraking ? -loadPct / 100 : 0;

    var iceRpm = 0;
    var iceKw = 0;
    var mguhRpm = 0;
    var mgukKw = 0;
    var frontKw = 0;
    var totalKw = 0;
    var regenKw = 0;
    var drsAllowed = false;

    if (isBraking) {
      if (mode === 'ev' || mode === 'safe') {
        frontKw = -Math.round((mode === 'ev' ? 240 : 220) * brake);
      } else {
        var floorRpm = mode === 'strat2' ? 2400 : (mode === 'raceplus' ? 2200 : 1800);
        iceRpm = Math.round(floorRpm + 900 * (1 - brake));
        mguhRpm = Math.round((mode === 'strat2' ? 35000 : 25000) * (1 - 0.38 * brake));
        mgukKw = -Math.round((mode === 'race' ? 80 : 90) * brake);
        frontKw = -Math.round(240 * brake);
      }
      regenKw = Math.abs(frontKw) + Math.abs(mgukKw);
      totalKw = 0;
    } else if (mode === 'ev') {
      frontKw = Math.round(240 * throttle);
      totalKw = frontKw;
    } else if (mode === 'safe') {
      if (loadPct < 42) {
        frontKw = Math.round(180 * (loadPct / 42));
        totalKw = frontKw;
      } else {
        var uSafe = (loadPct - 42) / 58;
        iceRpm = Math.round(2800 + 6400 * uSafe);
        iceKw = Math.round(120 + 230 * uSafe);
        mguhRpm = Math.round(32000 + 50000 * uSafe);
        mgukKw = Math.round(30 + 60 * uSafe);
        frontKw = Math.round(140 + 40 * uSafe);
        totalKw = iceKw + mgukKw + frontKw;
      }
    } else if (mode === 'race') {
      iceRpm = Math.round(1280 + 9120 * throttle);
      iceKw = throttle < 0.05 ? 0 : Math.round(40 + 350 * Math.pow(throttle, 0.95));
      mguhRpm = Math.round(18000 + 76000 * throttle);
      if (loadPct < 30) {
        mgukKw = -20;
        frontKw = Math.round((loadPct / 30) * 60);
      } else {
        var uRace = (loadPct - 30) / 70;
        mgukKw = Math.round(20 + 90 * uRace);
        frontKw = Math.round(50 + 170 * uRace);
      }
      totalKw = throttle < 0.05 ? 0 : iceKw + Math.max(0, mgukKw) + frontKw;
    } else if (mode === 'raceplus') {
      iceRpm = Math.round(1400 + 9400 * throttle);
      iceKw = throttle < 0.05 ? 0 : Math.round(55 + 367 * Math.pow(throttle, 0.92));
      mguhRpm = Math.round(30000 + 68000 * throttle);
      mgukKw = throttle < 0.12 ? -25 : Math.round(120 * Math.pow(throttle, 0.9));
      frontKw = Math.round(208 * throttle);
      totalKw = throttle < 0.05 ? 0 : iceKw + Math.max(0, mgukKw) + frontKw;
      drsAllowed = loadPct >= 20;
    } else {
      iceRpm = Math.round(1600 + 9400 * throttle);
      iceKw = throttle < 0.04 ? 0 : Math.round(65 + 357 * Math.pow(throttle, 0.88));
      mguhRpm = Math.round(42000 + 58000 * throttle);
      mgukKw = throttle < 0.08 ? 0 : Math.round(120 * Math.pow(throttle, 0.82));
      frontKw = Math.round(240 * Math.pow(throttle, 0.90));
      totalKw = throttle < 0.04 ? 0 : iceKw + mgukKw + frontKw;
      drsAllowed = loadPct >= 15;
    }

    var totalHp = totalKw === 782 ? 1063 : Math.round(totalKw * 1.35962);
    var drsActive = drsAllowed && drsReq;
    var aeroVal = m.track ? (drsActive ? '4.0×' : '5.0×') : '1.0×';
    var aeroSub = m.track
      ? (drsActive ? 'DRS −20% · −37 mm' : (LBL.track + ' · −37 mm'))
      : (LBL.highway + ' · 0 mm');

    return {
      isBraking: isBraking,
      loadPct: loadPct,
      throttle: throttle,
      brake: brake,
      iceRpm: iceRpm,
      iceKw: iceKw,
      mguhRpm: mguhRpm,
      mgukKw: mgukKw,
      frontKw: frontKw,
      totalKw: totalKw,
      totalHp: totalHp,
      regenKw: regenKw,
      drsAllowed: drsAllowed,
      drsActive: drsActive,
      aeroVal: aeroVal,
      aeroSub: aeroSub
    };
  }

  function syncSliderVisual(loadPct) {
    if (!slider) return;
    slider.value = String(Math.round(loadPct));
    var pct = ((loadPct + 100) / 200) * 100;
    slider.style.setProperty('--pct', pct.toFixed(1) + '%');
    if (loadPct < 0) {
      slider.style.setProperty('--fill-a', pct.toFixed(1) + '%');
      slider.style.setProperty('--fill-b', '50%');
      slider.style.setProperty('--fill-col', '#26B5AC');
    } else {
      slider.style.setProperty('--fill-a', '50%');
      slider.style.setProperty('--fill-b', pct.toFixed(1) + '%');
      slider.style.setProperty('--fill-col', '#FFFFFF');
    }
    if (loadTextEl) {
      var prefix = loadPct > 0 ? '+' : (loadPct < 0 ? '−' : '');
      loadTextEl.textContent = prefix + Math.abs(Math.round(loadPct)) + '%';
    }
  }

  function syncDom(t) {
    syncSliderVisual(t.loadPct);

    if (totalKwEl) {
      totalKwEl.classList.toggle('is-regen', t.isBraking);
      totalKwEl.innerHTML = (t.isBraking ? '0' : fmtInt(t.totalKw)) + '<em>kW</em>';
    }

    if (totalHpEl) {
      totalHpEl.textContent = t.isBraking
        ? LBL.regenPrefix + '−' + fmtInt(t.regenKw) + ' kW'
        : fmtInt(t.totalHp) + ' hp';
    }

    if (iceValEl) iceValEl.innerHTML = fmtInt(t.iceRpm) + '<em>rpm</em>';
    if (mguhValEl) mguhValEl.innerHTML = fmtInt(t.mguhRpm) + '<em>rpm</em>';
    if (aeroValEl) aeroValEl.textContent = t.aeroVal;
    if (aeroSubEl) aeroSubEl.textContent = t.aeroSub;

    if (drsBtn) {
      drsBtn.disabled = !t.drsAllowed;
      drsBtn.classList.toggle('is-armed', t.drsAllowed && !t.drsActive);
      drsBtn.classList.toggle('is-active', t.drsActive);
      drsBtn.setAttribute('aria-pressed', t.drsActive ? 'true' : 'false');
      var drsTag = drsBtn.querySelector('[data-drs-state]');
      if (drsTag) {
        drsTag.textContent = t.drsActive ? LBL.drsOpen : (t.drsAllowed ? LBL.drsArmed : LBL.drsLocked);
      }
    }
  }

  /* ---------------- Silent Silk Filament Canvas Overlay (Zero Text Labels) ---------------- */
  function samplePoly(pts, t) {
    if (pts.length < 2) return pts[0];
    var segLens = [];
    var total = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      var d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      segLens.push(d);
      total += d;
    }
    var target = clamp(t, 0, 1) * total;
    var acc = 0;
    for (var j = 0; j < segLens.length; j++) {
      if (acc + segLens[j] >= target || j === segLens.length - 1) {
        var u = segLens[j] > 0 ? (target - acc) / segLens[j] : 0;
        return [
          pts[j][0] + (pts[j + 1][0] - pts[j][0]) * u,
          pts[j][1] + (pts[j + 1][1] - pts[j][1]) * u
        ];
      }
      acc += segLens[j];
    }
    return pts[pts.length - 1];
  }

  function drawTrace(ctx, w, h, pts, color, active, reverse, speed, phase, count) {
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i][0] * w;
      var y = pts[i][1] * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = active ? color : 'rgba(255, 255, 255, 0.08)';
    ctx.globalAlpha = active ? 0.42 : 0.24;
    ctx.lineWidth = active ? 1.4 : 0.9;
    ctx.stroke();

    if (active && speed > 0.02) {
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = color;
      for (var k = 0; k < count; k++) {
        var raw = (phase * speed + k / count) % 1;
        var u = reverse ? (1 - raw) : raw;
        var p = samplePoly(pts, u);
        var uTail = reverse ? Math.min(1, u + 0.042) : Math.max(0, u - 0.042);
        var pTail = samplePoly(pts, uTail);
        ctx.beginPath();
        ctx.moveTo(pTail[0] * w, pTail[1] * h);
        ctx.lineTo(p[0] * w, p[1] * h);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(p[0] * w, p[1] * h, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawNodeDot(ctx, w, h, pt, color, active) {
    ctx.save();
    ctx.fillStyle = active ? color : 'rgba(255, 255, 255, 0.24)';
    ctx.globalAlpha = active ? 0.92 : 0.5;
    ctx.beginPath();
    ctx.arc(pt[0] * w, pt[1] * h, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function renderCanvas() {
    if (!canvas || !state.tel) return;
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var targetW = Math.round(rect.width * dpr);
    var targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var w = rect.width;
    var h = rect.height;
    ctx.clearRect(0, 0, w, h);

    var t = state.tel;
    var spd = prefersReduced ? 0 : (t.isBraking ? 0.55 + t.brake * 0.7 : 0.40 + t.throttle * 0.9);

    var frontActive = Math.abs(t.frontKw) > 3;
    var frontCol = t.isBraking ? '#5ED3CB' : '#26B5AC';
    drawTrace(ctx, w, h, PATHS.evLeft, frontCol, frontActive, t.isBraking, spd, state.phase, 3);
    drawTrace(ctx, w, h, PATHS.evRight, frontCol, frontActive, t.isBraking, spd, state.phase + 0.35, 2);

    var mgukActive = Math.abs(t.mgukKw) > 3;
    var mgukReverse = t.mgukKw < 0;
    var mgukCol = mgukReverse ? '#5ED3CB' : '#26B5AC';
    drawTrace(ctx, w, h, PATHS.hvMguk, mgukCol, mgukActive, mgukReverse, spd * 0.9, state.phase + 0.15, 3);

    var mguhActive = t.mguhRpm > 0;
    drawTrace(ctx, w, h, PATHS.hvMguh, '#C88A56', mguhActive, true, spd * 0.85, state.phase + 0.5, 2);

    var iceActive = t.iceKw > 5;
    drawTrace(ctx, w, h, PATHS.iceRearL, '#FFFFFF', iceActive, false, spd * 1.1, state.phase + 0.2, 2);
    drawTrace(ctx, w, h, PATHS.iceRearR, '#FFFFFF', iceActive, false, spd * 1.1, state.phase + 0.7, 2);
    drawTrace(ctx, w, h, PATHS.exhaust, '#C88A56', t.iceRpm > 0, false, spd * 0.75, state.phase + 0.4, 2);

    drawNodeDot(ctx, w, h, PT.frontHub, frontCol, frontActive);
    drawNodeDot(ctx, w, h, PT.bms, '#26B5AC', true);
    drawNodeDot(ctx, w, h, PT.v6Core, '#FFFFFF', t.iceRpm > 0);
    drawNodeDot(ctx, w, h, PT.mguh, '#C88A56', mguhActive);
    drawNodeDot(ctx, w, h, PT.mguk, mgukCol, mgukActive);
  }

  function tick(ts) {
    if (!state.visible) {
      state.rafId = null;
      return;
    }
    if (!state.lastTs) state.lastTs = ts;
    var dt = Math.min(0.05, (ts - state.lastTs) / 1000);
    state.lastTs = ts;
    state.phase = (state.phase + dt) % 1000;
    renderCanvas();
    state.rafId = requestAnimationFrame(tick);
  }

  function applyState() {
    state.tel = computeTelemetry(state.mode, state.load, state.drsRequested);
    syncDom(state.tel);
    renderCanvas();
  }

  function setMode(nextMode) {
    if (!MODES[nextMode]) return;
    state.mode = nextMode;
    modeBtns.forEach(function (btn) {
      var on = btn.getAttribute('data-mode') === nextMode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    applyState();
  }

  modeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.userInteracted = true;
      setMode(btn.getAttribute('data-mode'));
    });
  });

  if (drsBtn) {
    drsBtn.addEventListener('click', function () {
      if (drsBtn.disabled) return;
      state.userInteracted = true;
      state.drsRequested = !state.drsRequested;
      applyState();
    });
  }

  if (slider) {
    slider.addEventListener('input', function () {
      state.userInteracted = true;
      state.load = parseFloat(slider.value) || 0;
      applyState();
    });
  }

  setMode('strat2');

  function startWakeSweep() {
    if (prefersReduced || state.awakened || state.userInteracted) return;
    state.awakened = true;
    var startLoad = 68;
    var endLoad = 100;
    var t0 = performance.now();
    var dur = 420;
    function step(now) {
      if (state.userInteracted) return;
      var u = Math.min(1, (now - t0) / dur);
      var eased = 1 - Math.pow(1 - u, 3);
      state.load = Math.round(startLoad + (endLoad - startLoad) * eased);
      applyState();
      if (u < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        state.visible = entry.isIntersecting;
        if (state.visible) {
          state.lastTs = 0;
          if (!state.rafId && !prefersReduced) state.rafId = requestAnimationFrame(tick);
          else renderCanvas();
          startWakeSweep();
        } else if (state.rafId) {
          cancelAnimationFrame(state.rafId);
          state.rafId = null;
        }
      });
    }, { threshold: 0.08 });
    io.observe(sec);
  } else {
    state.visible = true;
    renderCanvas();
  }

  window.addEventListener('resize', renderCanvas, { passive: true });
})();
