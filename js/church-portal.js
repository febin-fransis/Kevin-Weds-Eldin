/**
 * Scroll-Driven Church Zoom, Wax Seal Break & Opening Doors Lighting Engine
 * Scrubs 3D camera zoom, foreground parallax, terracotta wax seal fracture,
 * double church door swing, and real-time <canvas> volumetric golden rays
 * directly from scroll position across #church-portal.
 */
(function () {
  "use strict";

  var portal = document.getElementById("church-portal");
  var sticky = document.getElementById("church-portal-sticky");
  var fxCanvas = document.getElementById("church-fx-canvas");
  var ambientCanvas = document.getElementById("ambient-canvas");
  var autoEnterBtn = document.getElementById("auto-enter-btn");
  var heroSection = document.getElementById("invitation");
  var heroCard = document.querySelector(".hero-content");

  var reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var state = {
    progress: 0,
    targetProgress: 0,
    pointerX: 0.5,
    pointerY: 0.5,
    targetX: 0.5,
    targetY: 0.5,
    sealSparkTriggered: false,
    autoScrollRaf: null
  };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /* Soft Web Audio chime triggered ONLY when visitor clicks "Enter Church" */
  function playChurchChime() {
    if (reducedMotion) return;
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      var ctx = new AudioCtx();
      var now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (freq, idx) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.028, now + idx * 0.09 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 1.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 1.65);
      });
    } catch (_) {
      // Ignore Web Audio restrictions
    }
  }

  function computeScrollProgress() {
    if (!portal || reducedMotion) return 0;
    var rect = portal.getBoundingClientRect();
    var scrollable = portal.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 1;
    return clamp(-rect.top / scrollable, 0, 1);
  }

  function applyPortalTransforms(p) {
    if (!sticky) return;

    // 1. Church background + aligned doors zoom smoothly toward the portico doorway (1.0 -> 2.6)
    var bgScale = 1 + easeInOutCubic(p) * 1.6;

    // 2. Wax seal fractures & splits between p=0.10 and p=0.36
    var crackOpacity = clamp((p - 0.08) / 0.12, 0, 1);
    var sealSplit = clamp((p - 0.18) / 0.16, 0, 1);
    var sealOpacity = 1 - clamp((p - 0.24) / 0.12, 0, 1);
    var sealScale = 1 - clamp((p - 0.08) / 0.12, 0, 1) * 0.06;

    // 3. Aligned church double doors swing open behind/as the black screen clears: p=0.22 -> p=0.72
    var doorProgress = easeInOutCubic(clamp((p - 0.22) / 0.5, 0, 1));
    var doorAngle = doorProgress * 108;

    // 4. Black semi-transparent screen gently fades clear as you approach and enter: p=0.18 -> p=0.72
    var scrimAlpha = 1 - clamp((p - 0.18) / 0.54, 0, 1);

    // 5. HUD fade
    var hudOpacity = 1 - clamp(p / 0.24, 0, 1);
    var controlsOpacity = 1 - clamp((p - 0.04) / 0.2, 0, 1);

    sticky.style.setProperty("--portal-progress", p.toFixed(4));
    sticky.style.setProperty("--bg-scale", bgScale.toFixed(4));
    sticky.style.setProperty("--door-progress", doorProgress.toFixed(4));
    sticky.style.setProperty("--door-angle", doorAngle.toFixed(2));
    sticky.style.setProperty("--scrim-alpha", scrimAlpha.toFixed(3));
    sticky.style.setProperty("--crack-opacity", crackOpacity.toFixed(3));
    sticky.style.setProperty("--seal-split", sealSplit.toFixed(3));
    sticky.style.setProperty("--seal-opacity", sealOpacity.toFixed(3));
    sticky.style.setProperty("--seal-scale", sealScale.toFixed(3));
    sticky.style.setProperty("--hud-opacity", hudOpacity.toFixed(3));
    sticky.style.setProperty("--controls-opacity", controlsOpacity.toFixed(3));

    return doorProgress;
  }

  /* --------------------------------------------------------------------------
     Real-Time Canvas Volumetric Sanctuary Light & Golden Motes
     -------------------------------------------------------------------------- */
  function initChurchCanvas() {
    if (!fxCanvas || reducedMotion) return null;
    var ctx = fxCanvas.getContext("2d");
    if (!ctx) return null;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = 0;
    var height = 0;
    var motes = [];
    var sealSparks = [];

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      fxCanvas.width = Math.floor(width * dpr);
      fxCanvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (motes.length === 0) {
        for (var i = 0; i < 40; i += 1) {
          motes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.26,
            vy: -0.2 - Math.random() * 0.35,
            r: 0.9 + Math.random() * 2.1,
            a: 0.16 + Math.random() * 0.42,
            phase: Math.random() * Math.PI * 2
          });
        }
      }
    }

    function spawnSealSparks() {
      var cx = width * 0.5;
      var cy = height * 0.52;
      if (sticky) {
        var sealEl = sticky.querySelector(".church-seal");
        if (sealEl) {
          var rect = sealEl.getBoundingClientRect();
          if (rect.width > 0) {
            cx = rect.left + rect.width * 0.5;
            cy = rect.top + rect.height * 0.5;
          }
        }
      }
      for (var i = 0; i < 44; i += 1) {
        var ang = Math.random() * Math.PI * 2;
        var spd = 1.2 + Math.random() * 3.8;
        sealSparks.push({
          x: cx + (Math.random() - 0.5) * 14,
          y: cy + (Math.random() - 0.5) * 14,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.7,
          r: 1.4 + Math.random() * 3.2,
          alpha: 0.75 + Math.random() * 0.25,
          decay: 0.015 + Math.random() * 0.014
        });
      }
    }

    function render() {
      state.targetProgress = computeScrollProgress();
      state.progress = lerp(state.progress, state.targetProgress, 0.14);

      var doorProgress = applyPortalTransforms(state.progress);

      // Trigger golden wax-seal spark burst as seal crosses break threshold
      if (state.progress >= 0.28 && !state.sealSparkTriggered) {
        state.sealSparkTriggered = true;
        spawnSealSparks();
      } else if (state.progress < 0.15) {
        state.sealSparkTriggered = false;
      }

      // Skip canvas draw once user has scrolled past the church portal
      if (state.progress < 0.995) {
        ctx.clearRect(0, 0, width, height);

        state.pointerX = lerp(state.pointerX, state.targetX, 0.08);
        state.pointerY = lerp(state.pointerY, state.targetY, 0.08);

        // Soft pointer warm lantern glow
        var px = state.pointerX * width;
        var py = state.pointerY * height;
        var spot = ctx.createRadialGradient(px, py, 10, px, py, Math.max(width, height) * 0.42);
        spot.addColorStop(0, "rgba(248, 214, 138, 0.14)");
        spot.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, width, height);

        // Soft radial sanctuary bloom centered on the real church doorway
        if (doorProgress > 0.02) {
          var cx = width * 0.5;
          var cy = height * 0.68;
          if (sticky) {
            var doorEl = sticky.querySelector(".church-doorway");
            if (doorEl) {
              var dRect = doorEl.getBoundingClientRect();
              if (dRect.width > 0) {
                cx = dRect.left + dRect.width * 0.5;
                cy = dRect.top + dRect.height * 0.5;
              }
            }
          }
          var maxR = Math.max(width, height) * 0.55;

          ctx.save();
          ctx.globalCompositeOperation = "lighter";

          var core = ctx.createRadialGradient(cx, cy, 4, cx, cy, maxR);
          core.addColorStop(0, "rgba(255, 245, 215, " + (0.34 * doorProgress).toFixed(3) + ")");
          core.addColorStop(0.35, "rgba(242, 200, 118, " + (0.14 * doorProgress).toFixed(3) + ")");
          core.addColorStop(1, "rgba(218, 165, 72, 0)");
          ctx.fillStyle = core;
          ctx.fillRect(0, 0, width, height);

          ctx.restore();
        }

        // Drifting golden evening motes
        motes.forEach(function (m) {
          m.x += m.vx;
          m.y += m.vy;
          m.phase += 0.03;
          if (m.y < -10) m.y = height + 10;
          if (m.x < -10) m.x = width + 10;
          if (m.x > width + 10) m.x = -10;

          var alpha = m.a * (0.65 + 0.35 * Math.sin(m.phase)) * (1 + doorProgress * 0.6);
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(245, 218, 147, " + Math.min(1, alpha).toFixed(3) + ")";
          ctx.fill();
        });

        // Wax seal break sparks
        for (var j = sealSparks.length - 1; j >= 0; j -= 1) {
          var sp = sealSparks[j];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vy += 0.025;
          sp.alpha -= sp.decay;
          if (sp.alpha <= 0) {
            sealSparks.splice(j, 1);
            continue;
          }
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255, 224, 148, " + sp.alpha.toFixed(3) + ")";
          ctx.fill();
          ctx.restore();
        }
      }

      window.requestAnimationFrame(render);
    }

    resize();
    window.addEventListener("resize", resize);
    window.requestAnimationFrame(render);
    return { triggerSparks: spawnSealSparks };
  }

  function startAmbientPageCanvas() {
    if (!ambientCanvas || reducedMotion) return;
    var ctx = ambientCanvas.getContext("2d");
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = 0;
    var height = 0;
    var motes = [];

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      ambientCanvas.width = Math.floor(width * dpr);
      ambientCanvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (motes.length === 0) {
        for (var i = 0; i < 24; i += 1) {
          motes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.22,
            vy: -0.15 - Math.random() * 0.25,
            r: 0.9 + Math.random() * 2,
            a: 0.14 + Math.random() * 0.3,
            phase: Math.random() * Math.PI * 2
          });
        }
      }
    }

    function render() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);
        motes.forEach(function (m) {
          m.x += m.vx;
          m.y += m.vy;
          m.phase += 0.025;
          if (m.y < -10) m.y = height + 10;
          if (m.x < -10) m.x = width + 10;
          if (m.x > width + 10) m.x = -10;

          var alpha = m.a * 0.55 * (0.6 + 0.4 * Math.sin(m.phase));
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(231, 220, 196, " + alpha.toFixed(3) + ")";
          ctx.fill();
        });
      }
      window.requestAnimationFrame(render);
    }

    resize();
    window.addEventListener("resize", resize);
    window.requestAnimationFrame(render);
  }

  /* Smooth auto-scroll tour when visitor clicks "Enter Church" instead of scrolling */
  function startAutoEnter() {
    if (!portal || !heroSection) return;
    if (reducedMotion) {
      heroSection.scrollIntoView({ behavior: "auto" });
      return;
    }

    playChurchChime();
    if (state.autoScrollRaf) window.cancelAnimationFrame(state.autoScrollRaf);

    var startY = window.scrollY;
    var targetY = portal.offsetTop + portal.offsetHeight;
    var distance = Math.max(0, targetY - startY);
    var duration = 2200;
    var startTime = performance.now();

    function step(now) {
      var elapsed = now - startTime;
      var t = clamp(elapsed / duration, 0, 1);
      var eased = easeInOutCubic(t);
      window.scrollTo(0, startY + distance * eased);
      if (t < 1) {
        state.autoScrollRaf = window.requestAnimationFrame(step);
      } else {
        state.autoScrollRaf = null;
      }
    }

    state.autoScrollRaf = window.requestAnimationFrame(step);
  }

  /* Pointer tracking for spotlight & hero card paper sheen */
  window.addEventListener(
    "pointermove",
    function (event) {
      if (window.innerWidth > 0 && window.innerHeight > 0) {
        state.targetX = event.clientX / window.innerWidth;
        state.targetY = event.clientY / window.innerHeight;
      }

      if (heroCard && !reducedMotion) {
        var rect = heroCard.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          var rx = ((event.clientX - rect.left) / rect.width) * 100;
          var ry = ((event.clientY - rect.top) / rect.height) * 100;
          heroCard.style.setProperty("--sheen-x", rx.toFixed(1) + "%");
          heroCard.style.setProperty("--sheen-y", ry.toFixed(1) + "%");
        }
      }
    },
    { passive: true }
  );

  // Cancel auto-scroll gracefully if user manually scrolls with wheel/touch
  window.addEventListener(
    "wheel",
    function () {
      if (state.autoScrollRaf) {
        window.cancelAnimationFrame(state.autoScrollRaf);
        state.autoScrollRaf = null;
      }
    },
    { passive: true }
  );

  if (autoEnterBtn) {
    autoEnterBtn.addEventListener("click", startAutoEnter);
  }

  document.querySelectorAll("[data-replay-portal]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (state.autoScrollRaf) {
        window.cancelAnimationFrame(state.autoScrollRaf);
        state.autoScrollRaf = null;
      }
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    });
  });

  initChurchCanvas();
  startAmbientPageCanvas();
})();
