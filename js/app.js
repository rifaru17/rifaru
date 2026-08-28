/* =============================================================
   NAV-RS — APPLICATION ORCHESTRATOR v3.0
   Entry point utama. Menginisialisasi semua modul setelah
   DOM siap. Lihat file terpisah untuk implementasi modul:
   - state.js          → Shared state & localStorage loading
   - map-init.js       → Inisialisasi peta Leaflet & lantai
   - icons.js          → Utilitas ikon & kategori
   - markers.js        → Manajemen marker & visibility
   - navigation.js     → Routing Dijkstra & navigasi
   - route-planner.js  → Panel route planner & autocomplete
   - ui.js             → Search, drawer, tabs, detail views
   - theme.js          → Dark mode toggle, persistence, OS detection
   ============================================================= */

function initNavRSApp() {
  var NS = window.NavRS || {};
  var S = NS.state || {};

  // 0. Sinkronisasi Data Cloud Otomatis dari Vercel Blob (Background Fast Sync)
  if (typeof fetch === "function") {
    fetch("/api/map-data")
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .then(function (json) {
        if (json && json.success && json.data) {
          var cloud = json.data;
          var updated = false;
          if (Array.isArray(cloud.rooms) && cloud.rooms.length > 0) {
            rooms.length = 0;
            cloud.rooms.forEach(function (r) { rooms.push(r); });
            try { localStorage.setItem("nav_rs_rooms", JSON.stringify(cloud.rooms)); } catch (e) {}
            updated = true;
          }
          if (Array.isArray(cloud.corridorNodes) && cloud.corridorNodes.length > 0) {
            corridorNodes.length = 0;
            cloud.corridorNodes.forEach(function (n) { corridorNodes.push(n); });
            try { localStorage.setItem("nav_rs_corridorNodes", JSON.stringify(cloud.corridorNodes)); } catch (e) {}
            updated = true;
          }
          if (Array.isArray(cloud.corridorEdges) && cloud.corridorEdges.length > 0) {
            corridorEdges.length = 0;
            cloud.corridorEdges.forEach(function (e) { corridorEdges.push(e); });
            try { localStorage.setItem("nav_rs_corridorEdges", JSON.stringify(cloud.corridorEdges)); } catch (e) {}
            updated = true;
          }
          if (updated && window.NavRS) {
            if (typeof window.NavRS.syncRoomMarkersWithData === "function") {
              window.NavRS.syncRoomMarkersWithData();
            }
            if (typeof window.NavRS.updateRoomMarkerVisibility === "function") {
              window.NavRS.updateRoomMarkerVisibility();
            }
          }
        }
      })
      .catch(function () {});
  }

  // 1. Inisialisasi Peta (Leaflet map, zoom, lantai)
  try {
    if (typeof NS.initMap === "function") NS.initMap();
  } catch (e) {
    console.error("Error in initMap:", e);
  }

  // 2. Inisialisasi Marker Ruangan
  try {
    if (typeof NS.initMarkers === "function") NS.initMarkers();
  } catch (e) {
    console.error("Error in initMarkers:", e);
  }

  // 3. Inisialisasi Route Planner Panel
  try {
    if (typeof NS.initRoutePlanner === "function") NS.initRoutePlanner();
  } catch (e) {
    console.error("Error in initRoutePlanner:", e);
  }

  // 4. Inisialisasi Komponen UI (search, drawer, tabs, dll.)
  try {
    if (typeof NS.initUI === "function") NS.initUI();
  } catch (e) {
    console.error("Error in initUI:", e);
  }

  // 5. Inisialisasi Dark Mode / Theme Manager
  try {
    if (typeof NS.initTheme === "function") NS.initTheme();
  } catch (e) {
    console.error("Error in initTheme:", e);
  }

  // 6. Handle QR Location / Barcode URL parameter (?from=, ?start=, dll.)
  try {
    if (typeof NS.applyQrLocation === "function") {
      NS.applyQrLocation();
    } else if (typeof NS.updateUserMarker === "function" && new URLSearchParams(window.location.search).has("from")) {
      NS.updateUserMarker();
    }
  } catch (e) {
    console.error("Error in QR/User marker handling:", e);
  }

  // 7. Update visibility awal
  try {
    if (typeof NS.updateRoomMarkerVisibility === "function") NS.updateRoomMarkerVisibility();
  } catch (e) {
    console.error("Error in updateRoomMarkerVisibility:", e);
  }

  // 8. Sembunyikan Animasi Preloader / Splash Screen (Guaranteed zero-hang release)
  var preloader = document.getElementById("appPreloader");
  if (preloader) {
    var isPreloaderReleased = false;
    var releasePreloader = function () {
      if (isPreloaderReleased) return;
      isPreloaderReleased = true;
      preloader.classList.add("loaded");
      setTimeout(function () {
        if (preloader && preloader.parentNode) preloader.parentNode.removeChild(preloader);
      }, 700);

      // Pre-warm denah lantai 2 di background saat CPU santai
      if (S.floorImages && S.floorImages[2]) {
        var lt2Img = new Image();
        lt2Img.src = S.floorImages[2];
        if (typeof lt2Img.decode === "function") {
          lt2Img.decode().catch(function () {});
        }
      }
    };

    var prewarmTasks = [];
    var mainMapImg = new Image();
    mainMapImg.src = (S.floorImages && S.floorImages[1]) || S.mapImage || "denahrs_1.png";
    if (typeof mainMapImg.decode === "function") {
      prewarmTasks.push(mainMapImg.decode().catch(function () {}));
    }
    if (document.fonts && typeof document.fonts.ready !== "undefined") {
      prewarmTasks.push(document.fonts.ready.catch(function () {}));
    }
    var minDelay = new Promise(function (resolve) {
      setTimeout(resolve, 400);
    });
    prewarmTasks.push(minDelay);

    var safetyTimeout = new Promise(function (resolve) {
      setTimeout(resolve, 1200);
    });

    Promise.race([Promise.all(prewarmTasks), safetyTimeout]).then(function () {
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(releasePreloader, { timeout: 250 });
      } else {
        setTimeout(releasePreloader, 50);
      }
    });

    // Hard fallback: release preloader at 1.8s regardless of anything
    setTimeout(releasePreloader, 1800);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initNavRSApp);
} else {
  initNavRSApp();
}
