/* =============================================================
   NAV-RS — ROUTE PLANNER PANEL & AUTOCOMPLETE
   Panel perencanaan rute, autocomplete input lokasi,
   dan logika swap/close.
   ============================================================= */
(function (NS) {
  "use strict";
  var S = NS.state;

  // Module-level DOM references (initialized in init)
  var rpPanel, rpStartSelect, rpEndSelect, rpSwapBtn, rpCloseBtn, rpStartRow, rpEndRow, rpAcList;
  var activeField = null; // "start" or "destination"

  // ─── Initialize Route Planner Display (Clear Inputs) ───
  function initRoutePlannerDisplay() {
    const startEl = rpStartSelect || document.getElementById("rpStartSelect");
    const endEl = rpEndSelect || document.getElementById("rpEndSelect");
    if (!startEl || !endEl) return;

    S.navigationEndNode = null;
    endEl.value = "";
    endEl.classList.add("placeholder");

    if (S.navigationStartNode) {
      const startRoom = rooms.find(r => r.node === S.navigationStartNode);
      startEl.value = startRoom ? startRoom.name : "Posisi Anda";
      startEl.classList.remove("placeholder");
    } else {
      S.navigationStartNode = null;
      startEl.value = "";
      startEl.classList.add("placeholder");
    }

    document.getElementById("rpStartRow")?.classList.remove("active-selecting");
    document.getElementById("rpEndRow")?.classList.remove("active-selecting");
    document.getElementById("routePlannerPanel")?.classList.remove("route-active");
    document.body.classList.remove("rp-steps-open", "rp-ac-open", "route-active");
  }

  // ─── Open Route Planner with Start/End Nodes ───
  function openRoutePlanner(startNode, endNode) {
    if (!rpPanel || !rpStartSelect || !rpEndSelect) return;

    if (startNode && endNode && startNode === endNode) {
      endNode = null;
    }

    S.navigationStartNode = startNode || null;
    S.navigationEndNode = endNode || null;

    if (endNode) {
      NS.resetQuickCategoryFilter();
    }

    const startRoom = startNode ? rooms.find(r => r.node === startNode) : null;
    if (startRoom) {
      rpStartSelect.value = startRoom.name;
      rpStartSelect.classList.remove("placeholder");
    } else if (startNode && startNode === S.currentUserNode) {
      rpStartSelect.value = "Posisi Anda";
      rpStartSelect.classList.remove("placeholder");
    } else {
      rpStartSelect.value = "";
      rpStartSelect.classList.add("placeholder");
    }

    const endRoom = endNode ? rooms.find(r => r.node === endNode) : null;
    if (endRoom) {
      rpEndSelect.value = endRoom.name;
      rpEndSelect.classList.remove("placeholder");
    } else {
      rpEndSelect.value = "";
      rpEndSelect.classList.add("placeholder");
    }

    // Show panel
    rpPanel.style.display = "flex";
    rpPanel.classList.remove("collapsed");

    // Draw route if BOTH nodes are set
    if (startNode && endNode && startNode !== endNode) {
      NS.drawNavigationRoute(startNode, endNode);
    } else {
      NS.removeAllRoutePolylinesFromMap();
      NS.clearNavigationMarkers();
      document.getElementById("routePlannerPanel")?.classList.remove("route-active");

      if (!startNode && endNode) {
        if (rpStartRow) {
          rpStartRow.classList.add("active-selecting", "shake-prompt");
          setTimeout(() => rpStartRow.classList.remove("shake-prompt"), 600);
        }
        setTimeout(() => {
          if (rpStartSelect) {
            rpStartSelect.focus();
            showRpAutocomplete(rpStartSelect, "start");
          }
        }, 150);
        NS.showFloorToast('<i class="fa-solid fa-location-crosshairs" style="margin-right:5px;color:#dc2626;"></i>Isi posisi awal Anda');
      }
    }
  }

  // ─── Show Route Planner Autocomplete Dropdown ───
  function showRpAutocomplete(inputEl, field) {
    if (!rpAcList) return;
    activeField = field;
    S.activeRouteSelectionField = field;
    const q = inputEl.value.trim().toLowerCase();

    // Filter rooms (exclude the other selected point)
    const hits = rooms
      .filter((r) => {
        const startVal = rpStartSelect ? rpStartSelect.value.trim().toLowerCase() : "";
        const endVal = rpEndSelect ? rpEndSelect.value.trim().toLowerCase() : "";
        const rName = r.name ? r.name.toLowerCase() : "";

        if (field === "start") {
          if (S.navigationEndNode && r.node === S.navigationEndNode) return false;
          if (endVal && rName === endVal) return false;
        }
        if (field === "destination") {
          if (S.navigationStartNode && r.node === S.navigationStartNode) return false;
          if (startVal && rName === startVal) return false;
        }
        if (!q) return true;
        const nameMatch = r.name && r.name.toLowerCase().includes(q);
        const catMatch = r.catLabel && r.catLabel.toLowerCase().includes(q);
        const docMatch = r.doctor && r.doctor.toLowerCase().includes(q);
        const isPlaceholderDesc = r.desc && r.desc.toLowerCase().trim() === "deskripsi ruangan baru.";
        const descMatch = !isPlaceholderDesc && r.desc && r.desc.toLowerCase().includes(q);
        return nameMatch || catMatch || docMatch || descMatch;
      })
      .sort((a, b) => {
        if (!q) return 0;
        const aName = (a.name || "").toLowerCase();
        const bName = (b.name || "").toLowerCase();

        const aStartsWith = aName.startsWith(q);
        const bStartsWith = bName.startsWith(q);
        if (aStartsWith && !bStartsWith) return -1;
        if (!aStartsWith && bStartsWith) return 1;

        const aInName = aName.includes(q);
        const bInName = bName.includes(q);
        if (aInName && !bInName) return -1;
        if (!aInName && bInName) return 1;

        return aName.localeCompare(bName);
      });

    if (!hits.length) {
      rpAcList.innerHTML = '<li class="rp-ac-item rp-ac-empty"><span>Tidak ada ruangan ditemukan</span></li>';
    } else {
      rpAcList.innerHTML = hits
        .map(
          (r) => {
            const safeNode = NS.escapeHTML(r.node);
            const safeName = NS.escapeHTML(r.name);
            return '\
              <li class="rp-ac-item" data-node="' + safeNode + '" data-name="' + safeName + '">\
                <span class="rp-ac-icon">' + NS.getLucideIconSvg(NS.getRoomCategoryIcon(r), "#64748b", 16) + '</span>\
                <span class="rp-ac-text">' + safeName + ' <span class="floor-badge floor-' + (r.floor || 1) + '">Lt. ' + (r.floor || 1) + '</span></span>\
              </li>\
            ';
          }
        )
        .join("");
    }

    if (typeof NS.collapseFullStepList === "function") {
      NS.collapseFullStepList();
    }
    rpAcList.style.display = "block";
    document.body.classList.add("rp-ac-open");
    if (rpPanel) rpPanel.classList.add("ac-open");
  }

  function hideRpAutocomplete() {
    if (rpAcList) {
      rpAcList.style.display = "none";
      rpAcList.innerHTML = "";
    }
    if (rpPanel) rpPanel.classList.remove("ac-open");
    if (rpStartSelect) try { rpStartSelect.blur(); } catch (e) {}
    if (rpEndSelect) try { rpEndSelect.blur(); } catch (e) {}
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      try { document.activeElement.blur(); } catch (e) {}
    }
    // Delay removing rp-ac-open by 150ms to absorb any trailing click/touchend event from hitting category chips
    setTimeout(() => {
      document.body.classList.remove("rp-ac-open");
    }, 150);
  }

  // ─── Resolve Input Text to Node ID ───
  function resolveNodeFromInputText(text) {
    if (!text) return null;
    const cleaned = text.trim().toLowerCase();
    if (!cleaned) return null;

    if (cleaned.includes("posisi") || cleaned.includes("lokasi saya") || cleaned.includes("current location")) {
      return S.currentUserNode;
    }

    const roomByName = rooms.find(r => (r.name || "").toLowerCase() === cleaned);
    if (roomByName) return roomByName.node;

    const roomById = rooms.find(r => (r.id || "").toLowerCase() === cleaned);
    if (roomById) return roomById.node;

    const corrNode = corridorNodes.find(n => (n.id || "").toLowerCase() === cleaned);
    if (corrNode) return corrNode.id;

    return null;
  }

  function getFloorForNode(nodeId) {
    if (!nodeId) return 1;
    if (typeof NS.getNodeFloor === "function") return NS.getNodeFloor(nodeId);
    if (typeof window.getNodeFloor === "function") return window.getNodeFloor(nodeId);
    if (String(nodeId).includes("LT2") || String(nodeId).includes("lt2")) return 2;
    const r = Array.isArray(rooms) ? rooms.find(x => x.node === nodeId || x.id === nodeId) : null;
    if (r && typeof r.floor === "number") return r.floor;
    return 1;
  }

  // ─── Auto-Draw Route When Both Inputs Are Filled ───
  function checkAndAutoDrawRoute() {
    const startText = rpStartSelect ? rpStartSelect.value.trim() : "";
    const endText = rpEndSelect ? rpEndSelect.value.trim() : "";

    if (startText) {
      const resStart = resolveNodeFromInputText(startText);
      if (resStart) {
        S.navigationStartNode = resStart;
        const targetStartFloor = getFloorForNode(resStart);
        if (targetStartFloor !== S.currentFloor) {
          if (typeof NS.switchFloor === "function") {
            NS.switchFloor(targetStartFloor);
          }
        }
      }
    } else {
      S.navigationStartNode = null;
    }

    if (endText) {
      const resEnd = resolveNodeFromInputText(endText);
      if (resEnd) S.navigationEndNode = resEnd;
    } else {
      S.navigationEndNode = null;
    }

    if (!S.navigationStartNode || !startText) {
      if (S.startRouteMarker) {
        try { S.map.removeLayer(S.startRouteMarker); } catch (e) {}
        S.startRouteMarker = null;
      }
      if (S.userMarker) {
        S.userMarker.setOpacity(0);
      }
    }

    if (!S.navigationEndNode || !endText) {
      if (typeof NS.removeAllRoutePolylinesFromMap === "function") {
        NS.removeAllRoutePolylinesFromMap();
      }
      if (S.polyline) {
        try { S.map.removeLayer(S.polyline); } catch (e) {}
        S.polyline = null;
      }
      if (S.endRouteMarker) {
        try { S.map.removeLayer(S.endRouteMarker); } catch (e) {}
        S.endRouteMarker = null;
      }
      if (S.startRouteMarker) {
        try { S.map.removeLayer(S.startRouteMarker); } catch (e) {}
        S.startRouteMarker = null;
      }

      // Restore all previously hidden room markers (so start room marker & text become visible again!)
      if (Array.isArray(S.hiddenRoomMarkerIds) && S.hiddenRoomMarkerIds.length > 0) {
        S.hiddenRoomMarkerIds.forEach((id) => {
          if (S.markers[id]) {
            S.markers[id].setOpacity(1);
          }
        });
        S.hiddenRoomMarkerIds = [];
      }

      // If start position is still filled, update live blue dot marker at start position
      if (typeof NS.updateUserMarker === "function") {
        NS.updateUserMarker();
      }

      // Restore room icons to original category state
      if (typeof NS.updateRoomMarkerIcons === "function") {
        NS.updateRoomMarkerIcons(true);
      }
      if (typeof NS.updateRoomMarkerVisibility === "function") {
        NS.updateRoomMarkerVisibility();
      }

      document.getElementById("routePlannerPanel")?.classList.remove("route-active");
      const guidanceBox = document.getElementById("rpGuidanceContainer");
      if (guidanceBox) guidanceBox.style.display = "none";
      S.currentRouteSteps = [];
      S.activeRouteStepIndex = 0;
      NS.updateNavigationVisibility();
      return;
    }

    // Check if start and end are equal (by node or by text)
    const isSameText = startText && endText && (startText.toLowerCase() === endText.toLowerCase());
    const isSameNode = S.navigationStartNode && S.navigationEndNode && (S.navigationStartNode === S.navigationEndNode);

    if (isSameNode || isSameText) {
      NS.showFloorToast('<i class="fa-solid fa-triangle-exclamation" style="margin-right:6px;color:#f59e0b;"></i>Titik awal dan tujuan tidak boleh sama');
      S.navigationEndNode = null;
      if (rpEndSelect) {
        rpEndSelect.value = "";
        rpEndSelect.classList.add("placeholder");
      }
      if (S.polyline) {
        S.map.removeLayer(S.polyline);
        S.polyline = null;
      }
      if (S.endRouteMarker) {
        S.map.removeLayer(S.endRouteMarker);
        S.endRouteMarker = null;
      }
      NS.clearNavigationMarkers();
      return;
    }

    if (S.navigationStartNode && S.navigationEndNode) {
      NS.drawNavigationRoute(S.navigationStartNode, S.navigationEndNode);
    }
  }

  // ─── Register Functions on Namespace ───
  NS.resolveNodeFromInputText = resolveNodeFromInputText;
  NS.initRoutePlannerDisplay = initRoutePlannerDisplay;
  NS.openRoutePlanner = openRoutePlanner;
  NS.showRpAutocomplete = showRpAutocomplete;
  NS.hideRpAutocomplete = hideRpAutocomplete;
  NS.checkAndAutoDrawRoute = checkAndAutoDrawRoute;

  // ─── Init: Set Up Event Listeners ───
  NS.initRoutePlanner = function () {
    rpPanel = document.getElementById("routePlannerPanel");
    rpStartSelect = document.getElementById("rpStartSelect");
    rpEndSelect = document.getElementById("rpEndSelect");
    rpSwapBtn = document.getElementById("rpSwapBtn");
    rpCloseBtn = document.getElementById("rpCloseBtn");
    rpStartRow = document.getElementById("rpStartRow");
    rpEndRow = document.getElementById("rpEndRow");
    rpAcList = document.getElementById("rpAcList");

    // Start input events
    if (rpStartSelect) {
      rpStartSelect.addEventListener("focus", () => {
        showRpAutocomplete(rpStartSelect, "start");
        if (rpStartRow) rpStartRow.classList.add("active-selecting");
        if (rpEndRow) rpEndRow.classList.remove("active-selecting");
        setTimeout(() => { try { rpStartSelect.select(); } catch (e) {} }, 50);
      });
      rpStartSelect.addEventListener("click", () => {
        try { rpStartSelect.select(); } catch (e) {}
      });
      rpStartSelect.addEventListener("input", () => {
        const rawStart = rpStartSelect.value.trim();
        if (!rawStart) {
          S.navigationStartNode = null;
          if (S.startRouteMarker) {
            try { S.map.removeLayer(S.startRouteMarker); } catch (e) {}
            S.startRouteMarker = null;
          }
          if (S.userMarker) {
            S.userMarker.setOpacity(0);
          }
          if (typeof NS.removeAllRoutePolylinesFromMap === "function") {
            NS.removeAllRoutePolylinesFromMap();
          }
          if (typeof NS.updateRoomMarkerIcons === "function") {
            NS.updateRoomMarkerIcons();
          }
          if (typeof NS.updateUserMarker === "function") {
            NS.updateUserMarker();
          }
        }
        showRpAutocomplete(rpStartSelect, "start");
        const startText = rawStart.toLowerCase();
        const isExactMatch = rawStart && (rooms.some(r => (r.name || "").toLowerCase() === startText) || startText.includes("posisi"));
        if (isExactMatch) {
          checkAndAutoDrawRoute();
        } else if (S.polyline) {
          if (typeof NS.removeAllRoutePolylinesFromMap === "function") {
            NS.removeAllRoutePolylinesFromMap();
          }
        }
      });
      rpStartSelect.addEventListener("change", () => {
        checkAndAutoDrawRoute();
      });
    }

    // End input events
    if (rpEndSelect) {
      rpEndSelect.addEventListener("focus", () => {
        showRpAutocomplete(rpEndSelect, "destination");
        if (rpEndRow) rpEndRow.classList.add("active-selecting");
        if (rpStartRow) rpStartRow.classList.remove("active-selecting");
        setTimeout(() => { try { rpEndSelect.select(); } catch (e) {} }, 50);
      });
      rpEndSelect.addEventListener("click", () => {
        try { rpEndSelect.select(); } catch (e) {}
      });
      rpEndSelect.addEventListener("input", () => {
        showRpAutocomplete(rpEndSelect, "destination");
        const endText = rpEndSelect.value.trim().toLowerCase();
        const isExactMatch = rooms.some(r => (r.name || "").toLowerCase() === endText);
        if (isExactMatch) {
          checkAndAutoDrawRoute();
        } else if (S.polyline) {
          S.map.removeLayer(S.polyline);
          S.polyline = null;
        }
      });
      rpEndSelect.addEventListener("change", () => {
        checkAndAutoDrawRoute();
      });
    }

    // Autocomplete list selection handling
    function handleAcSelection(e) {
      const item = e.target.closest(".rp-ac-item");
      if (!item || !item.dataset.node) return;

      e.preventDefault();
      e.stopPropagation();

      const node = item.dataset.node;
      const name = item.dataset.name;

      let currentField = activeField || S.activeRouteSelectionField;
      if (!currentField) {
        if (rpEndRow && rpEndRow.classList.contains("active-selecting")) {
          currentField = "destination";
        } else if (rpStartRow && rpStartRow.classList.contains("active-selecting")) {
          currentField = "start";
        } else if (rpEndSelect && (document.activeElement === rpEndSelect || rpEndSelect.value === "" || rpEndSelect.value === "Pilih tujuan...")) {
          currentField = "destination";
        } else {
          currentField = "destination";
        }
      }

      if (currentField === "start") {
        if (S.navigationEndNode && node === S.navigationEndNode) {
          S.navigationEndNode = null;
          if (rpEndSelect) {
            rpEndSelect.value = "";
            rpEndSelect.classList.add("placeholder");
          }
        }
        S.navigationStartNode = node;

        // Auto-switch map floor if selected start room is on another floor (e.g. Floor 1 vs Floor 2)
        const selectedStartRoom = Array.isArray(rooms) ? rooms.find(r => r.node === node || r.id === node) : null;
        const targetStartFloor = getFloorForNode(node);
        if (targetStartFloor !== S.currentFloor) {
          if (typeof NS.switchFloor === "function") {
            NS.switchFloor(targetStartFloor);
          }
        }

        NS.updateUserMarker();
        if (rpStartSelect) {
          rpStartSelect.value = name;
          rpStartSelect.classList.remove("placeholder");
        }
        if (rpStartRow) rpStartRow.classList.remove("active-selecting");

        // Langsung arahkan kamera ke ruangan posisi awal
        let startPointCoords = selectedStartRoom ? selectedStartRoom.coords : null;
        if (!startPointCoords && typeof corridorNodes !== "undefined") {
          const cNode = corridorNodes.find(n => n.id === node);
          if (cNode) startPointCoords = cNode.coords;
        }
        if (startPointCoords && S.map) {
          const isMobile = window.innerWidth < 900;
          const targetZoom = isMobile ? 0.35 : 0.5;
          const cameraCoords = (typeof getVisualCenterCoords === "function")
            ? getVisualCenterCoords(startPointCoords, targetZoom)
            : startPointCoords;
          S.map.flyTo(cameraCoords, targetZoom, { animate: true, duration: 0.5 });
        }
      } else {
        if (S.navigationStartNode && node === S.navigationStartNode) {
          S.navigationStartNode = null;
          if (rpStartSelect) {
            rpStartSelect.value = "";
            rpStartSelect.classList.add("placeholder");
          }
        }
        S.navigationEndNode = node;

        // Auto-switch map floor if selected destination room is on another floor (and no start node set yet)
        const selectedEndRoom = Array.isArray(rooms) ? rooms.find(r => r.node === node || r.id === node) : null;
        if (!S.navigationStartNode) {
          const targetEndFloor = getFloorForNode(node);
          if (targetEndFloor !== S.currentFloor) {
            if (typeof NS.switchFloor === "function") {
              NS.switchFloor(targetEndFloor);
            }
          }
        }

        if (rpEndSelect) {
          rpEndSelect.value = name;
          rpEndSelect.classList.remove("placeholder");
        }
        if (rpEndRow) rpEndRow.classList.remove("active-selecting");

        // If start node is empty, prompt user to select start location
        if (!S.navigationStartNode) {
          if (rpStartRow) {
            rpStartRow.classList.add("active-selecting", "shake-prompt");
            setTimeout(() => rpStartRow.classList.remove("shake-prompt"), 600);
          }
          setTimeout(() => {
            if (rpStartSelect) {
              rpStartSelect.focus();
              showRpAutocomplete(rpStartSelect, "start");
            }
          }, 150);
          NS.showFloorToast('<i class="fa-solid fa-location-crosshairs" style="margin-right:5px;color:#dc2626;"></i>Isi posisi awal Anda');
        }
      }

      hideRpAutocomplete();
      activeField = null;
      S.activeRouteSelectionField = null;

      if (S.navigationStartNode && S.navigationEndNode && S.navigationStartNode !== S.navigationEndNode) {
        NS.drawNavigationRoute(S.navigationStartNode, S.navigationEndNode);
      } else {
        checkAndAutoDrawRoute();
      }
    }

    if (rpAcList) {
      rpAcList.addEventListener("pointerdown", handleAcSelection);
      rpAcList.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
    }

    // Click outside to hide autocomplete
    document.addEventListener("click", (e) => {
      if (
        rpStartSelect && !rpStartSelect.contains(e.target) &&
        rpEndSelect && !rpEndSelect.contains(e.target) &&
        rpAcList && !rpAcList.contains(e.target)
      ) {
        hideRpAutocomplete();
        if (rpStartRow) rpStartRow.classList.remove("active-selecting");
        if (rpEndRow) rpEndRow.classList.remove("active-selecting");
      }
    });

    // Swap button
    if (rpSwapBtn) {
      rpSwapBtn.addEventListener("click", () => {
        // Swap requires BOTH start and destination nodes to be set
        if (!S.navigationStartNode || !S.navigationEndNode) {
          rpSwapBtn.classList.add("shake-prompt");
          setTimeout(() => rpSwapBtn.classList.remove("shake-prompt"), 600);

          if (!S.navigationStartNode && !S.navigationEndNode) {
            NS.showFloorToast('<i class="fa-solid fa-location-crosshairs" style="margin-right:5px;color:#dc2626;"></i>Isi posisi awal & tujuan dulu');
          } else if (!S.navigationStartNode) {
            NS.showFloorToast('<i class="fa-solid fa-location-crosshairs" style="margin-right:5px;color:#dc2626;"></i>Isi posisi awal Anda');
          } else {
            NS.showFloorToast('<i class="fa-solid fa-location-dot" style="margin-right:5px;color:#dc2626;"></i>Isi posisi tujuan Anda');
          }
          return;
        }

        const tempNode = S.navigationStartNode;
        S.navigationStartNode = S.navigationEndNode;
        S.navigationEndNode = tempNode;

        NS.updateUserMarker();

        const startRoom = rooms.find(r => r.node === S.navigationStartNode);
        if (startRoom) {
          rpStartSelect.value = startRoom.name;
          rpStartSelect.classList.remove("placeholder");
        } else {
          rpStartSelect.value = "";
          rpStartSelect.classList.add("placeholder");
        }

        const endRoom = rooms.find(r => r.node === S.navigationEndNode);
        if (endRoom) {
          rpEndSelect.value = endRoom.name;
          rpEndSelect.classList.remove("placeholder");
        } else {
          rpEndSelect.value = "";
          rpEndSelect.classList.add("placeholder");
        }

        checkAndAutoDrawRoute();
      });
    }

    // Close / Reset button
    if (rpCloseBtn) {
      rpCloseBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (rpStartSelect) try { rpStartSelect.blur(); } catch (err) {}
        if (rpEndSelect) try { rpEndSelect.blur(); } catch (err) {}
        if (document.activeElement && typeof document.activeElement.blur === "function") {
          try { document.activeElement.blur(); } catch (err) {}
        }
        NS.resetApp();
      });
    }

    // Initialize display
    initRoutePlannerDisplay();

    // Route planner collapse/expand toggle
    const rpHeader = document.getElementById("rpHeader");
    const rpToggleBtn = document.getElementById("rpToggleBtn");
    const routePlannerPanel = document.getElementById("routePlannerPanel");

    if (rpHeader && routePlannerPanel && rpToggleBtn) {
      rpHeader.addEventListener("click", (e) => {
        if (e.target.closest("input") || e.target.closest("button:not(.rp-toggle-btn)")) {
          return;
        }
        routePlannerPanel.classList.toggle("collapsed");
        const icon = rpToggleBtn.querySelector("i");
        if (routePlannerPanel.classList.contains("collapsed")) {
          icon.className = "fa-solid fa-chevron-down";
        } else {
          icon.className = "fa-solid fa-chevron-up";
        }
      });
    }
  };

})(window.NavRS);
