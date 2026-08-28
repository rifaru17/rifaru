/* =============================================================
   NAV-RS — THEME MANAGER (Dark Mode Toggle)
   Mengelola switching tema Light ↔ Dark, persistence di
   localStorage, auto-detect preferensi OS, dan filter peta.
   ============================================================= */
(function (NS) {
  "use strict";

  var STORAGE_KEY = "nav_rs_theme";
  var META_THEME_COLOR_LIGHT = "#f8fafc";
  var META_THEME_COLOR_DARK = "#242424";

  // ─── Resolve Initial Theme ───
  // Prioritas: localStorage > default light mode
  function getInitialTheme() {
    try {
      var stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "dark" || stored === "light") return stored;
    } catch (e) {}

    // Default to light mode (mode siang) on first open
    return "light";
  }

  // ─── Apply Theme to DOM ───
  function applyTheme(theme) {
    var root = document.documentElement;
    
    // Add theme-switching class to suspend expensive layout transitions
    root.classList.add("theme-switching");

    requestAnimationFrame(function () {
      root.setAttribute("data-theme", theme);

      // Update <meta name="theme-color"> for mobile browser chrome
      var metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (metaThemeColor) {
        metaThemeColor.setAttribute("content", theme === "dark" ? META_THEME_COLOR_DARK : META_THEME_COLOR_LIGHT);
      }

      // Update toggle button icon (bulan ↔ matahari)
      var toggleBtn = document.getElementById("btnThemeToggle");
      if (toggleBtn) {
        var icon = toggleBtn.querySelector(".theme-icon");
        if (icon) {
          if (theme === "dark") {
            icon.className = "fa-solid fa-sun theme-icon";
            toggleBtn.title = "Ganti ke Light Mode";
            toggleBtn.setAttribute("aria-label", "Ganti ke Light Mode");
          } else {
            icon.className = "fa-solid fa-moon theme-icon";
            toggleBtn.title = "Ganti ke Dark Mode";
            toggleBtn.setAttribute("aria-label", "Ganti ke Dark Mode");
          }
        }
      }

      // Persist preference
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch (e) {}

      // Clean up theme-switching class after frame composite
      requestAnimationFrame(function () {
        setTimeout(function () {
          root.classList.remove("theme-switching");
        }, 100);
      });
    });
  }

  // ─── Toggle Theme ───
  function toggleTheme() {
    var current = document.documentElement.getAttribute("data-theme") || "light";
    var next = current === "dark" ? "light" : "dark";
    applyTheme(next);
  }

  // ─── Listen for OS Theme Changes (real-time) ───
  function watchOSTheme() {
    if (!window.matchMedia) return;
    var mq = window.matchMedia("(prefers-color-scheme: dark)");

    var handler = function (e) {
      // Only auto-switch if user hasn't manually set a preference
      try {
        var stored = localStorage.getItem(STORAGE_KEY);
        // If user has explicitly toggled, respect their choice
        if (stored) return;
      } catch (ex) {}
      applyTheme(e.matches ? "dark" : "light");
    };

    // Modern browsers
    if (mq.addEventListener) {
      mq.addEventListener("change", handler);
    } else if (mq.addListener) {
      // Legacy Safari
      mq.addListener(handler);
    }
  }

  // ─── Register on Namespace ───
  NS.toggleTheme = toggleTheme;
  NS.applyTheme = applyTheme;

  // ─── Init: Apply Theme & Bind Toggle Button ───
  NS.initTheme = function () {
    var theme = getInitialTheme();
    applyTheme(theme);

    // Bind toggle button click
    var toggleBtn = document.getElementById("btnThemeToggle");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        toggleTheme();
      });
    }

    // Watch OS theme changes
    watchOSTheme();
  };

})(window.NavRS);
