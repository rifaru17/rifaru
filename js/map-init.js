/* =============================================================
   NAV-RS — MAP INITIALIZATION & FLOOR SWITCHING
   Inisialisasi peta Leaflet, kontrol zoom, overlay gambar,
   dan logika perpindahan lantai.
   ============================================================= */
(function (NS) {
  "use strict";
  var S = NS.state;

  // Module-level variables (only used within this module)
  var activeOverlays = [];
  var floorToastTimer = null;

  // ─── Dynamic Zoom Scaling for Markers & Route (Throttled with rAF) ───
  let rAFScheduled = false;
  let lastScaleApplied = -1;
  function updateMarkerScale() {
    if (rAFScheduled) return;
    rAFScheduled = true;
    requestAnimationFrame(() => {
      rAFScheduled = false;
      var map = S.map;
      if (!map) return;
      const zoom = map.getZoom();
      let scale = 1.0;
      if (zoom < 2) {
        scale = 0.35 + ((zoom - (-3)) / (2 - (-3))) * (1.0 - 0.35);
        scale = Math.max(0.24, Math.min(1.0, scale));
      }
      const roundedScale = Math.round(scale * 100) / 100;
      if (Math.abs(roundedScale - lastScaleApplied) >= 0.08) {
        lastScaleApplied = roundedScale;
        const container = map.getContainer();
        if (container) container.style.setProperty('--map-marker-scale', roundedScale.toFixed(2));
      }
    });
  }

  function getRoutePolylineWeights() {
    var map = S.map;
    if (!map) return { inner: 3.5, outline: 5.3 };
    const zoom = map.getZoom();
    let innerWeight = 3.5;
    if (zoom < 0) {
      innerWeight = 2.5;
    } else if (zoom > 2) {
      innerWeight = 4.5;
    } else {
      innerWeight = 2.5 + ((zoom - (-1)) / 3) * 2;
    }
    return {
      inner: Math.max(2, Math.min(5, innerWeight)),
      outline: Math.max(3.5, Math.min(7.5, innerWeight + 1.8))
    };
  }

  function updateRoutePolylineWeight() {
    const weights = getRoutePolylineWeights();
    if (S.floorPolylines && Object.keys(S.floorPolylines).length > 0) {
      Object.values(S.floorPolylines).forEach((fg) => {
        if (fg && typeof fg.eachLayer === "function") {
          fg.eachLayer((layer) => {
            if (layer.options && layer.options.className === "google-route-outline") {
              layer.setStyle({ weight: weights.outline });
            } else if (layer.options && layer.options.className === "google-route-inner") {
              layer.setStyle({ weight: weights.inner });
            }
          });
        }
      });
    } else if (S.polyline && typeof S.polyline.eachLayer === "function") {
      S.polyline.eachLayer((layer) => {
        if (layer.options && layer.options.className === "google-route-outline") {
          layer.setStyle({ weight: weights.outline });
        } else if (layer.options && layer.options.className === "google-route-inner") {
          layer.setStyle({ weight: weights.inner });
        }
      });
    }
  }


  // ─── In-Input Notification ───
  function showInInputNotice(inputEl, message, isError) {
    if (typeof inputEl === "string") {
      inputEl = document.getElementById(inputEl);
    }
    if (!inputEl) {
      inputEl = document.getElementById("rpStartSelect");
    }
    if (!inputEl) return;

    // Guard: If this input already has a valid room name value filled in,
    // do NOT wipe it with a warning notice. This protects QR-set start locations.
    if (inputEl.value && inputEl.value.trim().length > 0) {
      var currentVal = inputEl.value.trim().toLowerCase();
      // Check if the current value matches a known room name
      var roomsList = (typeof rooms !== "undefined" && Array.isArray(rooms)) ? rooms : [];
      for (var ri = 0; ri < roomsList.length; ri++) {
        if (roomsList[ri] && roomsList[ri].name && roomsList[ri].name.toLowerCase() === currentVal) {
          return; // Already has a valid room name, don't overwrite
        }
      }
    }

    const row = inputEl.closest(".rp-field-row");
    if (!inputEl.dataset.originalPlaceholder) {
      inputEl.dataset.originalPlaceholder = inputEl.placeholder || "Pilih lokasi...";
    }

    const textToDisplay = message.startsWith("⚠") ? message : "⚠ " + message;
    inputEl.value = "";
    inputEl.placeholder = textToDisplay;
    inputEl.classList.add("placeholder", isError ? "input-error" : "input-warning");

    if (row) {
      row.classList.remove("input-warning-row", "input-error-row", "shake-prompt");
      void row.offsetWidth; // trigger reflow for animation
      row.classList.add(isError ? "input-error-row" : "input-warning-row", "shake-prompt");
    }

    // Cancel existing timer if any
    if (inputEl._noticeTimer) {
      clearTimeout(inputEl._noticeTimer);
    }

    const clearNotice = () => {
      if (inputEl.placeholder === textToDisplay) {
        inputEl.placeholder = inputEl.dataset.originalPlaceholder || "Pilih...";
      }
      inputEl.classList.remove("input-warning", "input-error");
      if (row) {
        row.classList.remove("input-warning-row", "input-error-row", "shake-prompt");
      }
      inputEl.removeEventListener("input", clearNotice);
      if (inputEl._userClickHandler) {
        inputEl.removeEventListener("click", inputEl._userClickHandler);
        inputEl._userClickHandler = null;
      }
    };

    // Remove old click handler if present
    if (inputEl._userClickHandler) {
      inputEl.removeEventListener("click", inputEl._userClickHandler);
    }

    // Clear notice ONLY when user types
    inputEl.addEventListener("input", clearNotice, { once: true });

    // Or when user manually clicks after 600ms grace period (ignoring programmatic focus)
    inputEl._userClickHandler = () => clearNotice();
    setTimeout(() => {
      if (inputEl._userClickHandler) {
        inputEl.addEventListener("click", inputEl._userClickHandler, { once: true });
      }
    }, 600);

    inputEl._noticeTimer = setTimeout(clearNotice, 2200);
  }

  // ─── Toast Notification (Redirected to In-Input Notice for Errors/Prompts) ───
  function showFloorToast(message) {
    if (!message) return;
    let cleanText = message.replace(/<[^>]*>?/gm, '').trim();
    const isError = message.includes("fa-triangle-exclamation") || cleanText.toLowerCase().includes("sama") || message.includes("fa-location-crosshairs");

    // Only redirect to in-input notice if it is an explicit action prompt or error
    const isPrompt = isError || cleanText.toLowerCase().startsWith("isi") || cleanText.toLowerCase().startsWith("pilih");
    if (!isPrompt) return;

    let targetInput = document.getElementById("rpStartSelect");
    const endInput = document.getElementById("rpEndSelect");
    
    if (cleanText.toLowerCase().includes("tujuan") || (cleanText.toLowerCase().includes("sama") && targetInput && targetInput.value)) {
      if (endInput) targetInput = endInput;
    }
    showInInputNotice(targetInput, cleanText, isError);
  }

  // ─── Switch Floor ───
  function switchFloor(targetFloor, panCoords) {
    if (panCoords === undefined) panCoords = null;
    targetFloor = parseInt(targetFloor);
    if (isNaN(targetFloor) || !S.floorImages[targetFloor]) return;
    if (targetFloor === S.currentFloor && !panCoords) return;

    S.currentFloor = targetFloor;
    const newImage = S.floorImages[S.currentFloor];

    // Update floor buttons UI
    document.querySelectorAll(".floor-btn").forEach((btn) => {
      const f = parseInt(btn.getAttribute("data-floor"));
      btn.classList.toggle("active", f === S.currentFloor);
    });

    // Create new image overlay layer
    const newOverlay = L.imageOverlay(newImage, S.bounds, { opacity: 1, zIndex: 10 }).addTo(S.map);

    // Remove old image overlays safely
    if (Array.isArray(activeOverlays)) {
      activeOverlays.forEach((ov) => {
        try { S.map.removeLayer(ov); } catch (e) {}
      });
    }
    activeOverlays = [newOverlay];

    // Safely update room markers & navigation markers for the active floor
    try {
      if (typeof NS.updateRoomMarkerVisibility === "function") NS.updateRoomMarkerVisibility();
      if (typeof NS.updateNavigationVisibility === "function") NS.updateNavigationVisibility();
      if (window.NavRS && window.NavRS.dev && typeof window.NavRS.dev.render === "function") {
        window.NavRS.dev.render();
      }
    } catch (e) {
      console.warn("Error in updateRoomMarkerVisibility on switchFloor:", e);
    }

    // Smart Focus Behavior on Floor Switch (Instant, No Animation):
    // If a route polyline exists for this floor, fit map view to the route on this floor!
    const activeRouteGroup = (S.floorPolylines && S.floorPolylines[S.currentFloor]) ? S.floorPolylines[S.currentFloor] : null;
    if (activeRouteGroup && typeof activeRouteGroup.getBounds === "function") {
      try {
        const routeBounds = activeRouteGroup.getBounds();
        if (routeBounds && routeBounds.isValid()) {
          const isMobile = window.innerWidth < 900;
          const topPad = isMobile ? 250 : 180;
          const botPad = isMobile ? 120 : 100;
          const sidePad = isMobile ? 35 : 55;
          S.map.fitBounds(routeBounds, {
            paddingTopLeft: [sidePad, topPad],
            paddingBottomRight: [sidePad, botPad],
            maxZoom: isMobile ? -0.15 : 0.05,
            animate: false
          });
          return;
        }
      } catch (e) {}
    }

    if (panCoords) {
      try {
        const isMobile = window.innerWidth < 900;
        const targetZ = isMobile ? -0.15 : 0.05;
        S.map.setView(panCoords, targetZ, { animate: false });
      } catch (e) {}
    } else {
      fitMapToBuilding(false);
    }
  }

  function fitMapToBuilding(animate) {
    if (!S.map) return;
    S.map.fitBounds(S.bounds, {
      padding: [10, 10],
      animate: Boolean(animate),
      duration: 0.35
    });
  }

  function updateOptimalMinZoom() {
    if (!S.map) return;
    try {
      const fitZoom = S.map.getBoundsZoom(S.bounds, false, [20, 20]);
      const optimalMin = Math.floor((fitZoom - 0.05) * 100) / 100;
      S.map.setMinZoom(optimalMin);
    } catch (e) {
      S.map.setMinZoom(window.innerWidth < 640 ? -2.6 : -1.8);
    }
  }

  // ─── Register Functions on Namespace ───
  NS.updateMarkerScale = updateMarkerScale;
  NS.getRoutePolylineWeights = getRoutePolylineWeights;
  NS.updateRoutePolylineWeight = updateRoutePolylineWeight;
  NS.showInInputNotice = showInInputNotice;
  NS.showFloorToast = showFloorToast;
  NS.switchFloor = switchFloor;
  NS.fitMapToBuilding = fitMapToBuilding;
  NS.updateOptimalMinZoom = updateOptimalMinZoom;

  // ─── Init: Create Map & Set Up Events ───
  NS.initMap = function () {
    // Create Leaflet map with robust 60fps options (Smooth hardware acceleration, 0ms lag)
    const initialIsMobile = window.innerWidth < 640;
    const map = L.map("map", {
      crs: L.CRS.Simple,
      minZoom: initialIsMobile ? -2.6 : -1.8,
      maxZoom: 4.5,
      zoomSnap: 0,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 50,
      wheelDebounceTime: 30,
      bounceAtZoomLimits: false,
      preferCanvas: true,
      zoomAnimation: true,
      zoomAnimationThreshold: 4,
      fadeAnimation: false,
      // 1:1 Direct Tracking: Map stops 100% dead on touch release (zero slide, zero momentum drift)
      inertia: false,
      tap: false,
      doubleClickZoom: false,
      worldCopyJump: false,
      // Balanced bounding area with elastic boundary buffer to eliminate jitter
      maxBounds: [
        [S.bounds[0][0] - 600, S.bounds[0][1] - 600],
        [S.bounds[1][0] + 600, S.bounds[1][1] + 600]
      ],
      maxBoundsViscosity: 0.6,
      zoomControl: false,
      attributionControl: false,
    });
    S.map = map;
    window.map = map;

    // Zoom control buttons (+/-) removed per user instruction to keep map clean

    // Initial marker scale calculation
    updateMarkerScale();

    let lastZoomHandled = null;

    // Fast Zoom End Handler: Updates scale and polyline weight when zoom changed
    map.on("zoomend", () => {
      const currentZoom = map.getZoom();
      if (currentZoom !== lastZoomHandled) {
        lastZoomHandled = currentZoom;
        updateMarkerScale();
        updateRoutePolylineWeight();
      }
    });

    // Load the manually cropped high-resolution PNG image map overlay
    const mapOverlay = L.imageOverlay(S.mapImage, S.bounds).addTo(map);
    activeOverlays = [mapOverlay];

    // Optimize initial camera fit: if QR/start room is preset, focus directly on it; otherwise fit hospital building
    const isMobile = window.innerWidth < 640;
    let startRoomObj = null;
    if (S.navigationStartNode && Array.isArray(rooms)) {
      startRoomObj = rooms.find(r => r && (r.node === S.navigationStartNode || r.id === S.navigationStartNode));
    }

    if (startRoomObj && startRoomObj.coords) {
      const offsetY = isMobile ? -30 : -10;
      map.setView([startRoomObj.coords[0] + offsetY, startRoomObj.coords[1]], 0.48);
    } else {
      fitMapToBuilding(false);
    }
    S.isMapInitialized = true;

    // Bind floating floor switcher buttons
    document.getElementById("btnFloor1")?.addEventListener("click", () => switchFloor(1));
    document.getElementById("btnFloor2")?.addEventListener("click", () => switchFloor(2));

    // Set optimal locked minZoom for active screen resolution
    updateOptimalMinZoom();
    window.addEventListener("resize", function () {
      updateOptimalMinZoom();
    }, { passive: true });

    // Fix Leaflet default icon paths dari CDN
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
      shadowAnchor: [12, 41],
    });
  };

})(window.NavRS);
