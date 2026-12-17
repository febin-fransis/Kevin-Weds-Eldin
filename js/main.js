/**
 * Main Invitation Controller — Kevin & Eldin Wedding Website
 * Implements sticky pill nav, modals, toast sharing,
 * IST countdown, .ics download, image fallbacks, and scroll reveals.
 */
(function () {
  "use strict";

  var content = window.WEDDING_CONTENT;
  if (!content) return;

  var toastTimer = null;

  function showToast(message) {
    var toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 2800);
  }

  function hydrateTextAndFallbacks() {
    document.querySelectorAll('[data-bind="partnerOneName"]').forEach(function (el) {
      el.textContent = content.couple.partnerOneName;
    });
    document.querySelectorAll('[data-bind="partnerTwoName"]').forEach(function (el) {
      el.textContent = content.couple.partnerTwoName;
    });

    // Graceful offline/network fallback for remote hero image
    var heroBg = document.getElementById("heroBgImg");
    if (heroBg) {
      heroBg.addEventListener("error", function () {
        heroBg.style.display = "none";
      });
    }
  }

  function initStickyPillNav() {
    var pillBar = document.getElementById("pillNavSection");
    var pills = Array.prototype.slice.call(document.querySelectorAll(".nav-pill[data-section]"));
    if (!pillBar || pills.length === 0) return;

    function onScroll() {
      var rect = pillBar.getBoundingClientRect();
      pillBar.classList.toggle("is-stuck", rect.top <= 1);

      var scrollMark = window.scrollY + 140;
      var activeId = pills[0].dataset.section;
      pills.forEach(function (pill) {
        var sec = document.getElementById(pill.dataset.section);
        if (sec && sec.offsetTop <= scrollMark) {
          activeId = pill.dataset.section;
        }
      });

      pills.forEach(function (pill) {
        pill.classList.toggle("active", pill.dataset.section === activeId);
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function initModals() {
    var activeModal = null;
    var lastFocused = null;

    function openModal(id) {
      var modal = document.getElementById(id);
      if (!modal) return;
      lastFocused = document.activeElement;
      modal.hidden = false;
      activeModal = modal;
      var closeTarget = modal.querySelector("[data-close-modal]");
      if (closeTarget) closeTarget.focus();
    }

    function closeModal() {
      if (!activeModal) return;
      activeModal.hidden = true;
      activeModal = null;
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    document.querySelectorAll("[data-open-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openModal(btn.getAttribute("data-open-modal"));
      });
    });

    document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
      btn.addEventListener("click", closeModal);
    });

    document.querySelectorAll(".modal-backdrop").forEach(function (backdrop) {
      backdrop.addEventListener("click", function (e) {
        if (e.target === backdrop) closeModal();
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && activeModal) {
        closeModal();
      }
    });
  }

  function initCountdown() {
    var daysEl = document.getElementById("cd-days");
    var hoursEl = document.getElementById("cd-hours");
    var minsEl = document.getElementById("cd-minutes");
    var secsEl = document.getElementById("cd-seconds");
    var gridEl = document.getElementById("countdown-display");
    var completeEl = document.getElementById("countdown-complete");
    var completeTitleEl = document.getElementById("countdown-complete-title");
    var completeSubEl = document.getElementById("countdown-complete-sub");

    if (!daysEl || !gridEl) return;

    var targetIso =
      content.event.isoDate + "T" + content.event.startTime24 + ":00" + content.event.timezoneOffset;
    var targetTime = new Date(targetIso).getTime();
    var endOfDayTime = new Date(
      content.event.isoDate + "T23:59:59" + content.event.timezoneOffset
    ).getTime();

    function update() {
      var now = Date.now();
      var diff = targetTime - now;

      if (diff <= 0) {
        gridEl.hidden = true;
        if (completeEl) {
          completeEl.hidden = false;
          if (completeTitleEl) {
            completeTitleEl.textContent =
              now <= endOfDayTime ? "Today we celebrate!" : "Thank you for celebrating with us";
          }
          if (completeSubEl) {
            completeSubEl.textContent = content.event.displayDate + " · " + content.venue.name;
          }
        }
        return false;
      }

      var totalSeconds = Math.floor(diff / 1000);
      daysEl.textContent = String(Math.floor(totalSeconds / 86400)).padStart(2, "0");
      hoursEl.textContent = String(Math.floor((totalSeconds % 86400) / 3600)).padStart(2, "0");
      minsEl.textContent = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
      secsEl.textContent = String(totalSeconds % 60).padStart(2, "0");
      return true;
    }

    if (update()) {
      var timerId = window.setInterval(function () {
        if (!update()) window.clearInterval(timerId);
      }, 1000);
    }
  }

  function initCalendarAndShare() {
    var icsBtn = document.getElementById("download-ics-btn");
    if (icsBtn) {
      icsBtn.addEventListener("click", function () {
        var d = content.event.isoDate.replace(/-/g, "");
        var startT = content.event.startTime24.replace(":", "") + "00";
        var endT = content.event.endTime24.replace(":", "") + "00";
        var ics = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//Kevin and Eldin//Wedding Invitation//EN",
          "BEGIN:VEVENT",
          "UID:kevin-eldin-20270125@febin-fransis.github.io",
          "DTSTART;TZID=Asia/Kolkata:" + d + "T" + startT,
          "DTEND;TZID=Asia/Kolkata:" + d + "T" + endT,
          "SUMMARY:" + content.event.calendarTitle,
          "LOCATION:" + content.venue.name + ", " + content.venue.address,
          "DESCRIPTION:" + content.site.description,
          "END:VEVENT",
          "END:VCALENDAR"
        ].join("\r\n");

        var blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "kevin-eldin-wedding.ics";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast("Wedding calendar (.ics) downloaded!");
      });
    }
  }

  function initScrollReveal() {
    var items = document.querySelectorAll("[data-reveal]");
    var reducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) {
        el.classList.add("is-revealed");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    items.forEach(function (el) {
      observer.observe(el);
    });
  }

  hydrateTextAndFallbacks();
  initStickyPillNav();
  initModals();
  initCountdown();
  initCalendarAndShare();
  initScrollReveal();
})();
