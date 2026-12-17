/**
 * Always-On Background Wedding Music Controller & Click-to-Start 0–100% Preloader
 * Silently preloads ./assets/audio/wedding-music.mp3 in the background, waits for
 * the visitor to click "Click to Start" to unlock browser audio playback, animates
 * the Kevin & Eldin loading bar smoothly from 0% to 100%, and then starts playing
 * the full song automatically on continuous loop as the page appears.
 */
(function () {
  "use strict";

  var toggleBtn = document.getElementById("musicToggle");
  var audioEl = document.getElementById("weddingMusicAudio");
  var preloaderEl = document.getElementById("pagePreloader");
  var statusEl = document.getElementById("preloaderStatus");
  var progressBarEl = document.getElementById("preloaderProgressBar");
  var progressFillEl = document.getElementById("preloaderProgressFill");
  var percentEl = document.getElementById("preloaderPercent");
  var startBtn = document.getElementById("preloaderStartBtn");
  var skipBtn = document.getElementById("preloaderSkipBtn");

  if (!audioEl) return;

  var START_OFFSET_SEC = 5;

  var reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var state = {
    isPlaying: false,
    userPaused: false,
    preloadDone: !preloaderEl,
    isPriming: false
  };

  function renderPillUI(playing) {
    state.isPlaying = Boolean(playing);
    if (!toggleBtn) return;
    toggleBtn.classList.toggle("is-playing", state.isPlaying);
    toggleBtn.setAttribute("aria-pressed", state.isPlaying ? "true" : "false");
    toggleBtn.setAttribute(
      "aria-label",
      state.isPlaying ? "Pause background music" : "Play background music"
    );
  }

  var unlockEvents = [
    "pointerdown",
    "touchstart",
    "touchend",
    "mousedown",
    "mouseup",
    "click",
    "keydown",
    "wheel"
  ];

  function attachUnlockListeners() {
    unlockEvents.forEach(function (ev) {
      window.addEventListener(ev, onFirstGesture, { passive: true });
    });
  }

  function detachUnlockListeners() {
    unlockEvents.forEach(function (ev) {
      window.removeEventListener(ev, onFirstGesture);
    });
  }

  function ensureStartOffset() {
    if (audioEl.readyState >= 1 && audioEl.currentTime < START_OFFSET_SEC) {
      try {
        audioEl.currentTime = START_OFFSET_SEC;
      } catch (_) {
        // Ignore seek errors before metadata is ready
      }
    }
  }

  function primeAudioFromClick() {
    if (state.preloadDone || state.userPaused) return;
    state.isPriming = true;
    audioEl.muted = true;
    audioEl.volume = 0;

    try {
      var p = audioEl.play();
      if (p && typeof p.then === "function") {
        p.then(function () {
          state.isPriming = false;
          if (!state.preloadDone) {
            audioEl.pause();
            ensureStartOffset();
            audioEl.muted = false;
            audioEl.volume = 0.75;
          } else {
            ensureStartOffset();
            audioEl.muted = false;
            audioEl.volume = 0.75;
            renderPillUI(!audioEl.paused);
          }
        }).catch(function () {
          state.isPriming = false;
          audioEl.muted = false;
          audioEl.volume = 0.75;
        });
      } else {
        state.isPriming = false;
        audioEl.pause();
        ensureStartOffset();
        audioEl.muted = false;
        audioEl.volume = 0.75;
      }
    } catch (_) {
      state.isPriming = false;
      audioEl.muted = false;
      audioEl.volume = 0.75;
    }
  }

  function startMusic() {
    if (!state.preloadDone || state.userPaused) return;
    if (!audioEl.currentSrc && !audioEl.getAttribute("src")) return;
    state.isPriming = false;
    audioEl.muted = false;
    audioEl.volume = 0.75;
    audioEl.loop = true;
    ensureStartOffset();

    try {
      var playPromise = audioEl.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(function () {
            ensureStartOffset();
            renderPillUI(true);
            detachUnlockListeners();
          })
          .catch(function () {
            renderPillUI(false);
            attachUnlockListeners();
          });
      } else {
        renderPillUI(!audioEl.paused);
      }
    } catch (_) {
      renderPillUI(false);
      attachUnlockListeners();
    }
  }

  function pauseMusicByUser() {
    state.userPaused = true;
    try {
      audioEl.pause();
    } catch (_) {
      // Ignore pause errors
    }
    renderPillUI(false);
    detachUnlockListeners();
  }

  function renderProgressBar(value, statusText) {
    var clamped = Math.max(0, Math.min(100, value));
    var displayInt = clamped >= 100 ? 100 : Math.floor(clamped);
    if (progressFillEl) progressFillEl.style.width = clamped.toFixed(2) + "%";
    if (percentEl) percentEl.textContent = displayInt + "%";
    if (progressBarEl) progressBarEl.setAttribute("aria-valuenow", String(displayInt));
    if (statusText && statusEl) statusEl.textContent = statusText;
  }

  function readAudioBufferPercent() {
    if (audioEl.readyState >= 4) return 100;
    try {
      if (audioEl.duration > 0 && audioEl.buffered && audioEl.buffered.length > 0) {
        var bufferedEnd = audioEl.buffered.end(audioEl.buffered.length - 1);
        return Math.min(92, Math.max(15, (bufferedEnd / audioEl.duration) * 92));
      }
    } catch (_) {
      // Ignore buffered range read errors
    }
    if (audioEl.readyState >= 3) return 75;
    if (audioEl.readyState >= 2) return 45;
    if (audioEl.readyState >= 1) return 22;
    return 10;
  }

  function readPageProgressPercent() {
    if (document.readyState === "complete") return 100;
    if (document.readyState === "interactive") return 60;
    return 25;
  }

  function preloadMusicAndPage() {
    if (audioEl.networkState === 0) {
      audioEl.load();
    }

    if (!preloaderEl) {
      state.preloadDone = true;
      startMusic();
      return;
    }

    var audioReady = audioEl.readyState >= 4;
    var pageReady = document.readyState === "complete";
    var started = !startBtn;
    var displayProgress = 0;
    var revealed = false;
    var rafId = null;
    var lastTs = performance.now();

    var canplayFallbackTimer = null;
    var skipTimer = null;
    var safetyTimer = null;

    function markAudioReady() {
      audioReady = true;
      if (canplayFallbackTimer) {
        window.clearTimeout(canplayFallbackTimer);
        canplayFallbackTimer = null;
      }
    }

    function onCanPlay() {
      if (!audioReady && !canplayFallbackTimer) {
        canplayFallbackTimer = window.setTimeout(markAudioReady, 900);
      }
    }

    function onPageLoad() {
      pageReady = true;
    }

    audioEl.addEventListener("canplaythrough", markAudioReady);
    audioEl.addEventListener("canplay", onCanPlay);
    audioEl.addEventListener("error", markAudioReady);

    if (!pageReady) {
      window.addEventListener("load", onPageLoad);
    }

    function revealPage() {
      if (revealed) return;
      revealed = true;
      state.preloadDone = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (skipTimer) window.clearTimeout(skipTimer);
      if (safetyTimer) window.clearTimeout(safetyTimer);
      if (canplayFallbackTimer) window.clearTimeout(canplayFallbackTimer);
      audioEl.removeEventListener("canplaythrough", markAudioReady);
      audioEl.removeEventListener("canplay", onCanPlay);
      audioEl.removeEventListener("error", markAudioReady);
      window.removeEventListener("load", onPageLoad);

      renderProgressBar(100, "Ready");
      startMusic();

      var revealDelay = reducedMotion ? 0 : 220;
      var fadeDuration = reducedMotion ? 0 : 460;

      window.setTimeout(function () {
        document.documentElement.classList.remove("is-preloading");
        preloaderEl.classList.add("is-leaving");
        if (audioEl.paused) startMusic();

        window.setTimeout(function () {
          preloaderEl.hidden = true;
        }, fadeDuration);
      }, revealDelay);
    }

    function tick(now) {
      if (revealed || !started) return;
      var dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      var allReady = audioReady && pageReady;

      if (allReady) {
        if (reducedMotion) {
          displayProgress = 100;
        } else {
          var step = Math.max(dt * 92, (100 - displayProgress) * Math.min(1, dt * 8));
          displayProgress = Math.min(100, displayProgress + step);
        }
      } else {
        var audioPct = audioReady ? 100 : readAudioBufferPercent();
        var pagePct = pageReady ? 100 : readPageProgressPercent();
        var target = Math.min(96, Math.round(audioPct * 0.7 + pagePct * 0.3));
        displayProgress += (Math.max(target, displayProgress) - displayProgress) * Math.min(1, dt * 7);
      }

      renderProgressBar(
        displayProgress,
        displayProgress >= 100 ? "Ready" : "Loading\u2026"
      );

      if (allReady && displayProgress >= 100) {
        revealPage();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    }

    function beginLoading() {
      if (started || revealed) return;
      started = true;
      if (startBtn) startBtn.hidden = true;
      primeAudioFromClick();

      skipTimer = window.setTimeout(function () {
        if (!revealed && skipBtn) skipBtn.hidden = false;
      }, 4500);

      safetyTimer = window.setTimeout(function () {
        audioReady = true;
        pageReady = true;
        revealPage();
      }, 12000);

      lastTs = performance.now();
      renderProgressBar(0, "Loading\u2026");
      rafId = window.requestAnimationFrame(tick);
    }

    if (startBtn) {
      renderProgressBar(0, "Click below to begin");
      startBtn.addEventListener("click", beginLoading);
    } else {
      beginLoading();
    }

    if (skipBtn) {
      skipBtn.addEventListener("click", function () {
        audioReady = true;
        pageReady = true;
        revealPage();
      });
    }
  }

  audioEl.addEventListener("play", function () {
    if (state.isPriming) return;
    renderPillUI(true);
    detachUnlockListeners();
  });

  audioEl.addEventListener("pause", function () {
    if (state.isPriming) return;
    renderPillUI(false);
    if (state.preloadDone && !state.userPaused && !document.hidden) {
      attachUnlockListeners();
    }
  });

  audioEl.addEventListener("loadedmetadata", ensureStartOffset);

  audioEl.addEventListener("timeupdate", function () {
    if (state.preloadDone) ensureStartOffset();
  });

  audioEl.addEventListener("canplay", function () {
    ensureStartOffset();
    if (state.preloadDone && !state.userPaused && audioEl.paused) startMusic();
  });

  audioEl.addEventListener("ended", function () {
    if (!state.preloadDone || state.userPaused) return;
    audioEl.currentTime = START_OFFSET_SEC;
    startMusic();
  });

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && state.preloadDone && !state.userPaused && audioEl.paused) {
      startMusic();
    }
  });

  if (toggleBtn) {
    toggleBtn.addEventListener("click", function () {
      if (state.isPlaying) {
        pauseMusicByUser();
      } else {
        state.userPaused = false;
        startMusic();
      }
    });
  }

  function onFirstGesture(event) {
    if (event && event.target && toggleBtn && toggleBtn.contains(event.target)) return;
    if (!state.preloadDone || state.userPaused) return;
    if (!audioEl.paused) {
      detachUnlockListeners();
      return;
    }
    startMusic();
  }

  renderPillUI(!audioEl.paused);
  attachUnlockListeners();
  preloadMusicAndPage();
})();
