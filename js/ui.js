/* =============================================================
   NAV-RS — UI COMPONENTS
   Search bar, drawer, bottom nav, tabs, room list rendering,
   detail views, quick category bar, dan kontrol UI lainnya.
   ============================================================= */
(function (NS) {
  "use strict";
  var S = NS.state;

  // Module-level variables
  var drawerCat = "all";
  var sbCat = "all";

  // ─── Dynamic Action Cluster Positioning ───
  // Keeps the right-side buttons (floor switch, reset, theme) just below
  // the top floating stack's COMPACT portion (category bar / guidance card).
  // Never measures expanded lists (autocomplete, full step list) to avoid
  // pushing buttons too far down.
  let clusterRaf = false;
  function repositionActionCluster() {
    if (clusterRaf) return;
    clusterRaf = true;
    requestAnimationFrame(() => {
      clusterRaf = false;
      var cluster = document.getElementById("bottomActionCluster");
      if (!cluster) return;

      if (!document.body.classList.contains("detail-capsule-open")) {
        document.documentElement.style.removeProperty("--cluster-top");
        return;
      }

      var refBottom = 0;

      // 1. Try category bar (best reference — always at the bottom of compact stack)
      var catBar = document.getElementById("quickCategoryBar");
      if (catBar && catBar.offsetHeight > 0 && catBar.offsetWidth > 0) {
        var catRect = catBar.getBoundingClientRect();
        if (catRect && catRect.bottom > 0) {
          refBottom = catRect.bottom;
        }
      }

      // 2. If category bar not visible (hidden during autocomplete), use guidance compact card
      if (!refBottom) {
        var guidanceCard = document.getElementById("rpActiveStepCard");
        var guidanceContainer = document.getElementById("rpGuidanceContainer");
        if (guidanceCard && guidanceContainer && guidanceContainer.style.display !== "none") {
          refBottom = guidanceCard.getBoundingClientRect().bottom + 40;
        }
      }

      // 3. Fallback: route planner body (input fields area)
      if (!refBottom) {
        var rpBody = document.querySelector(".rp-body");
        if (rpBody) {
          refBottom = rpBody.getBoundingClientRect().bottom;
        }
      }

      if (!refBottom) refBottom = 160;

      var topVal = refBottom + 24;
      var maxTop = window.innerHeight * 0.50;
      topVal = Math.min(Math.max(topVal, 180), maxTop);

      document.documentElement.style.setProperty("--cluster-top", Math.round(topVal) + "px");
    });
  }

  // Observe top floating stack size changes (guidance open/close, route planner expand/collapse)
  try {
    var _stackEl = document.getElementById("topFloatingStack");
    if (_stackEl && typeof ResizeObserver !== "undefined") {
      new ResizeObserver(function() { repositionActionCluster(); }).observe(_stackEl);
    }
  } catch(e) {}

  // Also reposition on window resize
  window.addEventListener("resize", repositionActionCluster);


  // ─── Room Search Filter ───
  function filterRooms(q) {
    if (!q) return [];
    const lowerQ = q.trim().toLowerCase();
    return rooms
      .filter((r) => {
        const nameMatch = r.name && r.name.toLowerCase().includes(lowerQ);
        const catMatch = r.catLabel && r.catLabel.toLowerCase().includes(lowerQ);
        const docMatch = r.doctor && r.doctor.toLowerCase().includes(lowerQ);
        const isPlaceholderDesc = r.desc && r.desc.toLowerCase().trim() === "deskripsi ruangan baru.";
        const descMatch = !isPlaceholderDesc && r.desc && r.desc.toLowerCase().includes(lowerQ);
        return nameMatch || catMatch || docMatch || descMatch;
      })
      .sort((a, b) => {
        const aName = (a.name || "").toLowerCase();
        const bName = (b.name || "").toLowerCase();

        const aStartsWith = aName.startsWith(lowerQ);
        const bStartsWith = bName.startsWith(lowerQ);
        if (aStartsWith && !bStartsWith) return -1;
        if (!aStartsWith && bStartsWith) return 1;

        const aInName = aName.includes(lowerQ);
        const bInName = bName.includes(lowerQ);
        if (aInName && !bInName) return -1;
        if (!aInName && bInName) return 1;

        return aName.localeCompare(bName);
      });
  }

  // ─── Drawer Open/Close ───
  function openDrawer() {
    document.getElementById("drawer")?.classList.add("open");
    document.getElementById("drawerScrim")?.classList.add("open");
    if (window._closeMobileDetail) window._closeMobileDetail();
  }

  function closeDrawer() {
    document.getElementById("drawer")?.classList.remove("open");
    document.getElementById("drawerScrim")?.classList.remove("open");
  }

  // ─── Tabs Builder ───
  function buildTabs(container, activeId, onSelect) {
    if (!container) return;
    container.innerHTML = categories
      .map(
        (c) =>
          '<button class="d-tab ' + (c.id === activeId ? "active" : "") + '" data-cat="' + c.id + '">\
                <i data-lucide="' + c.icon + '"></i><span>' + c.label + '</span>\
            </button>'
      )
      .join("");
    if (window.lucide) window.lucide.createIcons();

    container.querySelectorAll(".d-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        container.querySelectorAll(".d-tab").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        onSelect(btn.dataset.cat);
      });
    });
  }

  // ─── Mobile Detail Card (Floating Capsule Bar for ALL Rooms) ───
  function updateMobileDetail(r) {
    const el = document.getElementById("mobileDetailCard");
    if (!el || !r) return;
    const isRouteActive = Boolean(S.polyline);
    const isCurrentDestination = isRouteActive && (r.node === S.navigationEndNode);
    const catColor = NS.getCategoryColor ? NS.getCategoryColor(r) : '#ea4335';
    const btnStyle = NS.getCategoryBtnStyle ? NS.getCategoryBtnStyle(r) : '';
    const rawName = r.name || '';
    const isLongName = rawName.length > 25;
    const isVeryLongName = rawName.length > 40;
    const nameFontSize = isVeryLongName ? 'font-size:0.65rem;' : (isLongName ? 'font-size:0.70rem;' : 'font-size:0.78rem;');
    const displayName = isLongName ? NS.formatBalancedTwoLines(rawName) : NS.escapeHTML(rawName);
    const safeId = NS.escapeHTML(r.id);

    let routeBtnHtml = '';
    if (!isCurrentDestination) {
      const routeBtnText = isRouteActive ? 'Ubah Rute' : 'Start';
      routeBtnHtml = '<button type="button" class="btn-route-capsule" style="' + btnStyle + '" data-rid="' + safeId + '">' + routeBtnText + '</button>';
    }
    const isDevModeActive = S.isDev || document.body.classList.contains("dev-mode");
    const devEditBtnHtml = isDevModeActive ? '<button type="button" class="btn-close-capsule btn-edit-capsule" data-rid="' + safeId + '" style="background:#f59e0b;color:#fff;" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>' : '';

    // Sleek Floating Capsule Bar for ALL Rooms (matching category icon color)
    el.innerHTML = '\
      <div class="capsule-room-info">\
        <i class="fa-solid fa-location-dot" style="color:' + catColor + ';"></i>\
        <span class="capsule-room-name" style="' + nameFontSize + '">' + displayName + '</span>\
      </div>\
      <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">\
        ' + routeBtnHtml + '\
        ' + devEditBtnHtml + '\
        <button type="button" class="btn-close-capsule" aria-label="Tutup" title="Tutup"><i class="fa-solid fa-xmark"></i></button>\
      </div>\
    ';
    el.style.display = "flex";
    document.body.classList.add("detail-capsule-open");
    repositionActionCluster();
  }

  // ─── Desktop Detail Panel (Capsule Bar for ALL Rooms) ───
  function updateDesktopDetail(r) {
    updateMobileDetail(r);
  }

  // ─── Close Mobile Detail (Preserves Start Point) ───
  function closeMobileDetail() {
    document.body.classList.remove("detail-capsule-open");
    document.body.classList.remove("rp-steps-open");
    repositionActionCluster();
    const el = document.getElementById("mobileDetailCard");
    if (el) el.style.display = "none";

    // 1. Remove route polyline
    if (typeof NS.removeAllRoutePolylinesFromMap === "function") {
      NS.removeAllRoutePolylinesFromMap();
    }

    // 2. Clear destination node & marker
    S.navigationEndNode = null;
    if (S.endRouteMarker) {
      try { S.map.removeLayer(S.endRouteMarker); } catch (e) {}
      S.endRouteMarker = null;
    }

    // 3. Clear destination input in Route Planner UI & Hide Guidance Card
    const rpEndSelect = document.getElementById("rpEndSelect");
    if (rpEndSelect) {
      rpEndSelect.value = "";
      rpEndSelect.classList.add("placeholder");
    }
    document.getElementById("rpEndRow")?.classList.remove("active-selecting");
    document.getElementById("routePlannerPanel")?.classList.remove("route-active");

    const guidanceBox = document.getElementById("rpGuidanceContainer");
    if (guidanceBox) guidanceBox.style.display = "none";
    S.currentRouteSteps = [];
    S.activeRouteStepIndex = 0;

    // 4. PRESERVE start position input & start marker if set!
    if (S.navigationStartNode) {
      const rpStartSelect = document.getElementById("rpStartSelect");
      const startRoom = rooms.find(r => r.node === S.navigationStartNode);
      if (rpStartSelect) {
        rpStartSelect.value = startRoom ? startRoom.name : "Posisi Anda";
        rpStartSelect.classList.remove("placeholder");
      }
      if (!S.startRouteMarker && S.map) {
        let startCoords = startRoom ? startRoom.coords : null;
        if (!startCoords) {
          const found = corridorNodes.find(n => n.id === S.navigationStartNode);
          if (found) startCoords = found.coords;
        }
        if (startCoords) {
          const startIcon = L.divIcon({
            className: 'google-my-location-marker',
            html: '\
              <div class="google-my-location">\
                <div class="g-dot-core"></div>\
                <div class="g-dot-pulse"></div>\
              </div>\
            ',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          });
          S.startRouteMarker = L.marker(startCoords, { icon: startIcon, zIndexOffset: 2000 }).addTo(S.map);
        }
      }
      if (S.userMarker) S.userMarker.setOpacity(0);
    } else {
      if (S.userMarker) S.userMarker.setOpacity(1);
    }

    // 5. Restore hidden room markers (except startRoom)
    S.hiddenRoomMarkerIds.forEach((id) => {
      const roomObj = rooms.find(r => r.id === id);
      if (roomObj && roomObj.node === S.navigationStartNode) {
        if (S.markers[id]) S.markers[id].setOpacity(0);
      } else {
        if (S.markers[id]) S.markers[id].setOpacity(1);
      }
    });
    S.hiddenRoomMarkerIds = S.hiddenRoomMarkerIds.filter(id => {
      const roomObj = rooms.find(r => r.id === id);
      return roomObj && roomObj.node === S.navigationStartNode;
    });

    S.selectedId = null;
    NS.updateRoomMarkerIcons();
    if (typeof NS.updateRoomMarkerVisibility === "function") NS.updateRoomMarkerVisibility();

    document.querySelectorAll(".d-room").forEach((e) => e.classList.remove("active"));
  }

  // ─── Register Functions on Namespace ───
  NS.openDrawer = openDrawer;
  NS.closeDrawer = closeDrawer;
  NS.updateMobileDetail = updateMobileDetail;
  NS.updateDesktopDetail = updateDesktopDetail;
  NS.closeMobileDetail = closeMobileDetail;
  NS.repositionActionCluster = repositionActionCluster;
  NS.buildTabs = buildTabs;

  // ─── Global Window Handlers ───
  window._closeMobileDetail = closeMobileDetail;

  window._changeStartPos = (nodeId) => {
    S.currentUserNode = nodeId;
    NS.updateUserMarker();
    if (S.selectedId) {
      NS.drawRoute(S.selectedId);
    }
  };

  window._drawRoute = (id) => {
    S.activeRouteSelectionField = null;
    NS.selectRoom(id, true);
    NS.drawRoute(id);
  };

  window._closeDetail = () => {
    const el = document.getElementById("sbDetail");
    if (el) el.style.display = "none";
    closeMobileDetail();
    if (S.map) S.map.closePopup();
  };

  // ─── Init: Set Up All UI Components ───
  NS.initUI = function () {
    // ─── Direct Event Delegation for Mobile Detail Capsule Card ───
    const mobDetailCard = document.getElementById("mobileDetailCard");
    if (mobDetailCard) {
      mobDetailCard.addEventListener("click", (e) => {
        e.stopPropagation();
        const routeBtn = e.target.closest(".btn-route-capsule");
        if (routeBtn) {
          const rid = routeBtn.getAttribute("data-rid");
          if (rid) window._drawRoute(rid);
          return;
        }
        const editBtn = e.target.closest(".btn-edit-capsule");
        if (editBtn) {
          const rid = editBtn.getAttribute("data-rid");
          if (rid && typeof window._devEditRoom === "function") window._devEditRoom(rid);
          return;
        }
        const closeBtn = e.target.closest(".btn-close-capsule");
        if (closeBtn) {
          window._closeMobileDetail();
          return;
        }
      });
    }

    // ─── Click Outside to Cancel Route / Close Floating Panels ───
    document.addEventListener("click", (e) => {
      // Do not close/reset if click target is an interactive UI element
      if (
        e.target.closest(
          "#mobileDetailCard, #desktopSidebar, .leaflet-marker-icon, .gmaps-poi-marker, " +
          ".d-room, .ac-item, .rp-ac-item, #rpAcList, .top-search, #mobileSearchBtn, " +
          ".quick-cat-chip, #quickCategoryBar, #devContainer, #routePlannerPanel, .top-floating-stack, " +
          ".map-ctrl-stack, .floor-switcher, .floor-btn, #btnReset, #btnThemeToggle, #horizontalFloorBar, .horizontal-floor-bar, #bottomControlCluster, .bottom-control-cluster, #bottomActionCluster, .bottom-action-cluster, #bottomSocialCluster, .bottom-social-cluster, .social-btn, #devAuthBackdrop, .dev-auth-backdrop"
        )
      ) {
        return;
      }

      const rpPanel = document.getElementById("routePlannerPanel");
      const isRouteActive = Boolean(S.polyline) || Boolean(S.navigationEndNode) || (rpPanel && rpPanel.classList.contains("route-active"));

      if (isRouteActive) {
        // Saat mode rute aktif, floating & rute HANYA bisa ditutup via tombol X
        return;
      }

      // Mobile detail card
      const mobileCard = document.getElementById("mobileDetailCard");
      if (mobileCard && mobileCard.style.display !== "none") {
        if (typeof window._closeMobileDetail === "function") {
          window._closeMobileDetail();
        }
      }

      // Desktop detail panel
      const sbDetailEl = document.getElementById("sbDetail");
      if (sbDetailEl && sbDetailEl.style.display !== "none") {
        if (typeof window._closeDetail === "function") {
          window._closeDetail();
        }
      }
    });

    // ─── Quick Category Bar Chips & Drag/Wheel Horizontal Scrolling ───
    const quickCategoryBar = document.getElementById("quickCategoryBar");
    if (quickCategoryBar) {
      let isDown = false;
      let startX = 0;
      let scrollLeft = 0;
      let isDragging = false;

      quickCategoryBar.addEventListener("mousedown", (e) => {
        isDown = true;
        isDragging = false;
        quickCategoryBar.classList.add("dragging");
        startX = e.pageX - quickCategoryBar.offsetLeft;
        scrollLeft = quickCategoryBar.scrollLeft;
      });

      quickCategoryBar.addEventListener("mouseleave", () => {
        isDown = false;
        quickCategoryBar.classList.remove("dragging");
      });

      quickCategoryBar.addEventListener("mouseup", () => {
        isDown = false;
        quickCategoryBar.classList.remove("dragging");
      });

      quickCategoryBar.addEventListener("mousemove", (e) => {
        if (!isDown) return;
        const x = e.pageX - quickCategoryBar.offsetLeft;
        const walk = (x - startX) * 1.5;
        if (Math.abs(walk) > 4) {
          isDragging = true;
        }
        quickCategoryBar.scrollLeft = scrollLeft - walk;
      });

      quickCategoryBar.addEventListener("wheel", (e) => {
        if (e.deltaY !== 0) {
          e.preventDefault();
          quickCategoryBar.scrollLeft += e.deltaY;
        }
      }, { passive: false });

      quickCategoryBar.querySelectorAll(".quick-cat-chip").forEach((chip) => {
        const handleCategoryClick = (e) => {
          if (isDragging) {
            isDragging = false;
            return;
          }
          if (e) {
            e.stopPropagation();
          }
          const cat = chip.dataset.cat;

          if (chip.classList.contains("active")) {
            chip.classList.remove("active");
            S.activeQuickCategory = "all";
          } else {
            quickCategoryBar.querySelectorAll(".quick-cat-chip").forEach((c) => c.classList.remove("active"));
            chip.classList.add("active");
            S.activeQuickCategory = cat;
          }

          if (typeof chip.blur === "function") {
            try { chip.blur(); } catch (err) {}
          }
          if (document.activeElement && typeof document.activeElement.blur === "function") {
            try { document.activeElement.blur(); } catch (err) {}
          }

          if (typeof NS.updateRoomMarkerIcons === "function") {
            NS.updateRoomMarkerIcons();
          }
          if (typeof NS.updateRoomMarkerVisibility === "function") {
            NS.updateRoomMarkerVisibility();
          }
          if (typeof NS.focusOnActiveCategory === "function") {
            NS.focusOnActiveCategory(S.activeQuickCategory);
          }
        };

        chip.addEventListener("click", handleCategoryClick);
      });
    }

    // ─── Zoom Out / Fit Map View Button (Does NOT reset inputs) ───
    const btnReset = document.getElementById("btnReset");
    if (btnReset) {
      btnReset.addEventListener("click", (e) => {
        if (e) {
          e.stopPropagation();
        }
        if (typeof NS.fitMapToBuilding === "function") {
          NS.fitMapToBuilding(true);
        } else if (S.map) {
          const isMobile = window.innerWidth < 640;
          const padTop = isMobile ? 280 : 185;
          const padBot = isMobile ? 55 : 65;
          const padSide = isMobile ? 12 : 35;
          const targetBounds = (S.currentFloor === 2) ? S.floor2FocusBounds : S.defaultFocusBounds;
          S.map.fitBounds(targetBounds, {
            paddingTopLeft: [padSide, padTop],
            paddingBottomRight: [padSide, padBot],
            animate: true,
            duration: 0.7
          });
        }
      });
    }

    // ─── Info RS & Social Media Popover Toggle ───
    const btnInfoToggle = document.getElementById("btnInfoRsToggle");
    const infoPopover = document.getElementById("infoRsPopover");
    const btnCloseInfo = document.getElementById("btnCloseInfoRs");

    if (btnInfoToggle && infoPopover) {
      btnInfoToggle.addEventListener("click", (e) => {
        if (e) e.stopPropagation();
        const isVisible = infoPopover.style.display !== "none";
        infoPopover.style.display = isVisible ? "none" : "block";
      });
    }

    if (btnCloseInfo && infoPopover) {
      btnCloseInfo.addEventListener("click", (e) => {
        if (e) e.stopPropagation();
        infoPopover.style.display = "none";
      });
    }

    document.addEventListener("click", (e) => {
      if (infoPopover && infoPopover.style.display !== "none") {
        if (!e.target.closest("#bottomSocialCluster")) {
          infoPopover.style.display = "none";
        }
      }
    });

    // ─── Swipe-to-Close Drawer (Handle-only to prevent blocking list scrolling) ───
    let touchStartY = 0;
    const drawerHandleEl = document.getElementById("drawerHandle");
    if (drawerHandleEl) {
      drawerHandleEl.addEventListener("touchstart", (e) => {
        touchStartY = e.touches[0].clientY;
      }, { passive: true });

      drawerHandleEl.addEventListener("touchmove", (e) => {
        const dy = e.touches[0].clientY - touchStartY;
        if (dy > 60) {
          closeDrawer();
          const bnavMap = document.getElementById("bnav-map");
          const bnavDir = document.getElementById("bnav-dir");
          if (bnavMap && bnavDir) {
            bnavMap.classList.add("active");
            bnavDir.classList.remove("active");
          }
        }
      }, { passive: true });
    }
  };

})(window.NavRS);
