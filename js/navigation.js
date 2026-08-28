/* =============================================================
   NAV-RS — ROUTING & NAVIGATION
   Logika pemilihan ruangan, pembuatan rute navigasi Dijkstra,
   dan manajemen marker navigasi (start/end).
   ============================================================= */
(function (NS) {
  "use strict";
  var S = NS.state;

  // ─── Remove All Route Polylines from Map ───
  function removeAllRoutePolylinesFromMap() {
    if (S.polyline) {
      try { S.map.removeLayer(S.polyline); } catch (e) {}
      S.polyline = null;
    }
    if (S.floorPolylines) {
      Object.keys(S.floorPolylines).forEach((f) => {
        if (S.floorPolylines[f]) {
          try { S.map.removeLayer(S.floorPolylines[f]); } catch (e) {}
        }
      });
      S.floorPolylines = {};
    }
    if (Array.isArray(S.stairMarkers)) {
      S.stairMarkers.forEach((m) => {
        try { S.map.removeLayer(m); } catch (e) {}
      });
      S.stairMarkers = [];
    }
    if (S.map) {
      S.map.eachLayer((layer) => {
        if (layer.options && (layer.options.className === "google-route-outline" || layer.options.className === "google-route-inner" || layer.options.className === "stair-transition-marker")) {
          try { S.map.removeLayer(layer); } catch (e) {}
        }
      });
    }
  }

  // ─── Clear Navigation Markers & Restore Room Markers ───
  function clearNavigationMarkers() {
    removeAllRoutePolylinesFromMap();
    if (S.startRouteMarker) {
      try { S.map.removeLayer(S.startRouteMarker); } catch (e) {}
      S.startRouteMarker = null;
    }
    if (S.endRouteMarker) {
      try { S.map.removeLayer(S.endRouteMarker); } catch (e) {}
      S.endRouteMarker = null;
    }
    S.hiddenRoomMarkerIds.forEach((id) => {
      if (S.markers[id]) {
        S.markers[id].setOpacity(1);
      }
    });
    S.hiddenRoomMarkerIds = [];
    if (S.userMarker) {
      const rpStartInput = document.getElementById("rpStartSelect");
      const hasStartVal = Boolean(S.navigationStartNode) || Boolean(rpStartInput && rpStartInput.value.trim() !== "");
      if (hasStartVal && !S.startRouteMarker && !S.navigationEndNode) {
        S.userMarker.setOpacity(1);
      } else {
        S.userMarker.setOpacity(0);
      }
    }
    NS.updateRoomMarkerIcons();
    document.getElementById("routePlannerPanel")?.classList.remove("route-active");
    
    // Hide Guidance Container & reset steps
    const guidanceBox = document.getElementById("rpGuidanceContainer");
    if (guidanceBox) guidanceBox.style.display = "none";
    S.currentRouteSteps = [];
    S.activeRouteStepIndex = 0;
  }

  // ─── Calculate Visual Center Coords (Centered between Category Card and Bottom Card) ───
  function getVisualCenterCoords(targetCoords, targetZoom) {
    if (!S.map || !targetCoords) return targetCoords;
    try {
      const isMobile = window.innerWidth < 900;
      const topPx = isMobile ? 142 : 120;
      const botPx = window.innerHeight - 70;

      // Compute vertical midpoint of the clear visible window
      const visualCenterY = (topPx + botPx) / 2;
      const screenCenterY = window.innerHeight / 2;

      // Calculate pixel shift needed to position room pin at visualCenterY
      const pixelShiftY = visualCenterY - screenCenterY;

      const zoom = (typeof targetZoom === "number") ? targetZoom : S.map.getZoom();
      const targetPx = S.map.project(targetCoords, zoom);

      // Shift camera center in pixel space so room pin lands dead center of the visible area
      const cameraCenterPx = L.point(targetPx.x, targetPx.y - pixelShiftY);
      return S.map.unproject(cameraCenterPx, zoom);
    } catch (e) {
      return targetCoords;
    }
  }

  // ─── Select Room (Fly to, Show Detail, Handle Route Selection) ───
  function selectRoom(id, fly) {
    if (fly === undefined) fly = true;
    const r = rooms.find((x) => x.id === id);
    if (!r) return;

    // Auto-switch floor if room is on another floor
    const rFloor = r.floor || 1;
    if (rFloor !== S.currentFloor) {
      NS.switchFloor(rFloor);
    }

    if (S.activeRouteSelectionField === "start") {
      if (S.navigationEndNode && r.node === S.navigationEndNode) {
        S.navigationEndNode = null;
        const rpEndSelect = document.getElementById("rpEndSelect");
        if (rpEndSelect) {
          rpEndSelect.value = "";
          rpEndSelect.classList.add("placeholder");
        }
      }
      S.navigationStartNode = r.node;
      NS.updateUserMarker();

      const rpStartSelect = document.getElementById("rpStartSelect");
      if (rpStartSelect) {
        rpStartSelect.value = r.name;
        rpStartSelect.classList.remove("placeholder");
      }
      document.getElementById("rpStartRow")?.classList.remove("active-selecting");

      if (S.navigationStartNode && S.navigationEndNode && S.navigationStartNode !== S.navigationEndNode) {
        drawNavigationRoute(S.navigationStartNode, S.navigationEndNode);
      } else if (r.coords && S.map) {
        const isMobile = window.innerWidth < 900;
        const targetZoom = isMobile ? 0.35 : 0.5;
        const cameraCoords = (typeof getVisualCenterCoords === "function")
          ? getVisualCenterCoords(r.coords, targetZoom)
          : r.coords;
        S.map.flyTo(cameraCoords, targetZoom, { animate: true, duration: 0.5 });
      }
      S.activeRouteSelectionField = null;

      NS.closeDrawer();
      const bnavMap = document.getElementById("bnav-map");
      const bnavDir = document.getElementById("bnav-dir");
      if (bnavMap) {
        bnavMap.classList.add("active");
        bnavDir.classList.remove("active");
      }
      return;
    } else if (S.activeRouteSelectionField === "destination") {
      if (S.navigationStartNode && r.node === S.navigationStartNode) {
        S.navigationStartNode = null;
        const rpStartSelect = document.getElementById("rpStartSelect");
        if (rpStartSelect) {
          rpStartSelect.value = "";
          rpStartSelect.classList.add("placeholder");
        }
      }
      S.navigationEndNode = r.node;

      const rpEndSelect = document.getElementById("rpEndSelect");
      if (rpEndSelect) {
        rpEndSelect.value = r.name;
        rpEndSelect.classList.remove("placeholder");
      }
      document.getElementById("rpEndRow")?.classList.remove("active-selecting");

      if (S.navigationStartNode && S.navigationEndNode && S.navigationStartNode !== S.navigationEndNode) {
        drawNavigationRoute(S.navigationStartNode, S.navigationEndNode);
      }
      S.activeRouteSelectionField = null;

      NS.closeDrawer();
      const bnavMap2 = document.getElementById("bnav-map");
      const bnavDir2 = document.getElementById("bnav-dir");
      if (bnavMap2) {
        bnavMap2.classList.add("active");
        bnavDir2.classList.remove("active");
      }
      return;
    }

    S.selectedId = id;
    NS.updateRoomMarkerIcons();

    document.querySelectorAll(".d-room").forEach((el) => {
      el.classList.toggle("active", el.dataset.id === id);
    });

    const isMobile = window.innerWidth < 900;
    const targetCoords = r.coords;
    const targetZoom = isMobile ? -0.1 : 0.05;

    // Always trigger Floating Capsule Bar for ALL screen sizes and devices
    if (typeof NS.updateMobileDetail === "function") {
      NS.updateMobileDetail(r);
    }
    if (typeof NS.updateDesktopDetail === "function") {
      NS.updateDesktopDetail(r);
    }

    if (fly) {
      const cameraCoords = getVisualCenterCoords(r.coords, targetZoom);
      S.map.setView(cameraCoords, targetZoom, { animate: true, duration: 0.4 });
    }
  }

  // ─── Draw Navigation Route (Dijkstra + Markers) ───
  function drawNavigationRoute(startNode, endNode) {
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      try { document.activeElement.blur(); } catch (e) {}
    }
    NS.resetQuickCategoryFilter();
    removeAllRoutePolylinesFromMap();
    clearNavigationMarkers();

    if (!startNode || !endNode || startNode === endNode) {
      return;
    }

    const getDetailed = (NS && typeof NS.findShortestRouteDetailed === "function")
      ? NS.findShortestRouteDetailed
      : (typeof findShortestRouteDetailed === "function" ? findShortestRouteDetailed : null);

    const detailedRoute = getDetailed
      ? getDetailed(startNode, endNode)
      : { pathNodes: [], routeCoords: [], floorSegments: {}, transitions: [] };

    const routeCoords = detailedRoute.routeCoords;
    if (!routeCoords || routeCoords.length === 0) {
      console.warn("Rute tidak ditemukan dari", startNode, "ke", endNode);
      return;
    }


    console.log("Rute Dijkstra Detail [" + startNode + " → " + endNode + "]:", detailedRoute);

    const weights = NS.getRoutePolylineWeights();
    S.floorPolylines = {};

    // Create polyline layers grouped per floor
    const floorSegs = detailedRoute.floorSegments || {};
    const hasPerFloorSegs = Object.keys(floorSegs).length > 0;

    if (hasPerFloorSegs) {
      Object.keys(floorSegs).forEach((fStr) => {
        const floorNum = parseInt(fStr, 10);
        const segs = floorSegs[fStr];
        const group = L.featureGroup();

        segs.forEach((segCoords) => {
          if (!Array.isArray(segCoords) || segCoords.length < 2) return;
          const outline = L.polyline(segCoords, {
            color: "#ffffff",
            weight: weights.outline,
            opacity: 0.75,
            lineJoin: "round",
            lineCap: "round",
            className: "google-route-outline"
          });

          const inner = L.polyline(segCoords, {
            color: "#1a73e8",
            weight: weights.inner,
            opacity: 0.85,
            lineJoin: "round",
            lineCap: "round",
            className: "google-route-inner"
          });
          group.addLayer(outline);
          group.addLayer(inner);
        });

        S.floorPolylines[floorNum] = group;
      });
    } else {
      const outline = L.polyline(routeCoords, {
        color: "#ffffff",
        weight: weights.outline,
        opacity: 0.75,
        lineJoin: "round",
        lineCap: "round",
        className: "google-route-outline"
      });

      const inner = L.polyline(routeCoords, {
        color: "#1a73e8",
        weight: weights.inner,
        opacity: 0.85,
        lineJoin: "round",
        lineCap: "round",
        className: "google-route-inner"
      });
      const startFloor = (window.NavRS && window.NavRS.getNodeFloor) ? window.NavRS.getNodeFloor(startNode) : 1;
      S.floorPolylines[startFloor] = L.featureGroup([outline, inner]);
    }

    // Combined featureGroup for compatibility with isRouteActive checks
    S.polyline = L.featureGroup();
    Object.values(S.floorPolylines).forEach(fg => {
      if (fg && typeof fg.eachLayer === "function") {
        fg.eachLayer(l => S.polyline.addLayer(l));
      }
    });

    // Handle Stair Transition Markers on Map
    S.stairMarkers = [];
    if (Array.isArray(detailedRoute.transitions)) {
      detailedRoute.transitions.forEach((trans) => {
        const isAscending = trans.fromFloor < trans.toFloor;
        const fromText = isAscending ? ('Naik Lt. ' + trans.toFloor) : ('Turun Lt. ' + trans.toFloor);
        const fromHtml = `
          <div class="stair-transition-pin floor-${trans.fromFloor}">
            <div class="stair-pin-pulse"></div>
            <div class="stair-pin-badge">
              <span>${fromText}</span>
              <i class="fa-solid fa-chevron-right"></i>
            </div>
          </div>
        `;
        const fromIcon = L.divIcon({
          className: 'stair-transition-marker',
          html: fromHtml,
          iconSize: [96, 28],
          iconAnchor: [48, 28]
        });
        const mFrom = L.marker(trans.coords, { icon: fromIcon, zIndexOffset: 2500 });
        mFrom.floor = trans.fromFloor;
        mFrom.on('click', () => {
          NS.switchFloor(trans.toFloor, trans.targetCoords);
        });
        S.stairMarkers.push(mFrom);

        const toText = 'Ke Lt. ' + trans.fromFloor;
        const toHtml = `
          <div class="stair-transition-pin floor-${trans.toFloor}">
            <div class="stair-pin-badge arrived" title="Kembali ke Lt. ${trans.fromFloor}">
              <i class="fa-solid fa-chevron-left"></i>
              <span>${toText}</span>
            </div>
          </div>
        `;
        const toIcon = L.divIcon({
          className: 'stair-transition-marker',
          html: toHtml,
          iconSize: [96, 28],
          iconAnchor: [48, 28]
        });
        const mTo = L.marker(trans.targetCoords, { icon: toIcon, zIndexOffset: 2500 });
        mTo.floor = trans.toFloor;
        mTo.on('click', () => {
          NS.switchFloor(trans.fromFloor, trans.coords);
        });
        S.stairMarkers.push(mTo);
      });
    }

    // Place custom start and end markers
    const startRoom = rooms.find(r => r.node === startNode);
    const endRoom = rooms.find(r => r.node === endNode);

    let startCoords = null;
    let endCoords = null;

    if (startRoom) {
      startCoords = startRoom.coords;
    } else {
      const found = corridorNodes.find(n => n.id === startNode);
      if (found) startCoords = found.coords;
    }

    if (endRoom) {
      endCoords = endRoom.coords;
    } else {
      const found = corridorNodes.find(n => n.id === endNode);
      if (found) endCoords = found.coords;
    }

    const startFloor = startRoom ? (startRoom.floor || 1) : ((window.NavRS && window.NavRS.getNodeFloor) ? window.NavRS.getNodeFloor(startNode) : 1);
    const endFloor = endRoom ? (endRoom.floor || 1) : ((window.NavRS && window.NavRS.getNodeFloor) ? window.NavRS.getNodeFloor(endNode) : 1);

    if (startCoords) {
      const startLabel = NS.escapeHTML(startRoom ? startRoom.name : 'Posisi Anda');
      const startIcon = L.divIcon({
        className: 'google-my-location-marker',
        html: '\
          <div class="google-my-location">\
            <div class="g-dot-core"></div>\
            <div class="g-dot-pulse"></div>\
            <span class="g-user-dot-label">' + startLabel + '</span>\
          </div>\
        ',
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });
      S.startRouteMarker = L.marker(startCoords, { icon: startIcon, zIndexOffset: 2000 });
      S.startRouteMarker.floor = startFloor;

      if (startRoom && S.markers[startRoom.id]) {
        S.markers[startRoom.id].setOpacity(0);
        if (!S.hiddenRoomMarkerIds.includes(startRoom.id)) {
          S.hiddenRoomMarkerIds.push(startRoom.id);
        }
      }
    }

    if (endCoords) {
      if (endRoom && S.markers[endRoom.id]) {
        // Highlight destination room marker with its original crisp category pin & label
        S.selectedId = endRoom.id;
        NS.updateRoomMarkerIcons();
      }
    }

    // Auto switch floor to startFloor
    if (S.currentFloor !== startFloor) {
      NS.switchFloor(startFloor);
    } else {
      NS.updateNavigationVisibility();
    }

    // Hide default userMarker to avoid overlap
    if (S.userMarker) {
      S.userMarker.setOpacity(0);
    }

    S.map.closePopup();

    const rpP = document.getElementById("routePlannerPanel");
    if (rpP) {
      rpP.classList.add("route-active");
      rpP.classList.remove("collapsed");
    }

    // Generate & Display Turn-by-Turn Step Guidance
    const guidanceData = generateTurnByTurnSteps(startNode, endNode, routeCoords, detailedRoute.transitions, detailedRoute.floorSegments);

    displayTurnByTurnGuidance(guidanceData);

    if (endRoom) {
      S.selectedId = endRoom.id;
      NS.updateRoomMarkerIcons();
      const isMobile = window.innerWidth < 900;
      if (isMobile) {
        NS.updateMobileDetail(endRoom);
      } else {
        NS.updateDesktopDetail(endRoom);
      }
    } else {
      S.selectedId = null;
      NS.updateRoomMarkerIcons();
    }

    setTimeout(() => {
      const activeGroup = S.floorPolylines[S.currentFloor];
      if (!activeGroup) return;
      try {
        const bounds = activeGroup.getBounds();
        if (!bounds || !bounds.isValid()) return;
        const sw = bounds.getSouthWest();
        const ne = bounds.getNorthEast();
        if (!sw || !ne || isNaN(sw.lat) || isNaN(sw.lng) || isNaN(ne.lat) || isNaN(ne.lng)) return;

        const isMobile = window.innerWidth < 900;
        const topPad = isMobile ? 250 : 180;
        const botPad = isMobile ? 120 : 100;
        const sidePad = isMobile ? 35 : 55;

        S.map.fitBounds(bounds, {
          paddingTopLeft: [sidePad, topPad],
          paddingBottomRight: [sidePad, botPad],
          maxZoom: isMobile ? 0.6 : 0.8,
          animate: true,
          duration: 0.4,
          easeLinearity: 0.25,
        });
      } catch (e) {
        console.warn("FitBounds error in drawNavigationRoute:", e);
      }
    }, 60);
  }

  // ─── Turn-by-Turn Guidance Instruction Generator (Key-Point Simplification) ───
  function generateTurnByTurnSteps(startNode, endNode, routeCoords, transitions, floorSegments) {
    if (!Array.isArray(routeCoords) || routeCoords.length < 2) return { steps: [], meters: 0, minutes: 0 };

    const startRoom = rooms.find(r => r.node === startNode);
    const endRoom = rooms.find(r => r.node === endNode);
    const startName = startRoom ? startRoom.name : 'Titik Awal';
    const endName = endRoom ? endRoom.name : 'Ruang Tujuan';

    let totalDistPx = 0;
    for (let i = 0; i < routeCoords.length - 1; i++) {
      totalDistPx += euclidean(routeCoords[i], routeCoords[i + 1]);
    }

    // Calibrated distance scale (1 px ~ 0.14 meters on hospital floorplan)
    const meters = Math.max(3, Math.round(totalDistPx * 0.14));

    // Real-world indoor walking speed standard: ~75 meters / minute (~1.25 m/s)
    let timeText = '';
    if (meters < 40) {
      timeText = '< 1 mnt';
    } else {
      const mins = Math.max(1, Math.round(meters / 75));
      timeText = mins + ' mnt';
    }

    function generateSingleFloorTurns(coords) {
      if (!Array.isArray(coords) || coords.length < 2) return [];

      const keyPoints = [coords[0]];
      for (let i = 1; i < coords.length - 1; i++) {
        const pPrev = keyPoints[keyPoints.length - 1];
        const pCurr = coords[i];
        const pNext = coords[i + 1];

        const dx1 = pCurr[1] - pPrev[1];
        const dy1 = -(pCurr[0] - pPrev[0]);
        const dx2 = pNext[1] - pCurr[1];
        const dy2 = -(pNext[0] - pCurr[0]);

        const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
        if (len1 < 15) continue;

        const cross = dx1 * dy2 - dy1 * dx2;
        const dot = dx1 * dx2 + dy1 * dy2;
        const angle = Math.abs(Math.atan2(cross, dot) * (180 / Math.PI));

        if (angle >= 40) keyPoints.push(pCurr);
      }
      keyPoints.push(coords[coords.length - 1]);

      const flSteps = [];
      for (let i = 1; i < keyPoints.length - 1; i++) {
        const pPrev = keyPoints[i - 1];
        const pCurr = keyPoints[i];
        const pNext = keyPoints[i + 1];

        const dx1 = pCurr[1] - pPrev[1];
        const dy1 = -(pCurr[0] - pPrev[0]);
        const dx2 = pNext[1] - pCurr[1];
        const dy2 = -(pNext[0] - pCurr[0]);

        const cross = dx1 * dy2 - dy1 * dx2;
        const dot = dx1 * dx2 + dy1 * dy2;
        const turnAngle = Math.atan2(cross, dot) * (180 / Math.PI);

        const segDistPx = euclidean(pPrev, pCurr);
        const segMeters = Math.max(3, Math.round(segDistPx * 0.14));

        let landmarkName = '';
        if (typeof rooms !== "undefined" && Array.isArray(rooms)) {
          let minD = Infinity;
          rooms.forEach(r => {
            if (r.coords) {
              const d = euclidean(pCurr, r.coords);
              if (d < minD && d < 65) {
                minD = d;
                landmarkName = r.name;
              }
            }
          });
        }

        const landmarkText = landmarkName ? ' di dekat ' + landmarkName : '';
        const subTextMsg = 'Jalan ' + segMeters + ' m, lalu belok';

        if (turnAngle >= 40 && turnAngle <= 135) {
          flSteps.push({ icon: 'fa-solid fa-share', iconClass: 'step-icon-right', text: 'Belok kanan' + landmarkText, subtext: subTextMsg + ' kanan', coords: pCurr });
        } else if (turnAngle > 135) {
          flSteps.push({ icon: 'fa-solid fa-arrow-rotate-right', iconClass: 'step-icon-sharp-right', text: 'Putar balik' + landmarkText, subtext: 'Putar balik menyusuri lorong', coords: pCurr });
        } else if (turnAngle <= -40 && turnAngle >= -135) {
          flSteps.push({ icon: 'fa-solid fa-reply', iconClass: 'step-icon-left', text: 'Belok kiri' + landmarkText, subtext: subTextMsg + ' kiri', coords: pCurr });
        } else if (turnAngle < -135) {
          flSteps.push({ icon: 'fa-solid fa-arrow-rotate-left', iconClass: 'step-icon-sharp-left', text: 'Putar balik' + landmarkText, subtext: 'Putar balik menyusuri lorong', coords: pCurr });
        }
      }
      return flSteps;
    }

    const steps = [];

    // Step 0: Mulai
    steps.push({
      icon: 'fa-solid fa-location-dot',
      iconClass: 'step-icon-start',
      text: 'Mulai dari ' + startName,
      subtext: 'Berjalan menyusuri koridor utama',
      coords: routeCoords[0]
    });

    const getFl = (window.NavRS && window.NavRS.getNodeFloor) ? window.NavRS.getNodeFloor : (function(n) { return (n && n.includes("LT2")) ? 2 : 1; });
    const sFloor = getFl(startNode);
    const eFloor = getFl(endNode);

    if (floorSegments && Object.keys(floorSegments).length > 1 && sFloor !== eFloor) {
      const seg1 = (floorSegments[sFloor] && floorSegments[sFloor][0]) ? floorSegments[sFloor][0] : [];
      const seg2 = (floorSegments[eFloor] && floorSegments[eFloor][0]) ? floorSegments[eFloor][0] : [];

      // Add Floor 1 turns
      const turns1 = generateSingleFloorTurns(seg1);
      turns1.forEach(st => steps.push(st));

      // Add Stair Step at exact transition point
      const isAscending = sFloor < eFloor;
      const verb = isAscending ? 'Naik' : 'Turun';
      const transObj = (Array.isArray(transitions) && transitions.length > 0) ? transitions[0] : null;
      const stairCoords = transObj ? transObj.coords : (seg1[seg1.length - 1] || routeCoords[0]);

      steps.push({
        icon: 'fa-solid fa-stairs',
        iconClass: 'step-icon-stairs',
        text: verb + ' Tangga / Lift ke Lt. ' + eFloor,
        subtext: 'Klik untuk berpindah ke peta Lt. ' + eFloor,
        coords: stairCoords,
        targetCoords: transObj ? transObj.targetCoords : null,
        targetFloor: eFloor
      });

      // Add Floor 2 turns
      const turns2 = generateSingleFloorTurns(seg2);
      turns2.forEach(st => steps.push(st));
    } else {
      const singleTurns = generateSingleFloorTurns(routeCoords);
      singleTurns.forEach(st => steps.push(st));
    }

    // Final Step: Tiba di Tujuan
    steps.push({
      icon: 'fa-solid fa-flag-checkered',
      iconClass: 'step-icon-end',
      text: 'Tiba di ' + endName,
      subtext: 'Tujuan berada tepat di lokasi Anda',
      coords: routeCoords[routeCoords.length - 1]
    });

    return { steps, meters, timeText };
  }


  function displayTurnByTurnGuidance(guidanceData) {
    const { steps, meters, timeText } = guidanceData;
    S.currentRouteSteps = steps;
    S.activeRouteStepIndex = 0;

    const guidanceBox = document.getElementById("rpGuidanceContainer");
    if (!guidanceBox) return;

    if (!steps || steps.length === 0) {
      guidanceBox.style.display = "none";
      return;
    }

    // Update Embedded Estimation Badge
    const timeEl = document.getElementById("rpTravelTime");
    const distEl = document.getElementById("rpTravelDistance");

    if (timeEl) timeEl.textContent = timeText;
    if (distEl) distEl.textContent = meters + "m";

    // Build Full Step List HTML
    const fullListEl = document.getElementById("rpFullStepList");
    if (fullListEl) {
      let listHtml = '';
      steps.forEach((st, idx) => {
        listHtml += `
          <div class="rp-full-step-item ${idx === 0 ? 'active' : ''}" data-step-idx="${idx}">
            <div class="rp-step-item-icon ${st.iconClass || ''}">
              <i class="${st.icon}"></i>
            </div>
            <div class="rp-step-item-body">
              <div class="rp-step-item-title">${NS.escapeHTML(st.text)}</div>
              <div class="rp-step-item-sub">${NS.escapeHTML(st.subtext)}</div>
            </div>
          </div>
        `;
      });
      fullListEl.innerHTML = listHtml;

      // Attach click events to items
      fullListEl.querySelectorAll(".rp-full-step-item").forEach(item => {
        item.addEventListener("click", () => {
          const idx = parseInt(item.getAttribute("data-step-idx"), 10);
          if (!isNaN(idx)) goToGuidanceStep(idx);
        });
      });
    }

    guidanceBox.style.display = "block";
    updateGuidanceCardDisplay();
  }

  function goToGuidanceStep(index) {
    if (!S.currentRouteSteps || S.currentRouteSteps.length === 0) return;
    if (index < 0) index = 0;
    if (index >= S.currentRouteSteps.length) index = S.currentRouteSteps.length - 1;

    S.activeRouteStepIndex = index;
    updateGuidanceCardDisplay();

    const step = S.currentRouteSteps[index];
    if (step) {
      if (step.targetFloor && step.targetFloor !== S.currentFloor) {
        NS.switchFloor(step.targetFloor, step.targetCoords || step.coords);
      } else if (step.coords && S.map) {
        S.map.flyTo(step.coords, 0.45, { animate: true, duration: 0.5 });
      }
    }
  }


  function updateGuidanceCardDisplay() {
    const steps = S.currentRouteSteps;
    const idx = S.activeRouteStepIndex || 0;
    if (!steps || !steps[idx]) return;

    const step = steps[idx];

    const iconEl = document.getElementById("rpStepIcon");
    const textEl = document.getElementById("rpStepText");
    const subtextEl = document.getElementById("rpStepSubtext");
    const prevBtn = document.getElementById("btnPrevStep");
    const nextBtn = document.getElementById("btnNextStep");
    const iconWrap = document.getElementById("rpStepIconWrap");
    const numEl = document.getElementById("rpStepCounterNum");

    if (iconEl) iconEl.className = step.icon;
    if (textEl) textEl.textContent = step.text;
    if (subtextEl) subtextEl.textContent = step.subtext;

    if (numEl) numEl.textContent = (idx + 1) + '/' + steps.length;

    if (iconWrap) {
      iconWrap.className = 'rp-step-icon-wrap ' + (step.iconClass || '');
    }

    if (prevBtn) prevBtn.disabled = (idx === 0);
    if (nextBtn) nextBtn.disabled = (idx === steps.length - 1);

    // Highlight in full step list
    const fullListEl = document.getElementById("rpFullStepList");
    if (fullListEl) {
      fullListEl.querySelectorAll(".rp-full-step-item").forEach((el, i) => {
        if (i === idx) {
          el.classList.add("active");
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
          el.classList.remove("active");
        }
      });
    }
  }

  // Bind guidance carousel event listeners
  function collapseFullStepList() {
    const fullListEl = document.getElementById("rpFullStepList");
    const toggleListBtn = document.getElementById("btnToggleFullSteps");
    if (fullListEl) {
      fullListEl.style.display = "none";
    }
    if (toggleListBtn) {
      toggleListBtn.classList.remove("is-expanded");
      toggleListBtn.title = "Lihat Detail Rute";
      const iconEl = document.getElementById("rpDetailToggleIcon");
      if (iconEl) {
        iconEl.className = "fa-solid fa-list-ul";
      }
    }
    document.body.classList.remove("rp-steps-open");
  }

  document.addEventListener("DOMContentLoaded", () => {
    const prevBtn = document.getElementById("btnPrevStep");
    const nextBtn = document.getElementById("btnNextStep");
    const toggleListBtn = document.getElementById("btnToggleFullSteps");
    const fullListEl = document.getElementById("rpFullStepList");

    if (prevBtn) {
      prevBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        goToGuidanceStep((S.activeRouteStepIndex || 0) - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        goToGuidanceStep((S.activeRouteStepIndex || 0) + 1);
      });
    }
    if (toggleListBtn && fullListEl) {
      toggleListBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isHidden = fullListEl.style.display === "none" || !fullListEl.style.display;
        fullListEl.style.display = isHidden ? "flex" : "none";
        toggleListBtn.classList.toggle("is-expanded", isHidden);
        document.body.classList.toggle("rp-steps-open", isHidden);
        toggleListBtn.title = isHidden ? "Tutup Detail Rute" : "Lihat Detail Rute";
        const iconEl = document.getElementById("rpDetailToggleIcon");
        if (iconEl) {
          iconEl.className = isHidden ? "fa-solid fa-xmark" : "fa-solid fa-list-ul";
        }
      });
    }
  });


  // ─── Draw Route (Entry Point from "Tunjukkan Rute" Button) ───
  function drawRoute(id) {
    const r = rooms.find((x) => x.id === id);
    if (!r) return;
    const endNode = r.node;
    let startNode = S.navigationStartNode;

    S.activeRouteSelectionField = null;

    if (startNode && startNode === endNode) {
      S.navigationStartNode = null;
      startNode = null;
      const rpStartSelect = document.getElementById("rpStartSelect");
      if (rpStartSelect) {
        rpStartSelect.value = "";
        rpStartSelect.classList.add("placeholder");
      }
    }

    if (!startNode) {
      S.navigationEndNode = endNode;
      const rpEndSelect = document.getElementById("rpEndSelect");
      if (rpEndSelect) {
        rpEndSelect.value = r.name;
        rpEndSelect.classList.remove("placeholder");
      }
      const rpP = document.getElementById("routePlannerPanel");
      if (rpP) {
        rpP.classList.add("route-active");
        rpP.classList.remove("collapsed");
      }
      if (r.coords && S.map) {
        const isMobile = window.innerWidth < 900;
        const targetZoom = isMobile ? 0.35 : 0.5;
        const cameraCoords = getVisualCenterCoords(r.coords, targetZoom);
        S.map.setView(cameraCoords, targetZoom, { animate: true, duration: 0.4 });
      }
      const rpStartRow = document.getElementById("rpStartRow");
      if (rpStartRow) {
        rpStartRow.classList.add("shake-prompt");
        setTimeout(() => rpStartRow.classList.remove("shake-prompt"), 600);
      }
      NS.showFloorToast('<i class="fa-solid fa-location-crosshairs" style="margin-right:5px;color:#dc2626;"></i>Isi posisi awal Anda');
      return;
    }

    NS.openRoutePlanner(startNode, endNode);
  }

  // ─── Reset Entire App State ───
  function resetApp() {
    S.navigationStartNode = null;
    S.navigationEndNode = null;
    S.selectedId = null;

    // 1. Blur inputs & close dropdowns
    const startEl = document.getElementById("rpStartSelect");
    const endEl = document.getElementById("rpEndSelect");
    if (startEl) {
      startEl.value = "";
      startEl.classList.add("placeholder");
      try { startEl.blur(); } catch (e) {}
    }
    if (endEl) {
      endEl.value = "";
      endEl.classList.add("placeholder");
      try { endEl.blur(); } catch (e) {}
    }
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      try { document.activeElement.blur(); } catch (e) {}
    }

    if (typeof NS.collapseFullStepList === "function") {
      NS.collapseFullStepList();
    }
    if (typeof NS.hideRpAutocomplete === "function") {
      NS.hideRpAutocomplete();
    }

    // 2. Clear all navigation routes, custom markers & polylines
    clearNavigationMarkers();
    if (typeof removeAllRoutePolylinesFromMap === "function") {
      removeAllRoutePolylinesFromMap();
    }
    if (S.map) {
      S.map.closePopup();
    }

    // 3. Reset User live marker (hide when start input is empty)
    if (S.userMarker) {
      S.userMarker.setOpacity(0);
    }
    if (typeof NS.updateUserMarker === "function") {
      NS.updateUserMarker();
    }

    // 4. Reset guidance container & active step state
    const guidanceBox = document.getElementById("rpGuidanceContainer");
    if (guidanceBox) guidanceBox.style.display = "none";
    S.currentRouteSteps = [];
    S.activeRouteStepIndex = 0;

    // 5. Reset category filter & room marker icons to original state
    if (typeof NS.resetQuickCategoryFilter === "function") {
      NS.resetQuickCategoryFilter();
    } else {
      S.activeQuickCategory = "all";
    }
    if (typeof NS.updateRoomMarkerIcons === "function") {
      NS.updateRoomMarkerIcons(true);
    }
    if (typeof NS.updateRoomMarkerVisibility === "function") {
      NS.updateRoomMarkerVisibility();
    }

    // 6. Reset UI active classes & drawers
    document.querySelectorAll(".d-room").forEach((el) => el.classList.remove("active"));
    const d = document.getElementById("sbDetail");
    if (d) d.style.display = "none";
    const mobCard = document.getElementById("mobileDetailCard");
    if (mobCard) mobCard.style.display = "none";
    document.getElementById("routePlannerPanel")?.classList.remove("route-active");
    document.getElementById("rpStartRow")?.classList.remove("active-selecting");
    document.getElementById("rpEndRow")?.classList.remove("active-selecting");
    document.body.classList.remove("detail-capsule-open", "rp-steps-open", "rp-ac-open", "route-active");

    if (typeof NS.initRoutePlannerDisplay === "function") {
      NS.initRoutePlannerDisplay();
    }

    // 7. Smoothly re-center camera to default hospital bounds
    if (S.map && S.isMapInitialized) {
      const targetBounds = (S.currentFloor === 2) ? S.floor2FocusBounds : S.defaultFocusBounds;
      S.map.fitBounds(targetBounds, { animate: true, duration: 0.6 });
    }
  }

  // ─── Register Functions on Namespace ───
  NS.getVisualCenterCoords = getVisualCenterCoords;
  NS.removeAllRoutePolylinesFromMap = removeAllRoutePolylinesFromMap;
  NS.clearNavigationMarkers = clearNavigationMarkers;
  NS.selectRoom = selectRoom;
  NS.drawNavigationRoute = drawNavigationRoute;
  NS.drawRoute = drawRoute;
  NS.collapseFullStepList = collapseFullStepList;
  NS.resetApp = resetApp;

})(window.NavRS);
