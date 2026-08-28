/* =============================================================
   NAV-RS — MARKER MANAGEMENT & VISIBILITY
   Manajemen marker ruangan, user position marker,
   anti-collision label, dan visibility filter.
   ============================================================= */
(function (NS) {
  "use strict";
  var S = NS.state;

  // Module-level variable
  var lastSelectedId = null;

  // ─── User Position Marker (Pulsing Blue Dot + Room Name Label) ───
  function updateUserMarker() {
    if (!S.map) return;

    const rpStartInput = document.getElementById("rpStartSelect");
    const rawVal = rpStartInput ? rpStartInput.value.trim() : "";
    let targetNodeId = S.navigationStartNode;
    if (!targetNodeId && rawVal) {
      if (typeof NS.resolveNodeFromInputText === "function") {
        targetNodeId = NS.resolveNodeFromInputText(rawVal);
      } else if (Array.isArray(rooms)) {
        const found = rooms.find(r => r && (r.name || "").toLowerCase() === rawVal.toLowerCase());
        if (found) targetNodeId = found.node || found.id;
      }
    }
    if (!targetNodeId) targetNodeId = S.currentUserNode;

    const hasStartVal = Boolean(S.navigationStartNode) || Boolean(rawVal !== "");

    if (!hasStartVal || !targetNodeId) {
      if (S.userMarker) S.userMarker.setOpacity(0);
      return;
    }

    let nodeCoords = null;
    let roomFloor = 1;
    let roomLabelText = rawVal || "Posisi Anda";

    const room = Array.isArray(rooms) ? rooms.find((r) => r && (r.node === targetNodeId || r.id === targetNodeId)) : null;
    if (room && room.coords) {
      nodeCoords = room.coords;
      roomLabelText = room.name || roomLabelText;
      S.currentUserNode = room.node || targetNodeId;
      roomFloor = (typeof NS.getNodeFloor === "function") ? NS.getNodeFloor(room.node || room.id) : (room.floor || 1);
    } else {
      const corr = Array.isArray(corridorNodes) ? corridorNodes.find((n) => n && n.id === targetNodeId) : null;
      if (corr && corr.coords) {
        nodeCoords = corr.coords;
        S.currentUserNode = corr.id;
        roomFloor = (typeof NS.getNodeFloor === "function") ? NS.getNodeFloor(corr.id) : 1;
      }
    }

    if (!nodeCoords) {
      if (S.userMarker) S.userMarker.setOpacity(0);
      return;
    }

    const isFloorMatch = (S.currentFloor === roomFloor);
    const isVisible = isFloorMatch && !S.navigationEndNode && !S.startRouteMarker;

    const escapedLabel = NS.escapeHTML ? NS.escapeHTML(roomLabelText) : roomLabelText;
    const userHtml = '\
      <div class="google-my-location user-live-location">\
        <div class="g-dot-core"></div>\
        <div class="g-dot-pulse"></div>\
        <span class="g-user-dot-label">' + escapedLabel + '</span>\
      </div>\
    ';

    const userIcon = L.divIcon({
      className: "google-my-location-marker",
      html: userHtml,
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    });

    if (S.userMarker) {
      S.userMarker.setLatLng(nodeCoords);
      S.userMarker.setIcon(userIcon);
      S.userMarker.floor = roomFloor;
      if (!S.map.hasLayer(S.userMarker)) S.userMarker.addTo(S.map);
      S.userMarker.setOpacity(isVisible ? 1 : 0);
    } else {
      S.userMarker = L.marker(nodeCoords, {
        icon: userIcon,
        zIndexOffset: 2200,
      }).addTo(S.map);
      S.userMarker.floor = roomFloor;
      S.userMarker.setOpacity(isVisible ? 1 : 0);
    }

    // Hide the room's default category marker while the pulsing blue dot + label is active on that spot
    if (room && S.markers && S.markers[room.id]) {
      if (isVisible) {
        S.markers[room.id].setOpacity(0);
        if (!S.hiddenRoomMarkerIds.includes(room.id)) {
          S.hiddenRoomMarkerIds.push(room.id);
        }
      }
    }
  }



  // ─── Sync Room Markers with Data Array (Add new rooms, Remove deleted rooms) ───
  function syncRoomMarkersWithData() {
    if (!S.map || !S.markers) return;

    // 1. Remove markers for rooms that no longer exist in rooms array
    Object.keys(S.markers).forEach((id) => {
      const exists = Array.isArray(rooms) && rooms.some((r) => r && r.id === id);
      if (!exists) {
        try {
          S.map.removeLayer(S.markers[id]);
        } catch (e) {}
        delete S.markers[id];
      }
    });

    // 2. Add markers for new rooms in rooms array & sync positions
    if (Array.isArray(rooms)) {
      rooms.forEach((r) => {
        if (!r || !r.id || !r.coords) return;
        if (!S.markers[r.id]) {
          const m = L.marker(r.coords, {
            alt: r.name,
            icon: NS.createRoomIcon(r, false)
          }).addTo(S.map);

          S.markers[r.id] = m;

          m.on("click", () => {
            if (typeof NS.selectRoom === "function") NS.selectRoom(r.id, true);
          });
        } else {
          S.markers[r.id].setLatLng(r.coords);
        }
      });
    }
  }

  // ─── Update Room Marker Visibility (Category Filter & Floor) ───
  function updateRoomMarkerVisibility() {
    if (S.isDev) return;
    if (!S.map || !S.markers || typeof rooms === "undefined" || !rooms) return;

    if (Object.keys(S.markers).length !== rooms.length) {
      syncRoomMarkersWithData();
    }

    const currentFloor = S.currentFloor;
    const activeCategory = S.activeQuickCategory;
    const isAllCat = (activeCategory === "all");
    const isToiletCat = (activeCategory === "toilet");
    const hiddenNavIds = Array.isArray(S.hiddenRoomMarkerIds) ? S.hiddenRoomMarkerIds : [];

    for (let i = 0; i < rooms.length; i++) {
      const r = rooms[i];
      if (!r) continue;
      const marker = S.markers[r.id];
      if (!marker) continue;

      const rFloor = r.floor || 1;
      const isFloorVisible = (rFloor === currentFloor);
      const isHiddenNav = (hiddenNavIds.length > 0 && hiddenNavIds.includes(r.id));
      const markerEl = marker.getElement();

      if (!isFloorVisible || isHiddenNav) {
        marker.setOpacity(0);
        if (markerEl && markerEl.style.pointerEvents !== "none") markerEl.style.pointerEvents = "none";
        continue;
      }

      // Filter room markers by active category
      let isCatMatch = isAllCat;
      if (!isCatMatch) {
        const cat = NS.normalizeCategory(r);
        const rName = (r.name || "").toLowerCase();
        const isToiletMatch = isToiletCat && (rName.includes("toilet") || rName.includes("wc") || cat === "toilet");
        isCatMatch = (cat === activeCategory || isToiletMatch);
      }

      if (isCatMatch) {
        marker.setOpacity(1);
        if (markerEl) {
          if (markerEl.style.pointerEvents !== "auto") markerEl.style.pointerEvents = "auto";
          if (markerEl.style.filter !== "none") markerEl.style.filter = "none";
        }
      } else {
        // Dim non-matching rooms
        marker.setOpacity(0.3);
        if (markerEl && markerEl.style.pointerEvents !== "auto") markerEl.style.pointerEvents = "auto";
      }
    }
    updateNavigationVisibility();
  }


  // ─── Reset Quick Category Filter ───
  function resetQuickCategoryFilter() {
    S.activeQuickCategory = "all";
    const bar = document.getElementById("quickCategoryBar");
    if (bar) {
      bar.querySelectorAll(".quick-cat-chip").forEach((c) => c.classList.remove("active"));
    }
    updateRoomMarkerIcons(true);
  }

  // ─── Update Room Marker Icons (Selection & Category Focus — Zero DOM Thrashing) ───
  let lastActiveCategory = "all";
  function updateRoomMarkerIcons(forceAll) {
    if (!S.markers || typeof rooms === "undefined" || !rooms) return;

    const currentSelectedId = S.selectedId;
    const currentCategory = S.activeQuickCategory;
    const categoryChanged = (currentCategory !== lastActiveCategory);
    lastActiveCategory = currentCategory;

    // Fast path: If only room selection changed, ONLY update the 2 affected markers!
    if (!forceAll && !categoryChanged) {
      if (lastSelectedId === currentSelectedId) return;

      // 1. Deselect previous marker
      if (lastSelectedId && S.markers[lastSelectedId]) {
        const oldRoom = rooms.find(r => r.id === lastSelectedId);
        if (oldRoom) {
          const oldMarker = S.markers[lastSelectedId];
          oldMarker._cachedPoiEl = null;
          oldMarker._cachedLabelEl = null;
          oldMarker.setIcon(NS.createRoomIcon(oldRoom, false));
          const oldEl = oldMarker.getElement();
          if (oldEl) {
            oldEl.style.zIndex = "";
            oldEl.classList.remove("focused-cat-marker");
          }
        }
      }

      // 2. Select new marker
      if (currentSelectedId && S.markers[currentSelectedId]) {
        const newRoom = rooms.find(r => r.id === currentSelectedId);
        if (newRoom) {
          const newMarker = S.markers[currentSelectedId];
          newMarker._cachedPoiEl = null;
          newMarker._cachedLabelEl = null;
          newMarker.setIcon(NS.createRoomIcon(newRoom, true));
          const newEl = newMarker.getElement();
          if (newEl) {
            newEl.style.zIndex = "1100";
          }
        }
      }

      lastSelectedId = currentSelectedId;
      updateRoomMarkerVisibility();
      return;
    }

    // Full path: Category changed or forced update
    for (let i = 0; i < rooms.length; i++) {
      const r = rooms[i];
      if (!r) continue;
      const marker = S.markers[r.id];
      if (!marker) continue;

      const isHidden = Array.isArray(S.hiddenRoomMarkerIds) && S.hiddenRoomMarkerIds.includes(r.id);
      if (isHidden) {
        if (marker.options.opacity !== 0) marker.setOpacity(0);
        continue;
      }
      const isSelected = (r.id === currentSelectedId);
      const wasSelected = (r.id === lastSelectedId);

      const cat = NS.normalizeCategory(r);
      const rName = (r.name || "").toLowerCase();
      const isToiletMatch = (currentCategory === "toilet") && (rName.includes("toilet") || rName.includes("wc") || cat === "toilet");
      const isCatMatch = (currentCategory !== "all") && (cat === currentCategory || isToiletMatch);

      // Only re-create icon if selection state changed or forceAll is true
      if (forceAll || isSelected !== wasSelected) {
        marker._cachedPoiEl = null;
        marker._cachedLabelEl = null;
        marker.setIcon(NS.createRoomIcon(r, isSelected));
      }

      const el = marker.getElement();
      if (el) {
        if (isCatMatch && !isSelected) {
          el.classList.add("focused-cat-marker");
        } else {
          el.classList.remove("focused-cat-marker");
        }
      }
    }

    lastSelectedId = currentSelectedId;
    updateRoomMarkerVisibility();
  }


  // ─── Navigation Marker & Route Polyline Floor Visibility ───
  function updateNavigationVisibility() {
    if (!S.map || !S.isMapInitialized) return;

    try {
      // 1. Start Route Marker
      if (S.startRouteMarker) {
        const startRoom = Array.isArray(rooms) ? rooms.find((r) => r.node === S.navigationStartNode) : null;
        const startFloor = typeof S.startRouteMarker.floor === "number"
          ? S.startRouteMarker.floor
          : (startRoom ? (startRoom.floor || 1) : 1);

        if (S.currentFloor === startFloor) {
          if (!S.map.hasLayer(S.startRouteMarker)) S.startRouteMarker.addTo(S.map);
          S.startRouteMarker.setOpacity(1);
          if (S.startRouteMarker.getElement()) S.startRouteMarker.getElement().style.pointerEvents = "auto";
        } else {
          S.startRouteMarker.setOpacity(0);
          if (S.startRouteMarker.getElement()) S.startRouteMarker.getElement().style.pointerEvents = "none";
          if (S.map.hasLayer(S.startRouteMarker)) S.map.removeLayer(S.startRouteMarker);
        }
      }
    } catch (e) {}

    try {
      // 2. End Route Marker
      if (S.endRouteMarker) {
        const endRoom = Array.isArray(rooms) ? rooms.find((r) => r.node === S.navigationEndNode) : null;
        const endFloor = typeof S.endRouteMarker.floor === "number"
          ? S.endRouteMarker.floor
          : (endRoom ? (endRoom.floor || 1) : 1);

        if (S.currentFloor === endFloor) {
          if (!S.map.hasLayer(S.endRouteMarker)) S.endRouteMarker.addTo(S.map);
          S.endRouteMarker.setOpacity(1);
          if (S.endRouteMarker.getElement()) S.endRouteMarker.getElement().style.pointerEvents = "auto";
        } else {
          S.endRouteMarker.setOpacity(0);
          if (S.endRouteMarker.getElement()) S.endRouteMarker.getElement().style.pointerEvents = "none";
          if (S.map.hasLayer(S.endRouteMarker)) S.map.removeLayer(S.endRouteMarker);
        }
      }
    } catch (e) {}

    try {
      // 3. Stair Transition Markers
      if (Array.isArray(S.stairMarkers)) {
        S.stairMarkers.forEach((m) => {
          if (m && m.floor === S.currentFloor) {
            if (!S.map.hasLayer(m)) m.addTo(S.map);
          } else if (m) {
            if (S.map.hasLayer(m)) S.map.removeLayer(m);
          }
        });
      }
    } catch (e) {}

    try {
      // 4. Per-Floor Polyline Route Lines
      if (S.floorPolylines && Object.keys(S.floorPolylines).length > 0) {
        const hasValidEnd = Boolean(S.navigationEndNode);

        Object.keys(S.floorPolylines).forEach((fStr) => {
          const fNum = parseInt(fStr, 10);
          const fg = S.floorPolylines[fStr];
          if (!fg) return;

          if (hasValidEnd && fNum === S.currentFloor) {
            if (!S.map.hasLayer(fg)) S.map.addLayer(fg);
          } else {
            if (S.map.hasLayer(fg)) S.map.removeLayer(fg);
          }
        });
      } else if (S.polyline) {
        // Fallback for single polyline
        const hasValidEnd = Boolean(S.navigationEndNode);
        if (!hasValidEnd) {
          if (S.map.hasLayer(S.polyline)) S.map.removeLayer(S.polyline);
          S.polyline = null;
        } else {
          const startRoom = Array.isArray(rooms) ? rooms.find((r) => r.node === S.navigationStartNode) : null;
          const endRoom = Array.isArray(rooms) ? rooms.find((r) => r.node === S.navigationEndNode) : null;
          const startFloor = startRoom ? (startRoom.floor || 1) : 1;
          const endFloor = endRoom ? (endRoom.floor || 1) : 1;

          const isRouteVisibleOnFloor = (S.currentFloor === startFloor || S.currentFloor === endFloor);
          if (isRouteVisibleOnFloor) {
            if (!S.map.hasLayer(S.polyline)) S.map.addLayer(S.polyline);
          } else {
            if (S.map.hasLayer(S.polyline)) S.map.removeLayer(S.polyline);
          }
        }
      }

    } catch (e) {}

    try {
      // 5. Default User Dot
      if (S.userMarker) {
        const userFloor = typeof S.userMarker.floor === "number"
          ? S.userMarker.floor
          : ((typeof NS.getNodeFloor === "function" && S.currentUserNode) ? NS.getNodeFloor(S.currentUserNode) : 1);
        const rpStartInput = document.getElementById("rpStartSelect");
        const rawVal = rpStartInput ? rpStartInput.value.trim() : "";
        const hasStartVal = Boolean(S.navigationStartNode) || Boolean(rawVal !== "");
        if (S.currentFloor === userFloor && hasStartVal && !S.startRouteMarker && !S.navigationEndNode) {
          if (!S.map.hasLayer(S.userMarker)) S.userMarker.addTo(S.map);
          S.userMarker.setOpacity(1);
        } else {
          S.userMarker.setOpacity(0);
        }
      }
    } catch (e) {}
  }


  // ─── Reset Quick Category Filter ───
  function resetQuickCategoryFilter() {
    S.activeQuickCategory = "all";
    const bar = document.getElementById("quickCategoryBar");
    if (bar) {
      bar.querySelectorAll(".quick-cat-chip").forEach((c) => c.classList.remove("active"));
    }
    updateRoomMarkerIcons();
  }

  // ─── Update Room Marker Icons (Selection & Category Focus) ───
  function updateRoomMarkerIcons() {
    rooms.forEach((r) => {
      const marker = S.markers[r.id];
      if (!marker) return;

      if (S.hiddenRoomMarkerIds.includes(r.id)) {
        marker.setOpacity(0);
        return;
      }
      const isSelected = (r.id === S.selectedId);

      const cat = NS.normalizeCategory(r);
      const rName = (r.name || "").toLowerCase();
      const isToiletMatch = (S.activeQuickCategory === "toilet") && (rName.includes("toilet") || rName.includes("wc") || cat === "toilet");
      const isCatMatch = (S.activeQuickCategory !== "all") && (cat === S.activeQuickCategory || isToiletMatch);

      const isFocused = isCatMatch;
      marker.setIcon(NS.createRoomIcon(r, isSelected));

      const el = marker.getElement();
      if (el) {
        if (isFocused && !isSelected) {
          el.classList.add("focused-cat-marker");
        } else {
          el.classList.remove("focused-cat-marker");
        }
      }
    });
    updateRoomMarkerVisibility();
    lastSelectedId = S.selectedId;
  }

  // ─── Auto Focus Map to Show All Category Icons ───
  function focusOnActiveCategory(cat) {
    if (!S.map || !S.isMapInitialized || typeof rooms === "undefined" || !rooms) return;

    if (cat === "all") {
      if (typeof NS.fitMapToBuilding === "function") {
        NS.fitMapToBuilding(true);
      } else {
        const defaultBounds = (S.currentFloor === 2) ? S.floor2FocusBounds : S.defaultFocusBounds;
        S.map.fitBounds(defaultBounds, { animate: true, duration: 0.6 });
      }
      return;
    }

    // Filter matching rooms
    const matchingRooms = rooms.filter((r) => {
      if (!r || !Array.isArray(r.coords) || r.coords.length < 2) return false;
      const rName = (r.name || "").toLowerCase();
      const normalizedCat = NS.normalizeCategory ? NS.normalizeCategory(r) : r.cat;
      const isToiletMatch = (cat === "toilet") && (rName.includes("toilet") || rName.includes("wc") || normalizedCat === "toilet");
      return (normalizedCat === cat || isToiletMatch);
    });

    if (matchingRooms.length === 0) return;

    // Filter matching rooms on the ACTIVE floor only (never auto-switch floor)
    const targetRooms = matchingRooms.filter(r => (r.floor || 1) === S.currentFloor);

    if (targetRooms.length === 0) {
      // Keep map view centered on active floor bounds when no matching category exists on this floor
      const defaultBounds = (S.currentFloor === 2) ? S.floor2FocusBounds : S.defaultFocusBounds;
      S.map.fitBounds(defaultBounds, { animate: true, duration: 0.6 });
      return;
    }

    const coordsList = targetRooms.map(r => r.coords);
    if (coordsList.length === 0) return;

    if (coordsList.length === 1) {
      const isMobile = window.innerWidth < 900;
      const targetZoom = isMobile ? -0.1 : 0.05;
      const cameraCoords = (NS && typeof NS.getVisualCenterCoords === "function")
        ? NS.getVisualCenterCoords(coordsList[0], targetZoom)
        : coordsList[0];
      S.map.setView(cameraCoords, targetZoom, { animate: true, duration: 0.4 });
    } else {
      const bounds = L.latLngBounds(coordsList);
      const isMobile = window.innerWidth < 900;
      const padTop = isMobile ? 180 : 120;
      const padBot = isMobile ? 200 : 130;
      const padSide = isMobile ? 85 : 110;

      S.map.fitBounds(bounds, {
        paddingTopLeft: [padSide, padTop],
        paddingBottomRight: [padSide, padBot],
        maxZoom: 0.35,
        animate: true,
        duration: 0.6
      });
    }
  }

  // ─── Register Functions on Namespace ───
  NS.updateUserMarker = updateUserMarker;
  NS.syncRoomMarkersWithData = syncRoomMarkersWithData;
  NS.updateRoomMarkerVisibility = updateRoomMarkerVisibility;
  NS.updateNavigationVisibility = updateNavigationVisibility;
  NS.resetQuickCategoryFilter = resetQuickCategoryFilter;
  NS.updateRoomMarkerIcons = updateRoomMarkerIcons;
  NS.focusOnActiveCategory = focusOnActiveCategory;

  // ─── Init: Create Room Markers & Bind Events ───
  NS.initMarkers = function () {
    if (S.isDev) return;
    if (!S.map || typeof rooms === "undefined" || !Array.isArray(rooms)) return;

    // Clear existing markers if re-initializing
    if (S.markers) {
      Object.keys(S.markers).forEach((id) => {
        try { S.map.removeLayer(S.markers[id]); } catch (e) {}
      });
    }
    S.markers = {};

    rooms.forEach((r) => {
      if (!r || !r.coords) return;
      const m = L.marker(r.coords, {
        alt: r.name,
        icon: NS.createRoomIcon(r, false)
      }).addTo(S.map);

      S.markers[r.id] = m;

      m.on("click", () => {
        if (typeof NS.selectRoom === "function") NS.selectRoom(r.id, true);
      });
    });
    updateRoomMarkerVisibility();
  };

})(window.NavRS);
