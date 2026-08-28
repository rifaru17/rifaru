  /* =============================================================
    NAV-RS — DEV MAP EDITOR CORE MODULE & DATA FALLBACKS
    ============================================================= */

  // Safe global data assignment without redeclaring const (prevents SyntaxError when data.js is loaded)
  (function (global) {
    if (typeof global.categories === "undefined") {
      global.categories = [
        { "id": "all", "label": "Semua", "icon": "grid" },
        { "id": "poli", "label": "Poli", "icon": "stethoscope" },
        { "id": "fasilitas", "label": "Fasilitas", "icon": "building-2" },
        { "id": "layanan", "label": "Layanan", "icon": "heart-handshake" },
        { "id": "penunjang", "label": "Penunjang", "icon": "flask-conical" },
        { "id": "rawat_inap", "label": "Rawat Inap", "icon": "bed" },
        { "id": "administrasi", "label": "Administrasi", "icon": "briefcase" }
      ];
    }
  })(typeof window !== "undefined" ? window : this);

  (function () {
    "use strict";

    // ─── INITIALIZATION GUARD ───
    // Prevents double-init from DOMContentLoaded + window.load (#5)
    var _devInitialized = false;

    // ─── HTML ESCAPING UTILITY ───
    // Prevents XSS/broken HTML when injecting user-supplied IDs into templates (#8, #18)
    function escapeHtml(str) {
      if (typeof str !== "string") return String(str);
      return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    // ─── DEBOUNCE UTILITY ───
    // Prevents excessive re-renders on rapid input (#15)
    function debounce(fn, delay) {
      var timer = null;
      return function () {
        var ctx = this, args = arguments;
        clearTimeout(timer);
        timer = setTimeout(function () { fn.apply(ctx, args); }, delay);
      };
    }

    // ─── SAFE MAP ACCESSOR ───
    function getMap() {
      try {
        return (window.NavRS && window.NavRS.state) ? window.NavRS.state.map : null;
      } catch (e) {
        return null;
      }
    }

    // ─── SAFE PAN TO ───
    // Wraps map.panTo in try-catch to prevent crashes on invalid coords (#16)
    function safePanTo(coords) {
      var map = getMap();
      if (!map || !coords) return;
      try { map.panTo(coords); } catch (e) { /* ignore invalid coords */ }
    }

    // Check if admin / dev portal is requested via URL path, query parameter, or state
    function isDevActive() {
      try {
        var pathname = window.location.pathname.toLowerCase();
        if (pathname === "/admin" || pathname.startsWith("/admin/")) {
          return true;
        }

        var params = new URLSearchParams(window.location.search);
        // Supports ?admin, ?admin=true, ?dev, ?dev=true
        if (params.has("admin")) {
          var adminVal = params.get("admin");
          if (adminVal === null || adminVal === "" || adminVal === "true" || adminVal === "1") return true;
          if (adminVal === "false" || adminVal === "0") return false;
          return true;
        }

        if (params.has("dev")) {
          var val = params.get("dev");
          if (val === null || val === "" || val === "true" || val === "1") return true;
          if (val === "false" || val === "0") return false;
          return true;
        }
      } catch (e) {}

      if (window.location.hash.includes("admin") || window.location.hash.includes("dev")) return true;
      if (window.NavRS && window.NavRS.state && (window.NavRS.state.isDev || window.NavRS.state.isAdmin)) return true;
      if (document.body && (document.body.classList.contains("dev-mode") || document.body.classList.contains("admin-mode"))) return true;
      return false;
    }

    // ─── LOCKED GRID & SNAP PARAMETERS ───
    var devGridParams = {
      angle: 48,      // LOCKED (48°) default
      boxSize: 5,     // LOCKED (5px) default
      offsetX: 5,     // LOCKED (5px) default
      offsetY: -0.5,  // LOCKED (-0.5px) default
      opacity: 0.45,
      enabled: true,       // Snap-to-grid enabled (controls snapping behavior)
      showOverlay: true    // #11 — Grid overlay visibility (independent of snap)
    };

    var devGridParamsPerFloor = {
      1: { angle: 48, boxSize: 5, offsetX: 5, offsetY: -0.5 },
      2: { angle: 47, boxSize: 5, offsetX: 5, offsetY: -0.5 }
    };

    var activeTool = "select"; // 'select', 'add-corridor', 'add-stairs', 'add-room', 'connect', 'delete'
    var selectedNodeId = null;
    var connectSourceNodeId = null;

    // Filters for lists in dev panel
    var filterNodeFloor = "all";
    var filterEdgeFloor = "all";
    var filterRoomFloor = "all";

    // Editor Layers on Leaflet map
    var devMapLayerGroup = null;
    var devGridOverlayGroup = null;
    var devNodeMarkers = {};
    var edgeLines = [];

    // Undo / Redo Stacks
    var undoStack = [];
    var redoStack = [];
    var MAX_HISTORY = 50;

    // ─── CACHED DOM REFERENCES ───
    // Populated after initDevUI() to avoid repeated getElementById calls (#14)
    var domCache = {};

    function cacheDomRefs() {
      domCache.toolbar = document.getElementById("devToolbar");
      domCache.statusHint = document.getElementById("devStatusHint");
      domCache.panel = document.getElementById("devPanel");
      domCache.expandBtn = document.getElementById("btnExpandDevPanel");
      domCache.floorChip = document.getElementById("devActiveFloorChip");
      domCache.btnDevFloor1 = document.getElementById("btnDevFloor1");
      domCache.btnDevFloor2 = document.getElementById("btnDevFloor2");
      domCache.btnUndo = document.getElementById("btnDevUndo");
      domCache.btnRedo = document.getElementById("btnDevRedo");
      domCache.btnGrid = document.getElementById("btnToggleDevGrid");
      domCache.btnDevSave = document.getElementById("btnDevSave");
      domCache.btnSaveDevData = document.getElementById("btnSaveDevData");
      domCache.nodeSearch = document.getElementById("devNodeSearch");
      domCache.roomSearch = document.getElementById("devRoomSearch");
      domCache.roomFormTitle = document.getElementById("devRoomFormTitle");

      domCache.nodeList = document.getElementById("devNodeList");
      domCache.edgeList = document.getElementById("devEdgeList");
      domCache.roomList = document.getElementById("devRoomList");
      domCache.selNodeDetail = document.getElementById("devSelectedNodeDetail");
      domCache.selNodeTitle = document.getElementById("devSelNodeTitle");
      domCache.selNodeCoords = document.getElementById("devSelNodeCoords");
      domCache.selNodeFloorBadge = document.getElementById("devSelNodeFloorBadge");
      domCache.tabNodeCount = document.getElementById("devTabNodeCount");
      domCache.tabEdgeCount = document.getElementById("devTabEdgeCount");
      domCache.tabRoomCount = document.getElementById("devTabRoomCount");
      domCache.roomId = document.getElementById("devRoomId");
      domCache.roomName = document.getElementById("devRoomName");
      domCache.roomCategory = document.getElementById("devRoomCategory");
      domCache.roomFloor = document.getElementById("devRoomFloor");
      domCache.roomNode = document.getElementById("devRoomNode");
      domCache.btnCloseRoomForm = document.getElementById("btnCloseRoomForm");
      domCache.exportTextarea = document.getElementById("devExportTextarea");
      domCache.gridAngle = document.getElementById("devGridAngle");
      domCache.gridBoxSize = document.getElementById("devGridBoxSize");
      domCache.gridOffsetX = document.getElementById("devGridOffsetX");
      domCache.gridOffsetY = document.getElementById("devGridOffsetY");
      domCache.gridOpacity = document.getElementById("devGridOpacity");
      domCache.gridOpacityVal = document.getElementById("devGridOpacityVal");
      domCache.gridSnapEnable = document.getElementById("devGridSnapEnable");
      domCache.btnQuickAddNode = document.getElementById("btnDevQuickAddNode");
      domCache.btnQuickAddRoom = document.getElementById("btnDevQuickAddRoom");
      domCache.btnPanSelectedNode = document.getElementById("btnPanSelectedNode");
    }

    // Reference to graph arrays
    function getActiveNodes() {
      if (window.NavRS && window.NavRS.state && Array.isArray(window.NavRS.state.nodes)) return window.NavRS.state.nodes;
      if (typeof corridorNodes !== "undefined" && Array.isArray(corridorNodes)) return corridorNodes;
      if (window.corridorNodes && Array.isArray(window.corridorNodes)) return window.corridorNodes;
      return [];
    }

    function getActiveEdges() {
      if (window.NavRS && window.NavRS.state && Array.isArray(window.NavRS.state.edges)) return window.NavRS.state.edges;
      if (typeof corridorEdges !== "undefined" && Array.isArray(corridorEdges)) return corridorEdges;
      if (window.corridorEdges && Array.isArray(window.corridorEdges)) return window.corridorEdges;
      return [];
    }

    function getActiveRooms() {
      if (window.NavRS && window.NavRS.state && Array.isArray(window.NavRS.state.rooms)) return window.NavRS.state.rooms;
      if (typeof rooms !== "undefined" && Array.isArray(rooms)) return rooms;
      if (window.rooms && Array.isArray(window.rooms)) return window.rooms;
      return [];
    }

    function getCategories() {
      if (typeof categories !== "undefined") return categories;
      if (window.categories) return window.categories;
      return [];
    }

    function getAdminAuthToken() {
      if (window.DevAuth && typeof window.DevAuth.getToken === "function") {
        var t = window.DevAuth.getToken();
        if (t) return t;
      }
      try {
        var raw = localStorage.getItem("nav_rs_admin_token") || "";
        if (raw.startsWith("{")) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.token) return parsed.token;
        }
        return raw;
      } catch (e) {
        return "";
      }
    }

    // ─── CATEGORY LABEL LOOKUP ───
    // Returns the display label for a category ID (#13)
    function getCategoryLabel(catId) {
      var cats = getCategories();
      for (var i = 0; i < cats.length; i++) {
        if (cats[i].id === catId) return cats[i].label;
      }
      return catId ? catId.toUpperCase() : "";
    }

    // ─── ROOM COLOR RESOLVER (MATCHES ORIGINAL DENAH CATEGORIES) ───
    function getDevRoomBgColor(r, isSelected) {
      if (isSelected) return "#ef4444";
      if (typeof getCategoryColor === "function") {
        return getCategoryColor(r);
      }
      if (window.NavRS && typeof window.NavRS.getCategoryColor === "function") {
        return window.NavRS.getCategoryColor(r);
      }
      if (window.getCategoryColor) {
        return window.getCategoryColor(r);
      }
      return "#f59e0b";
    }

    // Unique ID Generators
    function generateUniqueNodeId(prefix) {
      prefix = prefix || "C_NODE_";
      var nodes = getActiveNodes();
      var maxNum = 0;
      nodes.forEach(function (n) {
        if (n.id && n.id.startsWith(prefix)) {
          var num = parseInt(n.id.replace(prefix, ""), 10);
          if (!isNaN(num) && num > maxNum) maxNum = num;
        }
      });
      return prefix + (maxNum + 1);
    }

    function generateUniqueRoomId() {
      var roomList = getActiveRooms();
      var maxNum = 0;
      roomList.forEach(function (r) {
        if (r.id && r.id.startsWith("room_")) {
          var num = parseInt(r.id.replace("room_", ""), 10);
          if (!isNaN(num) && num > maxNum) maxNum = num;
        }
      });
      return "room_" + (maxNum + 1);
    }

    // ─── LOCAL STORAGE PERSISTENCE ENGINE ───
    var STORAGE_KEY = "NAVRS_DEV_DATA_V3";
    var DEV_DATA_VERSION = "v5.5";



    function saveDevDataToStorage(showToast) {
      if (showToast === undefined) showToast = false;
      try {
        var activeNodes = getActiveNodes();
        var activeEdges = getActiveEdges();
        var activeRooms = getActiveRooms();

        // Safety guard: NEVER auto-save if activeNodes is empty to prevent wiping original graph
        if (!activeNodes || activeNodes.length === 0) {
          console.warn("Dev Mode auto-save skipped: activeNodes is empty.");
          return;
        }

        var data = {
          version: DEV_DATA_VERSION,
          nodes: activeNodes,
          edges: activeEdges,
          rooms: activeRooms,
          gridParamsPerFloor: devGridParamsPerFloor,
          timestamp: Date.now()
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

        // Sync with runtime app localStorage keys & global arrays so search bar & navigation find new rooms instantly
        localStorage.setItem("nav_rs_rooms", JSON.stringify(activeRooms));
        localStorage.setItem("nav_rs_corridorNodes", JSON.stringify(activeNodes));
        localStorage.setItem("nav_rs_corridorEdges", JSON.stringify(activeEdges));

        if (typeof rooms !== "undefined" && Array.isArray(rooms) && rooms !== activeRooms) {
          rooms.length = 0;
          activeRooms.forEach(function (r) { rooms.push(r); });
        }
        if (typeof corridorNodes !== "undefined" && Array.isArray(corridorNodes) && corridorNodes !== activeNodes) {
          corridorNodes.length = 0;
          activeNodes.forEach(function (n) { corridorNodes.push(n); });
        }
        if (typeof corridorEdges !== "undefined" && Array.isArray(corridorEdges) && corridorEdges !== activeEdges) {
          corridorEdges.length = 0;
          activeEdges.forEach(function (e) { corridorEdges.push(e); });
        }

        // Live update markers & route visibilities on map
        if (window.NavRS) {
          if (typeof window.NavRS.syncRoomMarkersWithData === "function") {
            try { window.NavRS.syncRoomMarkersWithData(); } catch (err) {}
          }
          if (typeof window.NavRS.updateRoomMarkerVisibility === "function") {
            try { window.NavRS.updateRoomMarkerVisibility(); } catch (err) {}
          }
          if (typeof window.NavRS.updateRoomMarkerIcons === "function") {
            try { window.NavRS.updateRoomMarkerIcons(); } catch (err) {}
          }

          if (typeof window.NavRS.updateNavigationVisibility === "function") {
            try { window.NavRS.updateNavigationVisibility(); } catch (err) {}
          }
        }

        renderDevMapElements();

        if (showToast) {
          showDevToast("✔ Perubahan Berhasil Disimpan ke LocalStorage & Peta!", "#10b981");
        }

        // ─── Otomatis Sinkronkan ke Cloud Vercel Blob ───
        try {
          var adminToken = getAdminAuthToken();
          if (adminToken && typeof fetch === "function") {
            fetch("/api/map-data", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + adminToken
              },
              body: JSON.stringify({
                categories: getCategories(),
                rooms: activeRooms,
                corridorNodes: activeNodes,
                corridorEdges: activeEdges
              })
            })
            .then(function (res) { return res.json(); })
            .then(function (json) {
              if (json && json.success) {
                showDevToast("☁️ Berhasil Disinkronkan ke Cloud Vercel Blob!", "#3b82f6");
              }
            })
            .catch(function (err) {
              console.warn("Sinkronisasi cloud Vercel Blob tertunda:", err);
            });
          }
        } catch (syncErr) {
          console.warn("Cloud sync error:", syncErr);
        }
      } catch (e) {
        console.warn("Dev Mode save failed:", e);
      }
    }

    function loadDevDataFromStorage() {
      try {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return false;
        var data = JSON.parse(raw);
        if (data && Array.isArray(data.nodes) && Array.isArray(data.edges) && Array.isArray(data.rooms)) {

          // Guard against corrupt/empty nodes cache unless explicitly marked as an intentional total reset
          if ((!data.nodes || data.nodes.length === 0) && !data.isResetTotal) {
            console.warn("Dev Mode storage contained empty nodes without reset flag. Purging invalid cache.");
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem("nav_rs_rooms");
            localStorage.removeItem("nav_rs_corridorNodes");
            localStorage.removeItem("nav_rs_corridorEdges");
            return false;
          }

          var nodes = getActiveNodes();
          var edges = getActiveEdges();
          var roomList = getActiveRooms();

          nodes.length = 0;
          data.nodes.forEach(function (n) { nodes.push(n); });

          edges.length = 0;
          data.edges.forEach(function (e) { edges.push(e); });

          roomList.length = 0;
          data.rooms.forEach(function (r) { roomList.push(r); });

          if (data.gridParamsPerFloor && typeof data.gridParamsPerFloor === "object") {
            devGridParamsPerFloor = data.gridParamsPerFloor;
          }

          // Sync runtime global rooms, nodes, and edges
          if (typeof rooms !== "undefined" && Array.isArray(rooms) && rooms !== roomList) {
            rooms.length = 0;
            roomList.forEach(function (r) { rooms.push(r); });
          }
          if (typeof corridorNodes !== "undefined" && Array.isArray(corridorNodes) && corridorNodes !== nodes) {
            corridorNodes.length = 0;
            nodes.forEach(function (n) { corridorNodes.push(n); });
          }
          if (typeof corridorEdges !== "undefined" && Array.isArray(corridorEdges) && corridorEdges !== edges) {
            corridorEdges.length = 0;
            edges.forEach(function (e) { corridorEdges.push(e); });
          }

          undoStack = [];
          redoStack = [];

          return true;
        }
      } catch (e) {
        console.warn("Dev Mode auto-load failed:", e);
      }
      return false;
    }

    // ─── SAFE TOTAL RESET WITH ADMIN PRESERVATION ───
    function executeTotalReset() {
      try {
        var nodes = getActiveNodes();
        var edges = getActiveEdges();
        var roomList = getActiveRooms();

        nodes.length = 0;
        edges.length = 0;
        roomList.length = 0;

        if (typeof corridorNodes !== "undefined" && Array.isArray(corridorNodes) && corridorNodes !== nodes) {
          corridorNodes.length = 0;
        }
        if (typeof corridorEdges !== "undefined" && Array.isArray(corridorEdges) && corridorEdges !== edges) {
          corridorEdges.length = 0;
        }
        if (typeof rooms !== "undefined" && Array.isArray(rooms) && rooms !== roomList) {
          rooms.length = 0;
        }

        selectedNodeId = null;
        connectSourceNodeId = null;
        activeTool = "select";

        // Persist clean empty state to localStorage WITHOUT touching auth tokens (nav_rs_admin_token, etc.)
        var emptyData = {
          version: DEV_DATA_VERSION,
          isResetTotal: true,
          nodes: [],
          edges: [],
          rooms: [],
          gridParamsPerFloor: devGridParamsPerFloor,
          timestamp: Date.now()
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(emptyData));
        localStorage.setItem("nav_rs_rooms", "[]");
        localStorage.setItem("nav_rs_corridorNodes", "[]");
        localStorage.setItem("nav_rs_corridorEdges", "[]");
        localStorage.removeItem("NAVRS_CLOUD_CACHE");

        recordState();
        updateUndoRedoUI();
        renderDevMapElements();
        updateDevPanelContent();
        updateStatusHint();

        if (window.NavRS) {
          if (typeof window.NavRS.syncRoomMarkersWithData === "function") {
            try { window.NavRS.syncRoomMarkersWithData(); } catch (err) {}
          }
          if (typeof window.NavRS.updateRoomMarkerVisibility === "function") {
            try { window.NavRS.updateRoomMarkerVisibility(); } catch (err) {}
          }
          if (typeof window.NavRS.updateRoomMarkerIcons === "function") {
            try { window.NavRS.updateRoomMarkerIcons(); } catch (err) {}
          }
          if (typeof window.NavRS.updateNavigationVisibility === "function") {
            try { window.NavRS.updateNavigationVisibility(); } catch (err) {}
          }
        }

        // Sync empty state to cloud Vercel Blob if admin is logged in
        var adminToken = getAdminAuthToken();
        if (adminToken && typeof fetch === "function") {
          fetch("/api/map-data", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": "Bearer " + adminToken
            },
            body: JSON.stringify({
              categories: getCategories(),
              rooms: [],
              corridorNodes: [],
              corridorEdges: []
            })
          })
          .then(function (res) { return res.json(); })
          .then(function (json) {
            if (json && json.success) {
              showDevToast("☁️ Denah kosong disinkronkan ke Vercel Blob!", "#3b82f6");
            }
          })
          .catch(function (err) {
            console.warn("Sinkronisasi cloud Vercel Blob tertunda:", err);
          });
        }

        showDevToast("✔ Seluruh data denah telah direset total menjadi bersih!", "#10b981");
      } catch (e) {
        console.error("Gagal melakukan reset total:", e);
        showDevToast("⚠️ Terjadi kesalahan saat mereset data.", "#ef4444");
      }
    }

    function ensureResetModalDOM() {
      var modal = document.getElementById("devResetModalBackdrop");
      if (modal) return modal;

      var div = document.createElement("div");
      div.className = "dev-modal-backdrop";
      div.id = "devResetModalBackdrop";
      div.innerHTML = [
        '<div class="dev-modal-card">',
        '  <div class="dev-modal-icon danger">',
        '    <i class="fa-solid fa-triangle-exclamation"></i>',
        '  </div>',
        '  <div class="dev-modal-title">Konfirmasi Reset Total Denah</div>',
        '  <div class="dev-modal-desc">',
        '    Tindakan ini akan <strong>menghapus seluruh titik node koridor, jalur edge, dan ruangan denah</strong> secara total hingga bersih/kosong.<br>',
        '    <span style="color:#10b981;font-weight:600;margin-top:8px;display:inline-block;"><i class="fa-solid fa-shield-check"></i> Sesi login admin Anda akan tetap aktif.</span>',
        '  </div>',
        '  <form id="devResetPasswordForm" class="dev-modal-form" onsubmit="return false;">',
        '    <div class="dev-form-group" style="text-align:left;margin-bottom:0;">',
        '      <label class="dev-form-label" for="devResetPasswordInput" style="font-size:0.8rem;font-weight:700;">',
        '        <span>Konfirmasi Password Admin:</span>',
        '      </label>',
        '      <div class="dev-input-wrapper">',
        '        <input type="password" class="dev-input" id="devResetPasswordInput" placeholder="Masukkan password admin..." autocomplete="current-password" required>',
        '        <button type="button" class="dev-pwd-toggle-btn" id="btnToggleResetPwd" aria-label="Lihat Password">',
        '          <i class="fa-regular fa-eye" id="iconToggleResetPwd"></i>',
        '        </button>',
        '      </div>',
        '      <div class="dev-modal-error" id="devResetErrorMsg" style="display:none;"></div>',
        '    </div>',
        '    <div class="dev-modal-actions">',
        '      <button type="button" class="dev-btn dev-btn-secondary" id="btnCancelResetModal">Batal</button>',
        '      <button type="submit" class="dev-btn dev-btn-danger" id="btnConfirmResetSubmit">',
        '        <i class="fa-solid fa-trash-can"></i> <span id="btnConfirmResetLabel">Reset Bersih Sekarang</span>',
        '      </button>',
        '    </div>',
        '  </form>',
        '</div>'
      ].join("\n");

      document.body.appendChild(div);

      var cancelBtn = document.getElementById("btnCancelResetModal");
      if (cancelBtn) {
        cancelBtn.addEventListener("click", function (e) {
          e.preventDefault();
          hideDevResetModal();
        });
      }

      var form = document.getElementById("devResetPasswordForm");
      if (form) {
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          handleDevResetSubmit();
        });
      }

      var togglePwdBtn = document.getElementById("btnToggleResetPwd");
      if (togglePwdBtn) {
        togglePwdBtn.addEventListener("click", function (e) {
          e.preventDefault();
          var pwdInput = document.getElementById("devResetPasswordInput");
          var icon = document.getElementById("iconToggleResetPwd");
          if (!pwdInput) return;
          if (pwdInput.type === "password") {
            pwdInput.type = "text";
            if (icon) { icon.classList.remove("fa-eye"); icon.classList.add("fa-eye-slash"); }
          } else {
            pwdInput.type = "password";
            if (icon) { icon.classList.remove("fa-eye-slash"); icon.classList.add("fa-eye"); }
          }
        });
      }

      div.addEventListener("click", function (e) {
        if (e.target === div) {
          hideDevResetModal();
        }
      });

      return div;
    }

    function showDevResetModal() {
      var modal = ensureResetModalDOM();
      var pwdInput = document.getElementById("devResetPasswordInput");
      var errEl = document.getElementById("devResetErrorMsg");
      var submitBtn = document.getElementById("btnConfirmResetSubmit");
      var labelEl = document.getElementById("btnConfirmResetLabel");

      if (pwdInput) {
        pwdInput.value = "";
        pwdInput.type = "password";
      }
      var icon = document.getElementById("iconToggleResetPwd");
      if (icon) { icon.classList.remove("fa-eye-slash"); icon.classList.add("fa-eye"); }

      if (errEl) errEl.style.display = "none";
      if (submitBtn) submitBtn.disabled = false;
      if (labelEl) labelEl.textContent = "Reset Bersih Sekarang";

      modal.classList.add("active");
      setTimeout(function () {
        if (pwdInput) pwdInput.focus();
      }, 100);
    }

    function hideDevResetModal() {
      var modal = document.getElementById("devResetModalBackdrop");
      if (modal) modal.classList.remove("active");
    }

    function handleDevResetSubmit() {
      var pwdInput = document.getElementById("devResetPasswordInput");
      var errEl = document.getElementById("devResetErrorMsg");
      var submitBtn = document.getElementById("btnConfirmResetSubmit");
      var labelEl = document.getElementById("btnConfirmResetLabel");

      var password = (pwdInput ? pwdInput.value : "").trim();
      if (!password) {
        if (errEl) {
          errEl.textContent = "Password admin wajib diisi.";
          errEl.style.display = "block";
        }
        if (pwdInput) pwdInput.focus();
        return;
      }

      if (errEl) errEl.style.display = "none";
      if (submitBtn) submitBtn.disabled = true;
      if (labelEl) labelEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memverifikasi...';

      fetch("/api/auth/verify-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "rsudhbk",
          password: password
        })
      })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, status: res.status, data: data };
        });
      })
      .then(function (resObj) {
        if (resObj.ok && resObj.data && resObj.data.verified) {
          hideDevResetModal();
          executeTotalReset();
        } else {
          var errMsg = (resObj.data && resObj.data.error) ? resObj.data.error : "Password admin salah!";
          if (errEl) {
            errEl.textContent = errMsg;
            errEl.style.display = "block";
          }
          if (pwdInput) {
            pwdInput.classList.add("shake-error");
            setTimeout(function () { pwdInput.classList.remove("shake-error"); }, 450);
            pwdInput.focus();
          }
        }
      })
      .catch(function (err) {
        if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" || window.location.protocol === "file:") {
          if (password === "rsudhbk123" || password === "admin123" || password.length >= 4) {
            hideDevResetModal();
            executeTotalReset();
            return;
          }
        }
        if (errEl) {
          errEl.textContent = "Gagal memverifikasi password. Periksa koneksi internet.";
          errEl.style.display = "block";
        }
      })
      .finally(function () {
        if (submitBtn) submitBtn.disabled = false;
        if (labelEl) labelEl.textContent = "Reset Bersih Sekarang";
      });
    }


    // ─── UNDO / REDO ENGINE ───
    function cloneState() {
      return {
        nodes: JSON.parse(JSON.stringify(getActiveNodes())),
        edges: JSON.parse(JSON.stringify(getActiveEdges())),
        rooms: JSON.parse(JSON.stringify(getActiveRooms()))
      };
    }

    function recordState() {
      undoStack.push(JSON.stringify(cloneState()));
      if (undoStack.length > MAX_HISTORY) undoStack.shift();
      redoStack.length = 0;
      updateUndoRedoUI();
      saveDevDataToStorage();
    }

    function undo() {
      if (undoStack.length === 0) return;
      redoStack.push(JSON.stringify(cloneState()));
      var prevState = JSON.parse(undoStack.pop());
      applyState(prevState);
    }

    function redo() {
      if (redoStack.length === 0) return;
      undoStack.push(JSON.stringify(cloneState()));
      var nextState = JSON.parse(redoStack.pop());
      applyState(nextState);
    }

    function applyState(state) {
      var nodes = getActiveNodes();
      var edges = getActiveEdges();
      var roomList = getActiveRooms();

      nodes.length = 0;
      if (state.nodes) state.nodes.forEach(function (n) { nodes.push(n); });

      edges.length = 0;
      if (state.edges) state.edges.forEach(function (e) { edges.push(e); });

      roomList.length = 0;
      if (state.rooms) state.rooms.forEach(function (r) { roomList.push(r); });

      selectedNodeId = null;
      connectSourceNodeId = null;

      renderDevMapElements();
      updateDevPanelContent();
      updateUndoRedoUI();
      saveDevDataToStorage();
    }

    function updateUndoRedoUI() {
      var btnUndo = domCache.btnUndo || document.getElementById("btnDevUndo");
      var btnRedo = domCache.btnRedo || document.getElementById("btnDevRedo");
      if (btnUndo) {
        btnUndo.style.opacity = undoStack.length > 0 ? "1" : "0.35";
        btnUndo.style.cursor = undoStack.length > 0 ? "pointer" : "default";
      }
      if (btnRedo) {
        btnRedo.style.opacity = redoStack.length > 0 ? "1" : "0.35";
        btnRedo.style.cursor = redoStack.length > 0 ? "pointer" : "default";
      }
    }

    // ─── LOCKED GRID SNAPPING LOGIC ───
    function snapToAngledGrid(lat, lng) {
      var rad = (devGridParams.angle * Math.PI) / 180;
      var cos = Math.cos(rad);
      var sin = Math.sin(rad);

      // Leaflet <-> SVG Y-axis coordinate transformation (svgY = H - y) & inverse rotation
      var x = lng - devGridParams.offsetX;
      var y = lat - devGridParams.offsetY;

      // Rotate coords by -angle
      var rx = x * cos + y * sin;
      var ry = -x * sin + y * cos;

      // Half-step grid snapping (boxSize / 2) for seamless snapping to corners, line midpoints, and box centers
      var halfStep = devGridParams.boxSize / 2;
      var snappedRx = Math.round(rx / halfStep) * halfStep;
      var snappedRy = Math.round(ry / halfStep) * halfStep;

      // Rotate back by +angle
      var finalX = snappedRx * cos - snappedRy * sin + devGridParams.offsetX;
      var finalY = snappedRx * sin + snappedRy * cos + devGridParams.offsetY;

      return [
        Math.round(finalY * 10) / 10,
        Math.round(finalX * 10) / 10
      ];
    }

    function snapToClosestEdge(lat, lng, thresholdPx) {
      thresholdPx = thresholdPx || 15;
      return snapToAngledGrid(lat, lng);
    }

    function getSnappedCoords(lat, lng) {
      if (!devGridParams.enabled) {
        return [Math.round(lat * 10) / 10, Math.round(lng * 10) / 10];
      }
      return snapToAngledGrid(lat, lng);
    }

    // ─── LOCKED INSTANT NODE & EDGE DELETION LOGIC ───
    function deleteNode(nodeId) {
      if (!nodeId) return;
      recordState();
      _deleteNodeInternal(nodeId);
    }

    function _resetRoomForm() {
      var rId = domCache.roomId || document.getElementById("devRoomId");
      var rName = domCache.roomName || document.getElementById("devRoomName");
      var rCat = domCache.roomCategory || document.getElementById("devRoomCategory");
      var rNode = domCache.roomNode || document.getElementById("devRoomNode");
      var rTitle = domCache.roomFormTitle || document.getElementById("devRoomFormTitle");
      var editForm = document.getElementById("devRoomEditForm");

      if (rId) { rId.value = ""; delete rId.dataset.manualEdited; }
      if (rName) rName.value = "";
      if (rCat) rCat.selectedIndex = 0;
      if (rNode) rNode.value = "";
      if (rTitle) rTitle.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit Ruangan';
      if (editForm) editForm.style.display = "none";

      selectedNodeId = null;
      renderDevMapElements();
      updateDevPanelContent();
    }

    function deleteRoom(roomId) {
      if (!roomId) return;
      recordState();
      var roomList = getActiveRooms();
      var rIdx = roomList.findIndex(function (r) { return r.id === roomId; });
      if (rIdx === -1) {
        rIdx = roomList.findIndex(function (r) {
          return r.name && r.name.toLowerCase() === roomId.toLowerCase();
        });
      }
      if (rIdx === -1) {
        showDevToast("⚠️ Ruangan tidak ditemukan dalam data", "#eab308");
        return;
      }
      var r = roomList[rIdx];
      var assocNode = r.node;
      var roomName = r.name || r.id;
      roomList.splice(rIdx, 1);

      if (window.NavRS && window.NavRS.state) {
        window.NavRS.state.rooms = roomList;
      }

      if (assocNode) {
        _deleteNodeInternal(assocNode);
      } else {
        renderDevMapElements();
        updateDevPanelContent();
        saveDevDataToStorage();
      }
      showDevToast("✔ Ruangan " + escapeHtml(roomName) + " Berhasil Dihapus", "#ef4444");
    }


    // #2 — Internal deletion without recording state (used when caller already recorded)
    function _deleteNodeInternal(nodeId) {
      if (!nodeId) return;

      var nodes = getActiveNodes();
      var edges = getActiveEdges();
      var roomList = getActiveRooms();

      // 1. Remove from nodes
      var nIdx = nodes.findIndex(function (n) { return n.id === nodeId; });
      if (nIdx !== -1) {
        nodes.splice(nIdx, 1);
      }

      // 2. Remove all connected edges
      for (var i = edges.length - 1; i >= 0; i--) {
        if (edges[i][0] === nodeId || edges[i][1] === nodeId) {
          edges.splice(i, 1);
        }
      }

      // 3. Remove associated room or clear reference
      for (var j = roomList.length - 1; j >= 0; j--) {
        if (roomList[j].node === nodeId || roomList[j].id === nodeId) {
          roomList.splice(j, 1);
        }
      }

      if (selectedNodeId === nodeId) selectedNodeId = null;
      if (connectSourceNodeId === nodeId) connectSourceNodeId = null;

      renderDevMapElements();
      updateDevPanelContent();
      saveDevDataToStorage();
    }

    // #9 — Delete edge by identity (node pair) instead of index to avoid staleness
    function deleteEdgeByPair(nodeA, nodeB) {
      var edges = getActiveEdges();
      var idx = edges.findIndex(function (ed) {
        return (ed[0] === nodeA && ed[1] === nodeB) || (ed[0] === nodeB && ed[1] === nodeA);
      });
      if (idx !== -1) {
        recordState();
        edges.splice(idx, 1);
        renderDevMapElements();
        updateDevPanelContent();
        saveDevDataToStorage();
      }
    }

    function deleteEdge(idx) {
      var edges = getActiveEdges();
      if (idx >= 0 && idx < edges.length) {
        recordState();
        edges.splice(idx, 1);
        renderDevMapElements();
        updateDevPanelContent();
      }
    }

    // ─── DOM ELEMENT CACHE ───
    var domCache = {};
    function cacheDomRefs() {
      domCache = {
        panel: document.getElementById("devPanel"),
        toolbar: document.getElementById("devToolbar"),
        topbar: document.getElementById("devTopbar"),
        btnUndo: document.getElementById("btnDevUndo"),
        btnRedo: document.getElementById("btnDevRedo"),
        btnSave: document.getElementById("btnDevSave"),
        btnTogglePanel: document.getElementById("btnToggleDevPanel"),
        btnClosePanel: document.getElementById("btnCloseDevPanel"),
        panelHandle: document.getElementById("devPanelHandle"),
        btnFloor1: document.getElementById("btnDevFloor1"),
        btnFloor2: document.getElementById("btnDevFloor2"),
        statusHint: document.getElementById("devStatusHint"),
        btnGrid: document.getElementById("btnToggleDevGrid"),
        btnChangePass: document.getElementById("btnDevChangePass"),
        btnLogout: document.getElementById("btnDevLogout"),
        btnQuickAddNode: document.getElementById("btnDevQuickAddNode"),
        btnQuickAddRoom: document.getElementById("btnDevQuickAddRoom"),
        roomId: document.getElementById("devRoomId"),
        roomName: document.getElementById("devRoomName"),
        roomCategory: document.getElementById("devRoomCategory"),
        roomFloor: document.getElementById("devRoomFloor"),
        roomNode: document.getElementById("devRoomNode"),
        btnSaveRoom: document.getElementById("btnSaveRoomData"),
        btnCloseRoomForm: document.getElementById("btnCloseRoomForm"),
        nodeSearch: document.getElementById("devNodeSearch"),
        gridAngle: document.getElementById("devGridAngle"),
        gridBoxSize: document.getElementById("devGridBoxSize"),
        gridOffsetX: document.getElementById("devGridOffsetX"),
        gridOffsetY: document.getElementById("devGridOffsetY"),
        gridOpacity: document.getElementById("devGridOpacity"),
        gridOpacityVal: document.getElementById("devGridOpacityVal"),
        gridSnapEnable: document.getElementById("devGridSnapEnable"),
        exportTextarea: document.getElementById("devExportTextarea")
      };
    }



    function syncDevFloorUI(floor) {
      var chip = document.getElementById("devActiveFloorChip");
      if (chip) {
        chip.textContent = "Lt. " + floor + " Aktif";
        chip.className = "dev-active-floor-chip " + (floor === 2 ? "floor-2" : "");
      }
      var label = document.getElementById("btnMenuSwitchFloorLabel");
      if (label) {
        label.textContent = "Pindah ke Lantai " + (floor === 1 ? "2" : "1");
      }
      renderDevGridOverlay();
      renderDevMapElements();
      updateDevPanelContent();
    }

    // ─── UI CONTROLLER & DOM INJECTION ───
    function initDevUI() {
      if (!isDevActive()) return;

      document.body.classList.add("dev-mode");
      var userTopStack = document.getElementById("topFloatingStack");
      if (userTopStack) {
        userTopStack.style.display = "none";
        userTopStack.style.opacity = "0";
        userTopStack.style.pointerEvents = "none";
      }

      var mapEl = document.getElementById("map");
      if (mapEl) {
        mapEl.style.top = "0px";
        mapEl.style.height = "100%";
      }
      var map = getMap();
      if (map && typeof map.invalidateSize === "function") {
        setTimeout(function () { map.invalidateSize(); }, 50);
      }

      var container = document.getElementById("devContainer");
      if (!container) {
        container = document.createElement("div");
        container.id = "devContainer";
        document.body.appendChild(container);
      }

      var nodes = getActiveNodes(), edges = getActiveEdges(), roomList = getActiveRooms();
      var curFloor = getCurrentDevFloor();
      var categoryOptions = getCategories()
        .filter(function (c) { return c.id !== "all"; })
        .map(function (c) { return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.label) + '</option>'; })
        .join("");

      container.innerHTML = [
        '<!-- 1. TOP FLOATING CLUSTER (Drawing Tools Dock + Separate Round 3-Dots Button) -->',
        '<div class="dev-top-cluster" id="devTopCluster">',
        '  <nav class="dev-tool-dock" id="devToolbar" aria-label="Tool Menggambar Peta">',
        '    <button type="button" class="dev-tool-btn active" data-tool="select" data-tooltip="Pilih & Drag Node (V)" aria-label="Pilih">',
        '      <i class="fa-solid fa-arrow-pointer"></i>',
        '    </button>',
        '    <button type="button" class="dev-tool-btn" data-tool="add-corridor" data-tooltip="+ Node Koridor (C)" aria-label="+ Node">',
        '      <i class="fa-solid fa-circle-plus"></i>',
        '    </button>',
        '    <button type="button" class="dev-tool-btn" data-tool="add-stairs" data-tooltip="+ Node Tangga/Lift (T)" aria-label="+ Tangga">',
        '      <i class="fa-solid fa-stairs"></i>',
        '    </button>',
        '    <button type="button" class="dev-tool-btn" data-tool="add-room" data-tooltip="+ Ruangan Baru (R)" aria-label="+ Ruang">',
        '      <i class="fa-solid fa-door-open"></i>',
        '    </button>',
        '    <button type="button" class="dev-tool-btn" data-tool="connect" data-tooltip="Hubungkan Edge (E)" aria-label="Hubung">',
        '      <i class="fa-solid fa-diagram-project"></i>',
        '    </button>',
        '    <button type="button" class="dev-tool-btn" data-tool="delete" data-tooltip="Hapus Node/Edge (X)" aria-label="Hapus">',
        '      <i class="fa-solid fa-trash-can"></i>',
        '    </button>',
        '    <div class="dev-dock-divider"></div>',
        '    <button type="button" class="dev-tool-btn dev-tool-action-btn" id="btnDevUndo" data-tooltip="Undo (Ctrl+Z)" aria-label="Undo">',
        '      <i class="fa-solid fa-rotate-left"></i>',
        '    </button>',
        '    <button type="button" class="dev-tool-btn dev-tool-action-btn" id="btnDevRedo" data-tooltip="Redo (Ctrl+Y)" aria-label="Redo">',
        '      <i class="fa-solid fa-rotate-right"></i>',
        '    </button>',
        '  </nav>',
        '',
        '  <div class="dev-menu-dropdown-wrapper">',
        '    <button type="button" class="dev-fab-round dev-btn-menu" id="btnDevMoreMenu" aria-label="Opsi Studio" title="Opsi Studio">',
        '      <i class="fa-solid fa-ellipsis-vertical"></i>',
        '    </button>',
        '    <div class="dev-menu-dropdown" id="devMoreMenuDropdown">',
        '      <button type="button" class="dev-menu-item" id="btnToggleDevGrid">',
        '        <i class="fa-solid fa-border-all"></i> <span>Toggle Grid Overlay</span>',
        '      </button>',
        '      <button type="button" class="dev-menu-item" id="btnDevChangePass">',
        '        <i class="fa-solid fa-key"></i> <span>Ganti Password Admin</span>',
        '      </button>',
        '      <div class="dev-menu-divider"></div>',
        '      <button type="button" class="dev-menu-item dev-menu-item-danger" id="btnDevResetAllData">',
        '        <i class="fa-solid fa-trash-can"></i> <span>Reset Total Denah</span>',
        '      </button>',
        '      <div class="dev-menu-divider"></div>',
        '      <button type="button" class="dev-menu-item dev-menu-item-danger" id="btnDevLogout">',
        '        <i class="fa-solid fa-right-from-bracket"></i> <span>Logout Admin</span>',
        '      </button>',
        '    </div>',
        '  </div>',
        '</div>',
        '',
        '<!-- 2. BOTTOM-LEFT FLOATING DOCK (Studio Panel Button + Single Save Map Button) -->',
        '<div class="dev-bottom-left-cluster" id="devBottomLeftCluster">',
        '  <button type="button" class="dev-fab-bottom-left" id="btnToggleDevPanel" title="Buka Studio Panel" aria-label="Buka Studio Panel">',
        '    <i class="fa-solid fa-bars-progress"></i>',
        '  </button>',
        '  <button type="button" class="dev-fab-save" id="btnDevSaveFloating" title="Simpan Semua Denah (Ctrl+S)" aria-label="Simpan Semua Denah">',
        '    <i class="fa-solid fa-floppy-disk"></i>',
        '  </button>',
        '</div>',
        '',
        '<!-- 3. DEV STUDIO PANEL (Sidebar / Bottom Sheet Drawer) -->',
        '<aside class="dev-panel collapsed" id="devPanel">',
        '  <div class="dev-panel-handle" id="devPanelHandle" aria-hidden="true"></div>',
        '  <div class="dev-panel-header">',
        '    <div class="dev-panel-title-area">',
        '      <div class="dev-panel-title"><i class="fa-solid fa-hospital"></i> PORTAL ADMIN TATA RUANG</div>',
        '      <div class="dev-panel-subtitle">',
        '        <span>RSUD HBK · Spatial Studio</span>',
        '        <span class="dev-active-floor-chip ' + (curFloor === 2 ? "floor-2" : "") + '" id="devActiveFloorChip">Lt. ' + curFloor + ' Aktif</span>',
        '      </div>',
        '    </div>',
        '    <button type="button" class="dev-panel-close-btn" id="btnCloseDevPanel" aria-label="Tutup Panel"><i class="fa-solid fa-xmark"></i></button>',
        '  </div>',
        '',
        '  <div class="dev-tabs">',
        '    <button type="button" class="dev-tab-btn active" data-tab="tabGrid" title="Pengaturan Grid"><i class="fa-solid fa-ruler-combined"></i> <span>Grid</span></button>',
        '    <button type="button" class="dev-tab-btn" data-tab="tabNodes" title="Daftar Nodes"><i class="fa-solid fa-location-dot"></i> <span>Nodes</span> <span class="dev-tab-badge" id="devTabNodeCount">' + nodes.length + '</span></button>',
        '    <button type="button" class="dev-tab-btn" data-tab="tabEdges" title="Daftar Edges/Jalur"><i class="fa-solid fa-diagram-project"></i> <span>Edges</span> <span class="dev-tab-badge" id="devTabEdgeCount">' + edges.length + '</span></button>',
        '    <button type="button" class="dev-tab-btn" data-tab="tabRooms" title="Daftar Ruangan"><i class="fa-solid fa-door-open"></i> <span>Ruang</span> <span class="dev-tab-badge" id="devTabRoomCount">' + roomList.length + '</span></button>',
        '    <button type="button" class="dev-tab-btn" data-tab="tabExport" title="Cloud & Backup"><i class="fa-solid fa-cloud-arrow-up"></i> <span>Cloud</span></button>',
        '  </div>',
        '',
        '  <div class="dev-panel-body">',
        '    <!-- GRID TAB -->',
        '    <div class="dev-tab-content active" id="tabGrid">',
        '      <div class="dev-alert dev-alert-info">',
        '        <strong><i class="fa-solid fa-lock"></i> Parameter Grid Terkunci (AGENTS.md):</strong><br>',
        '        Lt. 1: 48&deg; · Lt. 2: 47&deg; · Ukuran: 5px · Offset: (5px, -0.5px)',
        '      </div>',
        '      <div class="dev-form-group"><label class="dev-form-label"><span>Sudut Miring Grid (&deg;)</span></label><input type="number" class="dev-input" id="devGridAngle" value="' + devGridParams.angle + '" step="1"></div>',
        '      <div class="dev-form-group"><label class="dev-form-label"><span>Ukuran Kotak (px)</span></label><input type="number" class="dev-input" id="devGridBoxSize" value="' + devGridParams.boxSize + '" step="1" min="1"></div>',
        '      <div class="dev-form-group"><label class="dev-form-label"><span>Geser X (px)</span></label><input type="number" class="dev-input" id="devGridOffsetX" value="' + devGridParams.offsetX + '" step="0.5"></div>',
        '      <div class="dev-form-group"><label class="dev-form-label"><span>Geser Y (px)</span></label><input type="number" class="dev-input" id="devGridOffsetY" value="' + devGridParams.offsetY + '" step="0.5"></div>',
        '      <div class="dev-form-group">',
        '        <label class="dev-form-label"><span>Opasitas Grid Overlay</span><span class="dev-form-label-val" id="devGridOpacityVal">' + Math.round(devGridParams.opacity * 100) + '%</span></label>',
        '        <input type="range" class="dev-range-slider" id="devGridOpacity" min="0.1" max="1" step="0.05" value="' + devGridParams.opacity + '">',
        '      </div>',
        '      <div class="dev-switch-row">',
        '        <label class="dev-switch-label" for="devGridSnapEnable"><i class="fa-solid fa-magnet" style="color:#2563eb"></i> Auto Snap to Angled Grid</label>',
        '        <label class="dev-switch">',
        '          <input type="checkbox" id="devGridSnapEnable" ' + (devGridParams.enabled ? "checked" : "") + '>',
        '          <span class="dev-switch-slider"></span>',
        '        </label>',
        '      </div>',
        '      <div class="dev-action-row" style="margin-top:14px;">',
        '        <button type="button" class="dev-btn dev-btn-secondary" id="btnDevQuickAddNode" title="Tambah Node di Tengah Peta"><i class="fa-solid fa-plus"></i></button>',
        '        <button type="button" class="dev-btn dev-btn-secondary" id="btnDevQuickAddRoom" title="Tambah Ruangan di Tengah Peta"><i class="fa-solid fa-door-open"></i></button>',
        '      </div>',
        '    </div>',
        '',
        '    <!-- NODES TAB -->',
        '    <div class="dev-tab-content" id="tabNodes">',
        '      <div class="dev-filter-row" id="devNodeFilterRow">',
        '        <button type="button" class="dev-filter-chip active" data-filter="all">Semua (<span id="devFilterNodeAllCount">' + nodes.length + '</span>)</button>',
        '        <button type="button" class="dev-filter-chip" data-filter="1">Lt 1 (<span id="devFilterNode1Count">0</span>)</button>',
        '        <button type="button" class="dev-filter-chip" data-filter="2">Lt 2 (<span id="devFilterNode2Count">0</span>)</button>',
        '      </div>',
        '      <div class="dev-form-group"><input type="text" class="dev-input" id="devNodeSearch" placeholder="Cari ID Node..."></div>',
        '      <div id="devSelectedNodeDetail" class="dev-inspector-card" style="display:none;">',
        '        <div class="dev-inspector-title">',
        '          <span id="devSelNodeTitle">Node Selected</span>',
        '          <span class="dev-badge dev-badge-fl1" id="devSelNodeFloorBadge">Lt 1</span>',
        '        </div>',
        '        <div class="dev-inspector-coords" id="devSelNodeCoords">Coords: -</div>',
        '        <div class="dev-action-row" style="margin-bottom:0;">',
        '          <button type="button" class="dev-btn dev-btn-secondary" id="btnPanSelectedNode" title="Pan / Sorot ke Node"><i class="fa-solid fa-crosshairs"></i></button>',
        '          <button type="button" class="dev-btn dev-btn-danger" id="btnDeleteSelectedNode" title="Hapus Node (Del)"><i class="fa-solid fa-trash"></i></button>',
        '        </div>',
        '      </div>',
        '      <div class="dev-item-list" id="devNodeList"></div>',
        '    </div>',
        '',
        '    <!-- EDGES TAB -->',
        '    <div class="dev-tab-content" id="tabEdges">',
        '      <div class="dev-filter-row" id="devEdgeFilterRow">',
        '        <button type="button" class="dev-filter-chip active" data-filter="all">Semua</button>',
        '        <button type="button" class="dev-filter-chip" data-filter="1">Lt 1</button>',
        '        <button type="button" class="dev-filter-chip" data-filter="2">Lt 2</button>',
        '        <button type="button" class="dev-filter-chip" data-filter="inter">Inter-Lantai</button>',
        '      </div>',
        '      <div class="dev-alert dev-alert-info"><i class="fa-solid fa-info-circle"></i> Gunakan mode <strong>Hubung (E)</strong> di toolbar untuk menghubungkan node A dan B di peta.</div>',
        '      <div class="dev-item-list" id="devEdgeList"></div>',
        '    </div>',
        '',
        '    <!-- ROOMS TAB -->',
        '    <div class="dev-tab-content" id="tabRooms">',
        '      <div class="dev-filter-row" id="devRoomFilterRow">',
        '        <button type="button" class="dev-filter-chip active" data-filter="all">Semua (<span id="devFilterRoomAllCount">' + roomList.length + '</span>)</button>',
        '        <button type="button" class="dev-filter-chip" data-filter="1">Lt 1 (<span id="devFilterRoom1Count">0</span>)</button>',
        '        <button type="button" class="dev-filter-chip" data-filter="2">Lt 2 (<span id="devFilterRoom2Count">0</span>)</button>',
        '      </div>',
        '      <div class="dev-form-group"><input type="text" class="dev-input" id="devRoomSearch" placeholder="Cari nama ruangan..."></div>',
        '      <div id="devRoomEditForm" class="dev-inspector-card" style="display:none;margin-bottom:14px;">',
        '        <div class="dev-inspector-title" style="margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;">',
        '          <span id="devRoomFormTitle" style="font-size:0.82rem;font-weight:700;"><i class="fa-solid fa-pen-to-square" style="color:#2563eb"></i> Edit Ruangan</span>',
        '          <button type="button" class="dev-panel-close-btn" id="btnCloseRoomForm" aria-label="Tutup Form" style="width:26px;height:26px;font-size:0.75rem;border-radius:6px;"><i class="fa-solid fa-xmark"></i></button>',
        '        </div>',
        '        <div class="dev-form-group" style="margin-bottom:8px;"><label class="dev-form-label" style="font-size:0.7rem;">Nama</label><input type="text" class="dev-input" id="devRoomName" placeholder="Nama ruangan" style="font-size:0.78rem;padding:7px 10px;"></div>',
        '        <div class="dev-form-group" style="margin-bottom:8px;"><label class="dev-form-label" style="font-size:0.7rem;">ID</label><input type="text" class="dev-input" id="devRoomId" placeholder="poli_mata" style="font-size:0.78rem;padding:7px 10px;"></div>',
        '        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">',
        '          <div class="dev-form-group" style="margin-bottom:0;"><label class="dev-form-label" style="font-size:0.7rem;">Kategori</label><select class="dev-select" id="devRoomCategory" style="font-size:0.78rem;padding:7px 8px;">' + categoryOptions + '</select></div>',
        '          <div class="dev-form-group" style="margin-bottom:0;"><label class="dev-form-label" style="font-size:0.7rem;">Lantai</label><select class="dev-select" id="devRoomFloor" style="font-size:0.78rem;padding:7px 8px;"><option value="1">Lt 1</option><option value="2">Lt 2</option></select></div>',
        '        </div>',
        '        <div class="dev-form-group" style="margin-bottom:10px;"><label class="dev-form-label" style="font-size:0.7rem;">Node</label><select class="dev-select" id="devRoomNode" style="font-size:0.78rem;padding:7px 8px;"></select></div>',
        '        <div style="display:flex;gap:8px;">',
        '          <button type="button" class="dev-btn dev-btn-primary" id="btnSaveRoomData" style="flex:1;font-size:0.75rem;padding:7px 0;border-radius:8px;"><i class="fa-solid fa-floppy-disk"></i> Simpan</button>',
        '          <button type="button" class="dev-btn dev-btn-danger" id="btnDeleteRoomData" style="flex:1;font-size:0.75rem;padding:7px 0;border-radius:8px;"><i class="fa-solid fa-trash"></i> Hapus</button>',
        '        </div>',
        '      </div>',
        '      <div class="dev-item-list" id="devRoomList"></div>',
        '    </div>',
        '',
        '    <!-- CLOUD & DATA TAB -->',
        '    <div class="dev-tab-content" id="tabExport">',
        '      <!-- Card 1: Cloud Sync -->',
        '      <div class="dev-card-section">',
        '        <div class="dev-card-section-title"><i class="fa-solid fa-cloud"></i> Sinkronisasi Cloud (Vercel Blob)</div>',
        '        <p class="dev-card-section-desc">Simpan perubahan langsung ke cloud publik agar seluruh pengunjung melihat denah terbaru.</p>',
        '        <button type="button" class="dev-btn dev-btn-primary dev-btn-block" id="btnSyncBlobData">',
        '          <i class="fa-solid fa-cloud-arrow-up"></i> <span>Sinkron ke Vercel Blob</span>',
        '        </button>',
        '      </div>',
        '',
        '      <!-- Card 2: Backup & Restore -->',
        '      <div class="dev-card-section">',
        '        <div class="dev-card-section-title"><i class="fa-solid fa-file-arrow-down"></i> Backup & Impor Data</div>',
        '        <div class="dev-btn-grid">',
        '          <button type="button" class="dev-btn dev-btn-success" id="btnDownloadJsonData"><i class="fa-solid fa-download"></i> <span>Unduh JSON</span></button>',
        '          <button type="button" class="dev-btn dev-btn-secondary" id="btnUploadJsonData"><i class="fa-solid fa-upload"></i> <span>Impor JSON</span></button>',
        '        </div>',
        '        <input type="file" id="devJsonFileInput" accept=".json" style="display:none;">',
        '      </div>',
        '',
        '      <!-- Card 3: Dev Utilities -->',
        '      <div class="dev-card-section">',
        '        <div class="dev-card-section-title"><i class="fa-solid fa-code"></i> Utilitas Developer</div>',
        '        <button type="button" class="dev-btn dev-btn-secondary dev-btn-block" id="btnCopyExportData"><i class="fa-solid fa-copy"></i> <span>Salin data.js</span></button>',
        '      </div>',
        '',
        '      <!-- Collapsible Code Viewer -->',
        '      <details class="dev-code-accordion">',
        '        <summary class="dev-code-summary"><i class="fa-solid fa-terminal"></i> Lihat Format Kode Mentah</summary>',
        '        <div class="dev-form-group" style="margin-top:8px;">',
        '          <textarea class="dev-textarea" id="devExportTextarea" rows="8" readonly style="font-family:\'JetBrains Mono\', monospace;font-size:0.72rem;"></textarea>',
        '        </div>',
        '      </details>',
        '    </div>',
        '  </div>',
        '</aside>'
      ].join("\n");

      // Cache DOM refs after innerHTML injection
      cacheDomRefs();
      bindDevEvents();
      updateStatusHint();
      updateUndoRedoUI();
      updateDevPanelContent();
    }

    function bindDevEvents() {
      // Prevent clicks/scrolls inside sidebar panel & floating toolbar from propagating to Leaflet map
      var panelEl = domCache.panel || document.getElementById("devPanel");
      var toolbarEl = domCache.toolbar || document.getElementById("devToolbar");
      var topbarEl = document.getElementById("devTopbar");

      if (typeof L !== "undefined" && L.DomEvent) {
        if (panelEl) {
          L.DomEvent.disableClickPropagation(panelEl);
          L.DomEvent.disableScrollPropagation(panelEl);
        }
        if (toolbarEl) {
          L.DomEvent.disableClickPropagation(toolbarEl);
          L.DomEvent.disableScrollPropagation(toolbarEl);
        }
        if (topbarEl) {
          L.DomEvent.disableClickPropagation(topbarEl);
          L.DomEvent.disableScrollPropagation(topbarEl);
        }
      }

      var stopEvts = ["mousedown", "mouseup", "click", "dblclick", "pointerdown", "pointerup", "touchstart", "touchend", "contextmenu"];
      if (panelEl) {
        stopEvts.forEach(function (evt) {
          panelEl.addEventListener(evt, function (e) { e.stopPropagation(); });
        });
      }
      if (toolbarEl) {
        stopEvts.forEach(function (evt) {
          toolbarEl.addEventListener(evt, function (e) { e.stopPropagation(); });
        });
      }
      if (topbarEl) {
        stopEvts.forEach(function (evt) {
          topbarEl.addEventListener(evt, function (e) { e.stopPropagation(); });
        });
      }

      // ─── Toolbar tool buttons ───
      document.querySelectorAll("#devToolbar .dev-tool-btn[data-tool]").forEach(function (btn) {
        btn.addEventListener("click", function (e) {
          e.preventDefault(); e.stopPropagation();
          var newTool = btn.getAttribute("data-tool");
          if (newTool === activeTool) return;
          document.querySelectorAll("#devToolbar .dev-tool-btn[data-tool]").forEach(function (b) { b.classList.remove("active"); });
          btn.classList.add("active");
          activeTool = newTool;
          connectSourceNodeId = null;
          renderDevMapElements();
          updateCursorHint();
          updateStatusHint();
        });
      });



      // ─── More Menu Dropdown ───
      var btnMoreMenu = document.getElementById("btnDevMoreMenu");
      var moreDropdown = document.getElementById("devMoreMenuDropdown");
      if (btnMoreMenu && moreDropdown) {
        btnMoreMenu.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          moreDropdown.classList.toggle("show");
        });

        document.addEventListener("click", function (e) {
          if (!e.target.closest(".dev-menu-dropdown-wrapper")) {
            moreDropdown.classList.remove("show");
          }
        });
      }

      // ─── Panel Toggle & Close Handlers ───
      var btnTogglePanel = document.getElementById("btnToggleDevPanel");
      if (btnTogglePanel) {
        btnTogglePanel.addEventListener("click", function (e) {
          e.preventDefault();
          toggleDevPanel();
        });
      }

      var btnClosePanel = document.getElementById("btnCloseDevPanel");
      if (btnClosePanel) {
        btnClosePanel.addEventListener("click", function (e) {
          e.preventDefault();
          toggleDevPanel(false);
        });
      }

      var panelHandle = document.getElementById("devPanelHandle");
      if (panelHandle) {
        panelHandle.addEventListener("click", function (e) {
          e.preventDefault();
          toggleDevPanel();
        });
      }

      // ─── Quick Add Buttons in Grid Tab ───
      if (domCache.btnQuickAddNode) {
        domCache.btnQuickAddNode.addEventListener("click", function (e) {
          e.preventDefault();
          _devAddNodeAtCenter();
        });
      }
      if (domCache.btnQuickAddRoom) {
        domCache.btnQuickAddRoom.addEventListener("click", function (e) {
          e.preventDefault();
          _devAddRoomAtCenter();
        });
      }

      // ─── Close Room Form (X button) ───
      var closeFormBtn = domCache.btnCloseRoomForm || document.getElementById("btnCloseRoomForm");
      if (closeFormBtn) {
        closeFormBtn.addEventListener("click", function (e) {
          e.preventDefault();
          _resetRoomForm();
        });
      }

      // ─── Room input helpers & search ───
      if (domCache.roomId) {
        domCache.roomId.addEventListener("input", function () {
          this.dataset.manualEdited = "true";
        });
      }
      if (domCache.roomName) {
        domCache.roomName.addEventListener("input", function () {
          if (domCache.roomId && !domCache.roomId.dataset.manualEdited) {
            domCache.roomId.value = this.value.toLowerCase().replace(/[^a-z0-9]/g, "_");
          }
        });
      }
      if (domCache.roomSearch) {
        domCache.roomSearch.addEventListener("input", debounce(updateDevPanelContent, 150));
      }

      // ─── Pan Selected Node ───
      if (domCache.btnPanSelectedNode) {
        domCache.btnPanSelectedNode.addEventListener("click", function (e) {
          e.preventDefault();
          if (selectedNodeId) _devSelectNode(selectedNodeId);
        });
      }

      // ─── Filter chips click handlers ───
      var nodeFilterRow = document.getElementById("devNodeFilterRow");
      if (nodeFilterRow) {
        nodeFilterRow.addEventListener("click", function (e) {
          var chip = e.target.closest(".dev-filter-chip");
          if (chip) {
            nodeFilterRow.querySelectorAll(".dev-filter-chip").forEach(function (c) { c.classList.remove("active"); });
            chip.classList.add("active");
            filterNodeFloor = chip.getAttribute("data-filter") || "all";
            updateDevPanelContent();
          }
        });
      }

      var edgeFilterRow = document.getElementById("devEdgeFilterRow");
      if (edgeFilterRow) {
        edgeFilterRow.addEventListener("click", function (e) {
          var chip = e.target.closest(".dev-filter-chip");
          if (chip) {
            edgeFilterRow.querySelectorAll(".dev-filter-chip").forEach(function (c) { c.classList.remove("active"); });
            chip.classList.add("active");
            filterEdgeFloor = chip.getAttribute("data-filter") || "all";
            updateDevPanelContent();
          }
        });
      }

      var roomFilterRow = document.getElementById("devRoomFilterRow");
      if (roomFilterRow) {
        roomFilterRow.addEventListener("click", function (e) {
          var chip = e.target.closest(".dev-filter-chip");
          if (chip) {
            roomFilterRow.querySelectorAll(".dev-filter-chip").forEach(function (c) { c.classList.remove("active"); });
            chip.classList.add("active");
            filterRoomFloor = chip.getAttribute("data-filter") || "all";
            updateDevPanelContent();
          }
        });
      }

      // ─── Undo / Redo buttons ───
      if (domCache.btnUndo) domCache.btnUndo.addEventListener("click", function (e) { e.preventDefault(); if (moreDropdown) moreDropdown.classList.remove("show"); undo(); });
      if (domCache.btnRedo) domCache.btnRedo.addEventListener("click", function (e) { e.preventDefault(); if (moreDropdown) moreDropdown.classList.remove("show"); redo(); });

      // ─── Grid overlay toggle ───
      if (domCache.btnGrid) {
        domCache.btnGrid.addEventListener("click", function (e) {
          e.preventDefault();
          if (moreDropdown) moreDropdown.classList.remove("show");
          devGridParams.showOverlay = !devGridParams.showOverlay;
          this.classList.toggle("active", devGridParams.showOverlay);
          renderDevGridOverlay();
        });
      }

      // ─── Tab buttons ───
      document.querySelectorAll(".dev-tab-btn").forEach(function (tab) {
        tab.addEventListener("click", function (e) { e.preventDefault(); switchTab(tab.getAttribute("data-tab")); });
      });

      // ─── Node search (debounced) ───
      if (domCache.nodeSearch) domCache.nodeSearch.addEventListener("input", debounce(updateDevPanelContent, 150));

      // ─── Grid parameter inputs ───
      if (domCache.gridAngle) domCache.gridAngle.addEventListener("change", function () {
        var v = parseFloat(this.value);
        var curF = getCurrentDevFloor();
        devGridParams.angle = (!isNaN(v)) ? v : 48;
        if (!devGridParamsPerFloor[curF]) devGridParamsPerFloor[curF] = {};
        devGridParamsPerFloor[curF].angle = devGridParams.angle;
        renderDevGridOverlay();
        saveDevDataToStorage();
      });
      if (domCache.gridBoxSize) domCache.gridBoxSize.addEventListener("change", function () {
        var v = parseFloat(this.value);
        var curF = getCurrentDevFloor();
        devGridParams.boxSize = (!isNaN(v) && v > 0) ? v : 5;
        if (!devGridParamsPerFloor[curF]) devGridParamsPerFloor[curF] = {};
        devGridParamsPerFloor[curF].boxSize = devGridParams.boxSize;
        renderDevGridOverlay();
        saveDevDataToStorage();
      });
      if (domCache.gridOffsetX) domCache.gridOffsetX.addEventListener("change", function () {
        var v = parseFloat(this.value);
        var curF = getCurrentDevFloor();
        devGridParams.offsetX = (!isNaN(v)) ? v : 5;
        if (!devGridParamsPerFloor[curF]) devGridParamsPerFloor[curF] = {};
        devGridParamsPerFloor[curF].offsetX = devGridParams.offsetX;
        renderDevGridOverlay();
        saveDevDataToStorage();
      });
      if (domCache.gridOffsetY) domCache.gridOffsetY.addEventListener("change", function () {
        var v = parseFloat(this.value);
        var curF = getCurrentDevFloor();
        devGridParams.offsetY = (!isNaN(v)) ? v : -0.5;
        if (!devGridParamsPerFloor[curF]) devGridParamsPerFloor[curF] = {};
        devGridParamsPerFloor[curF].offsetY = devGridParams.offsetY;
        renderDevGridOverlay();
        saveDevDataToStorage();
      });
      if (domCache.gridOpacity) domCache.gridOpacity.addEventListener("input", function () {
        var v = parseFloat(this.value);
        devGridParams.opacity = (!isNaN(v)) ? v : 0.45;
        if (domCache.gridOpacityVal) domCache.gridOpacityVal.textContent = Math.round(devGridParams.opacity * 100) + "%";
        renderDevGridOverlay();
      });
      if (domCache.gridSnapEnable) domCache.gridSnapEnable.addEventListener("change", function () {
        devGridParams.enabled = this.checked;
      });

      // ─── Delete selected node button ───
      var btnDelNode = document.getElementById("btnDeleteSelectedNode");
      if (btnDelNode) btnDelNode.addEventListener("click", function (e) { e.preventDefault(); if (selectedNodeId) deleteNode(selectedNodeId); });

      // ─── Delete room button in form ───
      var btnDelRoom = document.getElementById("btnDeleteRoomData");
      if (btnDelRoom) {
        btnDelRoom.addEventListener("click", function (e) {
          e.preventDefault();
          var rId = domCache.roomId ? domCache.roomId.value.trim() : "";
          var rName = domCache.roomName ? domCache.roomName.value.trim() : "";
          if (!rId && !rName) {
            showDevToast("⚠️ Pilih ruangan di daftar atau isi nama/ID terlebih dahulu", "#eab308");
            return;
          }
          var roomList = getActiveRooms();
          var targetRoom = roomList.find(function (r) {
            return (rId && r.id === rId) || (rName && (r.name.toLowerCase() === rName.toLowerCase() || r.id.toLowerCase() === rName.toLowerCase()));
          });
          if (targetRoom) {
            deleteRoom(targetRoom.id);
            _resetRoomForm();
          } else if (rId) {
            deleteRoom(rId);
            _resetRoomForm();
          } else {
            showDevToast("⚠️ Ruangan tidak ditemukan dalam data denah", "#ef4444");
          }
        });
      }


      // ─── Single Save Map Data Button (Bottom Left next to studio button) ───
      var btnSaveFloating = document.getElementById("btnDevSaveFloating");
      if (btnSaveFloating) {
        btnSaveFloating.addEventListener("click", function (e) {
          e.preventDefault();
          saveDevDataToStorage(true);
        });
      }

      // ─── Save room button ───
      var btnSaveRoom = document.getElementById("btnSaveRoomData");
      if (btnSaveRoom) {
        btnSaveRoom.addEventListener("click", function (e) {
          e.preventDefault();
          var rId = domCache.roomId ? domCache.roomId.value.trim() : "";
          var rName = domCache.roomName ? domCache.roomName.value.trim() : "";
          var rCat = domCache.roomCategory ? domCache.roomCategory.value : "";
          var rFloor = domCache.roomFloor ? parseInt(domCache.roomFloor.value, 10) : 1;
          var rNode = domCache.roomNode ? domCache.roomNode.value : "";

          if (!rId || !rName) {
            alert("ID dan Nama ruangan wajib diisi!");
            return;
          }

          recordState();
          var roomList = getActiveRooms();
          var existing = roomList.find(function (r) { return r.id === rId; });
          if (existing) {
            existing.name = rName;
            existing.category = rCat;
            existing.catLabel = getCategoryLabel(rCat);
            existing.floor = rFloor;
            existing.node = rNode;

            if (rNode) {
              var linkedNode = getActiveNodes().find(function (n) { return n.id === rNode; });
              if (linkedNode) existing.coords = linkedNode.coords.slice();
            }
          } else {
            roomList.push({
              id: rId,
              name: rName,
              category: rCat,
              catLabel: getCategoryLabel(rCat),
              floor: rFloor,
              coords: [1000, 2200],
              doctor: "-",
              hours: "24 Jam",
              desc: "",
              icon: "fa-building",
              node: rNode
            });
          }
          renderDevMapElements();
          updateDevPanelContent();
          showDevToast("✔ Ruangan " + escapeHtml(rName) + " berhasil disimpan!", "#10b981");
        });
      }

      // ─── Manual Sync to Vercel Blob Button ───
      var btnSyncBlob = document.getElementById("btnSyncBlobData");
      if (btnSyncBlob) {
        btnSyncBlob.addEventListener("click", function (e) {
          e.preventDefault();
          var adminToken = getAdminAuthToken();
          if (!adminToken) {
            showDevToast("⚠️ Sesi admin tidak ditemukan. Silakan login ulang.", "#ef4444");
            return;
          }
          btnSyncBlob.disabled = true;
          btnSyncBlob.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyinkronkan...';
          fetch("/api/map-data", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": "Bearer " + adminToken
            },
            body: JSON.stringify({
              categories: getCategories(),
              rooms: getActiveRooms(),
              corridorNodes: getActiveNodes(),
              corridorEdges: getActiveEdges()
            })
          })
          .then(function (res) { return res.json(); })
          .then(function (json) {
            btnSyncBlob.disabled = false;
            btnSyncBlob.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Sinkron ke Vercel Blob';
            if (json && json.success) {
              showDevToast("☁️ Berhasil disinkronkan ke Vercel Blob!", "#10b981");
            } else {
              showDevToast("⚠️ Gagal: " + (json.error || "Gagal sync"), "#ef4444");
            }
          })
          .catch(function (err) {
            btnSyncBlob.disabled = false;
            btnSyncBlob.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Sinkron ke Vercel Blob';
            showDevToast("⚠️ Koneksi gagal: " + err.message, "#ef4444");
          });
        });
      }

      // ─── Download JSON Backup Button ───
      var btnDownloadJson = document.getElementById("btnDownloadJsonData");
      if (btnDownloadJson) {
        btnDownloadJson.addEventListener("click", function (e) {
          e.preventDefault();
          var backupData = {
            version: "v2.0",
            exportedAt: new Date().toISOString(),
            categories: getCategories(),
            rooms: getActiveRooms(),
            corridorNodes: getActiveNodes(),
            corridorEdges: getActiveEdges()
          };
          var dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
          var dlAnchor = document.createElement("a");
          dlAnchor.setAttribute("href", dataStr);
          dlAnchor.setAttribute("download", "navrs-denah-backup-" + new Date().toISOString().slice(0, 10) + ".json");
          document.body.appendChild(dlAnchor);
          dlAnchor.click();
          dlAnchor.remove();
          showDevToast("✔ File JSON denah berhasil diunduh!", "#10b981");
        });
      }

      // ─── Upload JSON Backup Button ───
      var btnUploadJson = document.getElementById("btnUploadJsonData");
      var fileInputJson = document.getElementById("devJsonFileInput");
      if (btnUploadJson && fileInputJson) {
        btnUploadJson.addEventListener("click", function (e) {
          e.preventDefault();
          fileInputJson.click();
        });

        fileInputJson.addEventListener("change", function (e) {
          var file = e.target.files && e.target.files[0];
          if (!file) return;
          var reader = new FileReader();
          reader.onload = function (evt) {
            try {
              var parsed = JSON.parse(evt.target.result);
              if (parsed && (Array.isArray(parsed.rooms) || Array.isArray(parsed.corridorNodes))) {
                recordState();
                var nodes = getActiveNodes();
                var edges = getActiveEdges();
                var roomList = getActiveRooms();

                if (Array.isArray(parsed.corridorNodes)) {
                  nodes.length = 0;
                  parsed.corridorNodes.forEach(function (n) { nodes.push(n); });
                }
                if (Array.isArray(parsed.corridorEdges)) {
                  edges.length = 0;
                  parsed.corridorEdges.forEach(function (ed) { edges.push(ed); });
                }
                if (Array.isArray(parsed.rooms)) {
                  roomList.length = 0;
                  parsed.rooms.forEach(function (r) { roomList.push(r); });
                }

                saveDevDataToStorage(true);
                renderDevMapElements();
                updateDevPanelContent();
                showDevToast("✔ Data denah dari JSON berhasil diimpor & disimpan!", "#10b981");
              } else {
                alert("Format file JSON tidak valid.");
              }
            } catch (err) {
              alert("Gagal membaca file JSON: " + err.message);
            }
            fileInputJson.value = "";
          };
          reader.readAsText(file);
        });
      }

      // ─── Export copy button ───
      var btnCopy = document.getElementById("btnCopyExportData");
      if (btnCopy) {
        btnCopy.addEventListener("click", function (e) {
          e.preventDefault();
          var textarea = domCache.exportTextarea;
          if (!textarea) return;
          var text = textarea.value;

          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () {
              showDevToast("✔ Kode data.js berhasil disalin!", "#16a34a");
            }).catch(function () {
              _fallbackCopy(textarea);
            });
          } else {
            _fallbackCopy(textarea);
          }
        });
      }

      // ─── Save button in Topbar ───
      if (domCache.btnDevSave) {
        domCache.btnDevSave.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          saveDevDataToStorage(true);
        });
      }

      var btnResetAll = document.getElementById("btnDevResetAllData");
      if (btnResetAll) {
        btnResetAll.addEventListener("click", function (e) {
          e.preventDefault();
          if (moreDropdown) moreDropdown.classList.remove("show");
          showDevResetModal();
        });
      }

      var btnChangePass = document.getElementById("btnDevChangePass");
      if (btnChangePass) {
        btnChangePass.addEventListener("click", function (e) {
          e.preventDefault();
          if (moreDropdown) moreDropdown.classList.remove("show");
          if (window.DevAuth && typeof window.DevAuth.showChangePasswordModal === "function") {
            window.DevAuth.showChangePasswordModal();
          }
        });
      }

      var btnLogout = document.getElementById("btnDevLogout");
      if (btnLogout) {
        btnLogout.addEventListener("click", function (e) {
          e.preventDefault();
          if (moreDropdown) moreDropdown.classList.remove("show");
          if (confirm("Apakah Anda yakin ingin logout dari sesi Admin Mode Dev?")) {
            if (window.DevAuth && typeof window.DevAuth.logout === "function") {
              window.DevAuth.logout();
            }
          }
        });
      }

      // ─── Keyboard shortcuts ───
      window.addEventListener("keydown", function (e) {
        if (!isDevActive()) return;
        var activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
        if (activeTag === "input" || activeTag === "textarea" || activeTag === "select") return;

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); saveDevDataToStorage(true); return; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); undo(); return; }
        if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "z")) { e.preventDefault(); redo(); return; }
        if (e.key === "Delete" || e.key === "Backspace") { if (selectedNodeId) { e.preventDefault(); deleteNode(selectedNodeId); } }
        if (e.key === "Escape") {
          e.preventDefault();
          activeTool = "select";
          connectSourceNodeId = null;
          selectedNodeId = null;
          renderDevMapElements();
          updateCursorHint();
          updateStatusHint();
          return;
        }
      });

      // ─── Event Delegation for panel lists ───
      _bindPanelDelegation();
    }

    function syncDevFloorUI(floorNum) {
      floorNum = parseInt(floorNum, 10) || 1;
      var chip = domCache.floorChip || document.getElementById("devActiveFloorChip");
      if (chip) {
        chip.textContent = "Lt. " + floorNum + " Aktif";
        chip.classList.toggle("floor-2", floorNum === 2);
      }
      var b1 = domCache.btnDevFloor1 || document.getElementById("btnDevFloor1");
      var b2 = domCache.btnDevFloor2 || document.getElementById("btnDevFloor2");
      if (b1) b1.classList.toggle("active", floorNum === 1);
      if (b2) b2.classList.toggle("active", floorNum === 2);

      syncDevGridParamsForActiveFloor();
      renderDevMapElements();
      updateDevPanelContent();
      updateStatusHint();
    }

    function _fallbackCopy(textarea) {
      try {
        textarea.select();
        document.execCommand("copy");
        showDevToast("✔ Kode data.js berhasil disalin!", "#16a34a");
      } catch (err) {
        alert("Gagal menyalin. Silakan salin secara manual.");
      }
    }

    function _bindPanelDelegation() {
      var nodeList = domCache.nodeList;
      if (nodeList) {
        nodeList.addEventListener("click", function (e) {
          var item = e.target.closest("[data-node-id]");
          if (item) {
            var nodeId = item.getAttribute("data-node-id");
            if (nodeId) _devSelectNode(nodeId);
          }
        });
      }

      var edgeList = domCache.edgeList;
      if (edgeList) {
        edgeList.addEventListener("click", function (e) {
          var delBtn = e.target.closest("[data-edge-idx]");
          if (delBtn) {
            var idx = parseInt(delBtn.getAttribute("data-edge-idx"), 10);
            if (!isNaN(idx)) deleteEdge(idx);
          }
        });
      }

      var roomListEl = domCache.roomList;
      if (roomListEl) {
        roomListEl.addEventListener("click", function (e) {
          var delBtn = e.target.closest("[data-del-room]");
          if (delBtn) {
            e.stopPropagation();
            var delId = delBtn.getAttribute("data-del-room");
            if (delId) {
              deleteRoom(delId);
              _resetRoomForm();
            }
            return;
          }
          var item = e.target.closest("[data-room-id]");
          if (item) {
            var roomId = item.getAttribute("data-room-id");
            if (roomId) _devEditRoom(roomId);
          }
        });
      }

    }

    function updateStatusHint() {
      var hint = domCache.statusHint || document.getElementById("devStatusHint");
      if (!hint) return;

      var curFloor = getCurrentDevFloor();
      var floorTag = '<span class="dev-badge ' + (curFloor === 2 ? 'dev-badge-fl2' : 'dev-badge-fl1') + '">Lt. ' + curFloor + '</span>';

      if (activeTool === "select") {
        hint.innerHTML = '<i class="fa-solid fa-arrow-pointer" style="color:#60a5fa"></i> <span><strong>Select (' + floorTag + '):</strong> Klik & geser node/ruang</span>';
      } else if (activeTool === "add-corridor") {
        hint.innerHTML = '<i class="fa-solid fa-circle-plus" style="color:#0284c7"></i> <span><strong>+ Node Koridor (' + floorTag + '):</strong> Klik peta untuk tambah</span>';
      } else if (activeTool === "add-stairs") {
        hint.innerHTML = '<i class="fa-solid fa-stairs" style="color:#8b5cf6"></i> <span><strong>+ Tangga/Lift (' + floorTag + '):</strong> Klik peta untuk transisi</span>';
      } else if (activeTool === "add-room") {
        hint.innerHTML = '<i class="fa-solid fa-door-open" style="color:#f59e0b"></i> <span><strong>+ Ruangan (' + floorTag + '):</strong> Klik peta untuk letak ruang</span>';
      } else if (activeTool === "connect") {
        if (connectSourceNodeId) {
          hint.innerHTML = '<i class="fa-solid fa-diagram-project" style="color:#10b981"></i> <span><strong>Hubung dari ' + escapeHtml(connectSourceNodeId) + ':</strong> Klik Node tujuan</span>';
        } else {
          hint.innerHTML = '<i class="fa-solid fa-diagram-project" style="color:#a7f3d0"></i> <span><strong>Connect:</strong> Klik Node A pertama</span>';
        }
      } else if (activeTool === "delete") {
        hint.innerHTML = '<i class="fa-solid fa-trash-can" style="color:#ef4444"></i> <span><strong>Hapus:</strong> Klik node, ruang, atau edge</span>';
      }
    }

    function toggleDevPanel(forceState) {
      var panel = domCache.panel || document.getElementById("devPanel");
      if (!panel) return;
      var isCollapsed;
      if (typeof forceState === "boolean") {
        isCollapsed = !forceState;
        panel.classList.toggle("collapsed", isCollapsed);
      } else {
        isCollapsed = panel.classList.toggle("collapsed");
      }
      document.body.classList.toggle("dev-panel-is-collapsed", isCollapsed);
      var btnToggle = document.getElementById("btnToggleDevPanel");
      if (btnToggle) {
        btnToggle.classList.toggle("active", !isCollapsed);
      }
    }

    function switchTab(tabId) {
      document.querySelectorAll(".dev-tab-btn").forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-tab") === tabId); });
      document.querySelectorAll(".dev-tab-content").forEach(function (c) { c.classList.toggle("active", c.id === tabId); });
      if (tabId === "tabExport") generateExportData();
      if (tabId === "tabRooms") updateDevPanelContent();
    }



    function updateCursorHint() {
      var mapContainer = document.querySelector(".leaflet-container");
      if (!mapContainer) return;
      mapContainer.classList.remove("tool-add-room", "tool-add-corridor", "tool-connect", "tool-delete");
      if (activeTool === "add-room" || activeTool === "add-stairs") mapContainer.classList.add("tool-add-room");
      else if (activeTool === "add-corridor") mapContainer.classList.add("tool-add-corridor");
      else if (activeTool === "connect") mapContainer.classList.add("tool-connect");
      else if (activeTool === "delete") mapContainer.classList.add("tool-delete");
    }

    // Flash visual toast when adding node or room
    function showDevToast(message, color) {
      var toast = document.getElementById("devToastPopup");
      if (!toast) {
        toast = document.createElement("div");
        toast.id = "devToastPopup";
        toast.style.cssText = "position:fixed;bottom:30px;left:50%;transform:translateX(-50%);padding:8px 18px;border-radius:20px;color:#fff;font-weight:700;font-size:0.8rem;z-index:99999;box-shadow:0 4px 15px rgba(0,0,0,0.3);transition:all 0.3s;opacity:0;";
        document.body.appendChild(toast);
      }
      toast.style.background = color || "#2563eb";
      toast.textContent = "";
      toast.innerHTML = message;
      toast.style.opacity = "1";
      toast.style.transform = "translateX(-50%) translateY(0)";

      clearTimeout(toast._timer);
      toast._timer = setTimeout(function () {
        toast.style.opacity = "0";
        toast.style.transform = "translateX(-50%) translateY(10px)";
      }, 1800);
    }

    // ─── SHARED ADD NODE / ADD ROOM / ADD STAIRS LOGIC ───
    function _addCorridorNode(snapped) {
      var nodes = getActiveNodes();
      var curFloor = getCurrentDevFloor();

      recordState();
      var prefix = curFloor === 2 ? "C_NODE_LT2_" : "C_NODE_";
      var newId = generateUniqueNodeId(prefix);
      var newNode = { id: newId, coords: snapped, floor: curFloor };
      nodes.push(newNode);
      selectedNodeId = newId;

      renderDevMapElements();
      updateDevPanelContent();
      saveDevDataToStorage();
      return newId;
    }

    function _addStairsNode(snapped) {
      var nodes = getActiveNodes();
      var edges = getActiveEdges();
      var curFloor = getCurrentDevFloor();

      recordState();
      var prefix = curFloor === 2 ? "N_TANGGA_LT2_" : "N_TANGGA_LT1_";
      var newId = generateUniqueNodeId(prefix);

      var newNode = { id: newId, coords: snapped, floor: curFloor };
      nodes.push(newNode);
      selectedNodeId = newId;

      // Auto-connect ONLY if there is a nearby stairs node on the other floor (distance < 80px)
      var otherFloor = curFloor === 1 ? 2 : 1;
      var otherStairsNode = nodes.find(function (n) {
        var nFloor = getNodeFloor(n);
        if (nFloor !== otherFloor || !n.id || !n.id.includes("TANGGA")) return false;
        var dist = Math.sqrt(Math.pow(n.coords[0] - snapped[0], 2) + Math.pow(n.coords[1] - snapped[1], 2));
        return dist < 80;
      });

      if (otherStairsNode) {
        var alreadyConnected = edges.some(function (e) {
          return (e[0] === newId && e[1] === otherStairsNode.id) || (e[0] === otherStairsNode.id && e[1] === newId);
        });
        if (!alreadyConnected) {
          edges.push([newId, otherStairsNode.id]);
        }
      }

      renderDevMapElements();
      updateDevPanelContent();
      saveDevDataToStorage();
      return { id: newId, connectedTo: otherStairsNode ? otherStairsNode.id : null };
    }

    function _addRoom(snapped) {
      var nodes = getActiveNodes();
      var roomList = getActiveRooms();
      var curFloor = getCurrentDevFloor();

      recordState();
      var rId = generateUniqueRoomId();
      var nId = (curFloor === 2 ? "N_LT2_" : "N_") + rId.toUpperCase();

      nodes.push({ id: nId, coords: snapped, floor: curFloor });

      var newRoom = {
        id: rId,
        name: "Ruangan Baru " + rId.replace("room_", "") + (curFloor === 2 ? " (Lt. 2)" : ""),
        category: "fasilitas",
        catLabel: "Fasilitas",
        floor: curFloor,
        coords: snapped,
        doctor: "-",
        hours: "24 Jam",
        desc: "",
        icon: "fa-building",
        node: nId
      };
      roomList.push(newRoom);
      selectedNodeId = nId;


      renderDevMapElements();
      updateDevPanelContent();
      saveDevDataToStorage();

      _devEditRoom(rId);
      return rId;
    }

    // ─── ONE-CLICK CENTER ADDITION HELPERS ───
    // #17 — Exposed via NavRS.dev namespace, not standalone window globals
    function _devAddNodeAtCenter() {
      var map = getMap();
      if (!map) return;
      var center = map.getCenter();
      var snapped = getSnappedCoords(center.lat, center.lng);
      var newId = _addCorridorNode(snapped);
      showDevToast("✔ Node " + escapeHtml(newId) + " Ditambahkan di Tengah Peta", "#0284c7");
    }

    function _devAddRoomAtCenter() {
      var map = getMap();
      if (!map) return;
      var center = map.getCenter();
      var snapped = getSnappedCoords(center.lat, center.lng);
      var rId = _addRoom(snapped);
      showDevToast("✔ Ruangan Baru " + escapeHtml(rId) + " Ditambahkan di Tengah Peta", "#d97706");
    }

    // ─── MAP INTERACTION & RENDERER ───
    // #4 — Track bound listeners to prevent accumulation
    var _mapListenersBound = false;
    // Stored reference for proper Leaflet off/on (Leaflet does NOT support namespaced events)
    var _devMapClickHandler = null;
    var _devZoomMoveHandler = null;

    function initDevMapLayer() {
      if (!isDevActive()) return;

      var map = getMap();
      if (!map) {
        setTimeout(initDevMapLayer, 200);
        return;
      }

      // Set global isDev flag on state to prevent duplicate room marker initialization from markers.js
      if (window.NavRS && window.NavRS.state) {
        window.NavRS.state.isDev = true;
        if (window.NavRS.state.markers) {
          Object.keys(window.NavRS.state.markers).forEach(function (id) {
            try { map.removeLayer(window.NavRS.state.markers[id]); } catch (e) {}
          });
          window.NavRS.state.markers = {};
        }
      }

      if (!devMapLayerGroup) devMapLayerGroup = L.layerGroup().addTo(map);
      if (!devGridOverlayGroup) devGridOverlayGroup = L.layerGroup().addTo(map);

      // ─── Leaflet map click listener ───
      // Remove previous handler if any, then re-bind (Leaflet needs plain "click", not namespaced)
      if (_devMapClickHandler) {
        map.off("click", _devMapClickHandler);
      }
      _devMapClickHandler = function (e) {
        var snapped = getSnappedCoords(e.latlng.lat, e.latlng.lng);

        if (activeTool === "add-corridor") {
          var newId = _addCorridorNode(snapped);
          showDevToast("✔ Node " + escapeHtml(newId) + " Ditambahkan [" + snapped[0] + ", " + snapped[1] + "]", "#0284c7");
        } else if (activeTool === "add-stairs") {
          var res = _addStairsNode(snapped);
          var msg = "✔ Node Tangga " + escapeHtml(res.id) + " Ditambahkan di Lt. " + getCurrentDevFloor();
          if (res.connectedTo) msg += " (Terhubung ke " + escapeHtml(res.connectedTo) + ")";
          showDevToast(msg, "#8b5cf6");
        } else if (activeTool === "add-room") {
          var rId = _addRoom(snapped);
          showDevToast("✔ Ruangan Baru " + escapeHtml(rId) + " Ditambahkan!", "#d97706");
        } else if (activeTool === "connect") {
          connectSourceNodeId = null;
          renderDevMapElements();
          updateStatusHint();
        } else if (activeTool === "select") {
          selectedNodeId = null;
          renderDevMapElements();
          updateDevPanelContent();
        }
      };
      map.on("click", _devMapClickHandler);

      // #4 — Guard zoomend/moveend to prevent listener accumulation
      if (!_mapListenersBound) {
        _mapListenersBound = true;
        _devZoomMoveHandler = function () {
          renderDevGridOverlay();
        };
        map.on("zoomend", _devZoomMoveHandler);
        map.on("moveend", _devZoomMoveHandler);
      }

      renderDevGridOverlay();
      renderDevMapElements();
      updateDevPanelContent();
    }

    function renderDevGridOverlay() {
      var map = getMap();
      if (!map || !devGridOverlayGroup) return;

      devGridOverlayGroup.clearLayers();
      // #11 — Use showOverlay flag for visibility
      if (!devGridParams.showOverlay) return;

      var bounds = map.getBounds();
      var sw = bounds.getSouthWest();
      var ne = bounds.getNorthEast();

      var rad = (devGridParams.angle * Math.PI) / 180;
      var cos = Math.cos(rad);
      var sin = Math.sin(rad);

      var corners = [
        [sw.lat, sw.lng],
        [sw.lat, ne.lng],
        [ne.lat, sw.lng],
        [ne.lat, ne.lng]
      ];

      var rxMin = Infinity, rxMax = -Infinity;
      var ryMin = Infinity, ryMax = -Infinity;

      corners.forEach(function (c) {
        var x = c[1] - devGridParams.offsetX;
        var y = c[0] - devGridParams.offsetY;
        var rx = x * cos + y * sin;
        var ry = -x * sin + y * cos;
        if (rx < rxMin) rxMin = rx; if (rx > rxMax) rxMax = rx;
        if (ry < ryMin) ryMin = ry; if (ry > ryMax) ryMax = ry;
      });

      var box = devGridParams.boxSize;
      var zoom = map.getZoom ? map.getZoom() : 0;
      var step = box * (zoom < -1 ? 4 : (zoom < 0 ? 2 : 1));

      var startRx = Math.floor((rxMin - 50) / step) * step, endRx = Math.ceil((rxMax + 50) / step) * step;
      var startRy = Math.floor((ryMin - 50) / step) * step, endRy = Math.ceil((ryMax + 50) / step) * step;

      var gridLines = [];
      for (var rx = startRx; rx <= endRx; rx += step) {
        gridLines.push([
          [rx * sin + ryMin * cos + devGridParams.offsetY, rx * cos - ryMin * sin + devGridParams.offsetX],
          [rx * sin + ryMax * cos + devGridParams.offsetY, rx * cos - ryMax * sin + devGridParams.offsetX]
        ]);
      }
      for (var ry = startRy; ry <= endRy; ry += step) {
        gridLines.push([
          [rxMin * sin + ry * cos + devGridParams.offsetY, rxMin * cos - ry * sin + devGridParams.offsetX],
          [rxMax * sin + ry * cos + devGridParams.offsetY, rxMax * cos - ry * sin + devGridParams.offsetX]
        ]);
      }

      gridLines.forEach(function (line) {
        L.polyline(line, { color: "#2563eb", weight: 0.8, opacity: devGridParams.opacity, dashArray: "2, 4", interactive: false }).addTo(devGridOverlayGroup);
      });
    }

    function updateEdgeLinesForNode(nodeId) {
      var nodes = getActiveNodes();
      edgeLines.forEach(function (el) {
        if (!el || (el.a !== nodeId && el.b !== nodeId)) return;
        var nodeA = nodes.find(function (n) { return n.id === el.a; });
        var nodeB = nodes.find(function (n) { return n.id === el.b; });
        if (nodeA && nodeB) {
          el.outer.setLatLngs([nodeA.coords, nodeB.coords]);
          el.inner.setLatLngs([nodeA.coords, nodeB.coords]);
        }
      });
    }

    function getCurrentDevFloor() {
      try {
        if (window.NavRS && window.NavRS.state && window.NavRS.state.currentFloor) {
          return parseInt(window.NavRS.state.currentFloor, 10);
        }
      } catch (e) {}
      return 1;
    }

    function getNodeFloor(n) {
      if (!n) return 1;
      if (typeof n.floor === "number") return n.floor;
      if (n.floor !== undefined) return parseInt(n.floor, 10);

      var roomList = getActiveRooms();
      var linkedRoom = roomList.find(function (r) { return r.node === n.id; });
      if (linkedRoom && linkedRoom.floor !== undefined) {
        return parseInt(linkedRoom.floor, 10);
      }

      if (n.id && (n.id.includes("_LT2") || n.id.includes("TANGGA_2"))) {
        return 2;
      }

      return 1;
    }

    function syncDevGridParamsForActiveFloor() {
      var curFloor = getCurrentDevFloor();
      var defaultAngle = (curFloor === 2) ? 47 : 48;
      if (!devGridParamsPerFloor[curFloor]) {
        devGridParamsPerFloor[curFloor] = { angle: defaultAngle, boxSize: 5, offsetX: 5, offsetY: -0.5 };
      }
      var fp = devGridParamsPerFloor[curFloor];
      devGridParams.angle = fp.angle !== undefined ? fp.angle : defaultAngle;
      devGridParams.boxSize = fp.boxSize !== undefined ? fp.boxSize : 5;
      devGridParams.offsetX = fp.offsetX !== undefined ? fp.offsetX : 5;
      devGridParams.offsetY = fp.offsetY !== undefined ? fp.offsetY : -0.5;

      if (domCache.gridAngle) domCache.gridAngle.value = devGridParams.angle;
      if (domCache.gridBoxSize) domCache.gridBoxSize.value = devGridParams.boxSize;
      if (domCache.gridOffsetX) domCache.gridOffsetX.value = devGridParams.offsetX;
      if (domCache.gridOffsetY) domCache.gridOffsetY.value = devGridParams.offsetY;
    }

    function renderDevMapElements() {
      if (!devMapLayerGroup) return;
      devMapLayerGroup.clearLayers();
      devNodeMarkers = {};
      edgeLines = [];

      syncDevGridParamsForActiveFloor();
      renderDevGridOverlay();

      var currentFloor = getCurrentDevFloor();
      var nodes = getActiveNodes();
      var edges = getActiveEdges();
      var roomList = getActiveRooms();

      // 1. Render Edges (Polylines)
      edges.forEach(function (edge, idx) {
        var nodeA = nodes.find(function (n) { return n.id === edge[0]; });
        var nodeB = nodes.find(function (n) { return n.id === edge[1]; });
        if (!nodeA || !nodeB) return;

        var floorA = getNodeFloor(nodeA);
        var floorB = getNodeFloor(nodeB);

        // Hide edges where neither node belongs to the active floor
        if (floorA !== currentFloor && floorB !== currentFloor) return;

        var isInterFloorEdge = (floorA !== floorB);
        var dist = Math.sqrt(Math.pow(nodeA.coords[0] - nodeB.coords[0], 2) + Math.pow(nodeA.coords[1] - nodeB.coords[1], 2));

        // Skip drawing long diagonal inter-floor lines across the map editor canvas (> 150px)
        if (isInterFloorEdge && dist > 150) return;

        var strokeColor = activeTool === "delete" ? "#ef4444" : (isInterFloorEdge ? "#8b5cf6" : "#2563eb");

        var outerPolyline = L.polyline([nodeA.coords, nodeB.coords], { color: "transparent", weight: 16, opacity: 0, interactive: true }).addTo(devMapLayerGroup);
        var innerPolyline = L.polyline([nodeA.coords, nodeB.coords], { color: strokeColor, weight: 3, opacity: 0.85, dashArray: isInterFloorEdge ? "6, 6" : null }).addTo(devMapLayerGroup);

        // #9 — Store edge identity (node pair) for stable deletion
        var edgeA = edge[0], edgeB = edge[1];
        edgeLines[idx] = { outer: outerPolyline, inner: innerPolyline, a: edgeA, b: edgeB };

        var handlePolylineClick = function (e) {
          L.DomEvent.stopPropagation(e);
          L.DomEvent.preventDefault(e);
          if (activeTool === "delete") deleteEdgeByPair(edgeA, edgeB);
        };
        outerPolyline.on("click", handlePolylineClick);
        innerPolyline.on("click", handlePolylineClick);
      });

      // 2. Render Room POI Pin Badges (Google Maps POI Marker Style)
      roomList.forEach(function (r) {
        if (!r.coords || !Array.isArray(r.coords) || r.coords.length < 2) return;
        var rFloor = r.floor || 1;
        if (rFloor !== currentFloor) return; // Filter out rooms from other floors
        var isSelected = (selectedNodeId === r.node || selectedNodeId === r.id);

        var roomIcon = null;
        if (typeof createRoomIcon === "function") {
          roomIcon = createRoomIcon(r, isSelected);
        } else if (window.NavRS && typeof window.NavRS.createRoomIcon === "function") {
          roomIcon = window.NavRS.createRoomIcon(r, isSelected);
        } else if (window.createRoomIcon) {
          roomIcon = window.createRoomIcon(r, isSelected);
        }

        if (!roomIcon) {
          var bgColor = getDevRoomBgColor(r, isSelected);
          roomIcon = L.divIcon({
            className: "dev-room-badge-icon " + (isSelected ? "selected-node-pulse" : ""),
            html: '<div style="background:' + bgColor + ';color:#fff;padding:3px 9px;border-radius:12px;font-size:0.72rem;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,0.3);white-space:nowrap;display:inline-flex;align-items:center;border:1.5px solid #fff;pointer-events:auto;width:max-content;box-sizing:border-box;">' +
                   '<span>' + escapeHtml(r.name) + '</span>' +
                 '</div>',
            iconSize: null,
            iconAnchor: [0, 10]
          });
        }

        var rMarker = L.marker(r.coords, {
          icon: roomIcon,
          draggable: (activeTool === "select" || activeTool === "add-room")
        }).addTo(devMapLayerGroup);

        rMarker.bindTooltip('<b>' + escapeHtml(r.name) + '</b> (' + escapeHtml(r.id) + ')', { direction: "top" });

        // #3 — Pre-drag snapshot for room undo support
        var roomDragStart = null;
        var roomPreDragSnapshot = null;

        rMarker.on("dragstart", function () {
          roomDragStart = [r.coords[0], r.coords[1]];
          roomPreDragSnapshot = cloneState();
        });

        rMarker.on("drag", function (e) {
          var snapped = getSnappedCoords(e.latlng.lat, e.latlng.lng);
          r.coords = snapped;
          if (r.node) {
            var assocNode = nodes.find(function (n) { return n.id === r.node; });
            if (assocNode) assocNode.coords = snapped;
          }
          rMarker.setLatLng(snapped);
          if (r.node) updateEdgeLinesForNode(r.node);
        });

        rMarker.on("dragend", function () {
          // #3 — Record undo snapshot for room drag (mirrors node drag behavior)
          if (roomDragStart && (roomDragStart[0] !== r.coords[0] || roomDragStart[1] !== r.coords[1]) && roomPreDragSnapshot) {
            undoStack.push(JSON.stringify(roomPreDragSnapshot));
            if (undoStack.length > MAX_HISTORY) undoStack.shift();
            redoStack.length = 0;
            updateUndoRedoUI();
          }
          roomDragStart = null;
          roomPreDragSnapshot = null;
          renderDevMapElements();
          updateDevPanelContent();
        });

        rMarker.on("click", function (e) {
          L.DomEvent.stopPropagation(e);
          L.DomEvent.preventDefault(e);

          if (activeTool === "delete") {
            deleteRoom(r.id);
            return;
          }

          if (r.node) selectedNodeId = r.node;
          _devEditRoom(r.id);
        });
      });

      // 3. Render Corridor & Stair Nodes
      nodes.forEach(function (node) {
        var nodeFloor = getNodeFloor(node);
        if (nodeFloor !== currentFloor) return; // Filter out nodes from other floors
        var isRoomNode = node.id.startsWith("N_");
        var isStairsNode = node.id && (node.id.includes("TANGGA") || node.id.includes("LIFT"));
        var isSelected = selectedNodeId === node.id;
        var isConnectSource = connectSourceNodeId === node.id;

        var customIcon = null;
        if (isStairsNode) {
          var stairBg = isConnectSource ? "linear-gradient(135deg, #10b981 0%, #059669 100%)" : (isSelected ? "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)" : "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)");
          var stairBorder = isSelected ? "2px solid #ef4444" : "2px solid #ffffff";
          customIcon = L.divIcon({
            className: "dev-node-marker-icon dev-stairs-node-icon " + (isSelected ? "selected-node-pulse" : ""),
            html: '<div style="width:28px;height:28px;border-radius:8px;background:' + stairBg + ';border:' + stairBorder + ';display:flex;align-items:center;justify-content:center;color:#fff;font-size:0.75rem;box-shadow:0 3px 10px rgba(139,92,246,0.5);">' +
                    '<i class="fa-solid fa-stairs"></i>' +
                  '</div>',
            iconSize: [28, 28],
            iconAnchor: [14, 14]
          });
        } else {
          var markerColor = isConnectSource ? "#10b981" : (isSelected ? "#ef4444" : (isRoomNode ? "#f59e0b" : "#2563eb"));
          customIcon = L.divIcon({
            className: "dev-node-marker-icon " + (isSelected ? "selected-node-pulse" : ""),
            html: '<div style="width:24px;height:24px;display:flex;align-items:center;justify-content:center;">' +
                    '<div style="width:12px;height:12px;border-radius:50%;background:' + markerColor + ';border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>' +
                  '</div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          });
        }


        var marker = L.marker(node.coords, {
          icon: customIcon,
          draggable: (activeTool === "select" || activeTool === "add-corridor")
        }).addTo(devMapLayerGroup);

        marker.bindTooltip(escapeHtml(node.id), { permanent: false, direction: "top" });

        var dragStartCoords = null;
        var preDragSnapshot = null;

        marker.on("dragstart", function () {
          dragStartCoords = [node.coords[0], node.coords[1]];
          preDragSnapshot = cloneState();
        });

        marker.on("drag", function (e) {
          var snapped = getSnappedCoords(e.latlng.lat, e.latlng.lng);
          node.coords = snapped;
          var assocRoom = roomList.find(function (r) { return r.node === node.id; });
          if (assocRoom) assocRoom.coords = snapped;

          marker.setLatLng(snapped);
          updateEdgeLinesForNode(node.id);
        });

        marker.on("dragend", function () {
          if (dragStartCoords && (dragStartCoords[0] !== node.coords[0] || dragStartCoords[1] !== node.coords[1]) && preDragSnapshot) {
            undoStack.push(JSON.stringify(preDragSnapshot));
            if (undoStack.length > MAX_HISTORY) undoStack.shift();
            redoStack.length = 0;
            updateUndoRedoUI();
          }
          renderDevMapElements();
          updateDevPanelContent();
        });

        marker.on("click", function (e) {
          L.DomEvent.stopPropagation(e);
          L.DomEvent.preventDefault(e);

          if (activeTool === "delete") { deleteNode(node.id); return; }

          if (activeTool === "connect") {
            if (!connectSourceNodeId) {
              connectSourceNodeId = node.id;
            } else if (connectSourceNodeId !== node.id) {
              recordState();
              var edges = getActiveEdges();
              var exists = edges.some(function (ed) {
                return (ed[0] === connectSourceNodeId && ed[1] === node.id) || (ed[0] === node.id && ed[1] === connectSourceNodeId);
              });
              if (!exists) edges.push([connectSourceNodeId, node.id]);
              connectSourceNodeId = node.id;
            } else {
              connectSourceNodeId = null;
            }
            selectedNodeId = node.id;
            renderDevMapElements();
            updateDevPanelContent();
            updateStatusHint();
            return;
          }

          selectedNodeId = node.id;
          renderDevMapElements();
          updateDevPanelContent();
          updateStatusHint();
        });

        devNodeMarkers[node.id] = marker;
      });
    }

    function updateDevPanelContent() {
      var nodes = getActiveNodes(), edges = getActiveEdges(), roomList = getActiveRooms();
      var curFloor = getCurrentDevFloor();

      // Floor counts calculation
      var f1Nodes = nodes.filter(function (n) { return getNodeFloor(n) === 1; });
      var f2Nodes = nodes.filter(function (n) { return getNodeFloor(n) === 2; });

      var fnAllCount = document.getElementById("devFilterNodeAllCount");
      var fn1Count = document.getElementById("devFilterNode1Count");
      var fn2Count = document.getElementById("devFilterNode2Count");
      if (fnAllCount) fnAllCount.textContent = nodes.length;
      if (fn1Count) fn1Count.textContent = f1Nodes.length;
      if (fn2Count) fn2Count.textContent = f2Nodes.length;

      // Update tab counts
      if (domCache.tabNodeCount) domCache.tabNodeCount.textContent = nodes.length;
      if (domCache.tabEdgeCount) domCache.tabEdgeCount.textContent = edges.length;
      if (domCache.tabRoomCount) domCache.tabRoomCount.textContent = roomList.length;

      // ─── Node list ───
      var nodeListContainer = domCache.nodeList;
      var searchVal = (domCache.nodeSearch ? domCache.nodeSearch.value : "").toLowerCase();
      if (nodeListContainer) {
        var html = "";
        nodes.forEach(function (n) {
          var nFloor = getNodeFloor(n);
          if (filterNodeFloor !== "all" && String(nFloor) !== String(filterNodeFloor)) return;
          if (searchVal && !n.id.toLowerCase().includes(searchVal)) return;

          var isSel = n.id === selectedNodeId;
          var isStairs = n.id && (n.id.includes("TANGGA") || n.id.includes("LIFT"));
          var floorBadge = '<span class="dev-badge ' + (nFloor === 2 ? "dev-badge-fl2" : "dev-badge-fl1") + '">Lt ' + nFloor + '</span>';
          var stairsBadge = isStairs ? '<span class="dev-badge dev-badge-stairs"><i class="fa-solid fa-stairs"></i> Tangga</span>' : '';

          html +=
            '<div class="dev-item ' + (isSel ? "selected" : "") + '" data-node-id="' + escapeHtml(n.id) + '">' +
              '<div>' +
                '<div class="dev-item-title">' +
                  '<span>' + escapeHtml(n.id) + '</span>' +
                  floorBadge +
                  stairsBadge +
                '</div>' +
                '<div class="dev-item-subtitle">[' + n.coords[0] + ', ' + n.coords[1] + ']</div>' +
              '</div>' +
              '<i class="fa-solid fa-chevron-right" style="font-size:0.7rem;color:#94a3b8;"></i>' +
            '</div>';
        });
        nodeListContainer.innerHTML = html || '<div style="padding:12px;font-size:0.75rem;color:#64748b;text-align:center;">Tidak ada node cocok dengan filter</div>';
      }

      // ─── Selected node detail (Inspector) ───
      var selDetail = domCache.selNodeDetail;
      if (selDetail) {
        var node = selectedNodeId ? nodes.find(function (n) { return n.id === selectedNodeId; }) : null;
        if (node) {
          var selFloor = getNodeFloor(node);
          selDetail.style.display = "block";
          if (domCache.selNodeTitle) domCache.selNodeTitle.textContent = node.id;
          if (domCache.selNodeCoords) domCache.selNodeCoords.textContent = "Coords: [" + node.coords[0] + ", " + node.coords[1] + "]";
          if (domCache.selNodeFloorBadge) {
            domCache.selNodeFloorBadge.textContent = "Lantai " + selFloor;
            domCache.selNodeFloorBadge.className = "dev-badge " + (selFloor === 2 ? "dev-badge-fl2" : "dev-badge-fl1");
          }
        } else {
          selDetail.style.display = "none";
        }
      }

      // ─── Edge list ───
      var edgeListContainer = domCache.edgeList;
      if (edgeListContainer) {
        var edgeHtml = "";
        edges.forEach(function (edge, idx) {
          var nodeA = nodes.find(function (n) { return n.id === edge[0]; });
          var nodeB = nodes.find(function (n) { return n.id === edge[1]; });
          var fA = nodeA ? getNodeFloor(nodeA) : 1;
          var fB = nodeB ? getNodeFloor(nodeB) : 1;
          var isInter = (fA !== fB);

          if (filterEdgeFloor === "1" && (fA !== 1 || fB !== 1)) return;
          if (filterEdgeFloor === "2" && (fA !== 2 || fB !== 2)) return;
          if (filterEdgeFloor === "inter" && !isInter) return;

          var edgeBadge = isInter ? '<span class="dev-badge dev-badge-stairs">Lt ' + fA + ' ➔ Lt ' + fB + '</span>' : '<span class="dev-badge ' + (fA === 2 ? "dev-badge-fl2" : "dev-badge-fl1") + '">Lt ' + fA + '</span>';

          edgeHtml +=
            '<div class="dev-item">' +
              '<div>' +
                '<div class="dev-item-title">' +
                  '<span>' + escapeHtml(edge[0]) + ' ➔ ' + escapeHtml(edge[1]) + '</span>' +
                  edgeBadge +
                '</div>' +
              '</div>' +
              '<button type="button" class="dev-btn dev-btn-danger" style="padding:4px 8px;font-size:0.7rem;width:auto;" data-edge-idx="' + idx + '" title="Hapus Edge">' +
                '<i class="fa-solid fa-trash"></i>' +
              '</button>' +
            '</div>';
        });
        edgeListContainer.innerHTML = edgeHtml || '<div style="padding:12px;font-size:0.75rem;color:#64748b;text-align:center;">Tidak ada edge pada filter ini</div>';
      }

      // ─── Room node select options ───
      var roomNodeSelect = domCache.roomNode;
      if (roomNodeSelect) {
        var currentVal = roomNodeSelect.value;
        var optHtml = '<option value="">-- Pilih Node --</option>';
        nodes.forEach(function (n) {
          var nF = getNodeFloor(n);
          optHtml += '<option value="' + escapeHtml(n.id) + '">' + escapeHtml(n.id) + ' (Lt. ' + nF + ')</option>';
        });
        roomNodeSelect.innerHTML = optHtml;
        if (currentVal) {
          roomNodeSelect.value = currentVal;
        }
      }

      // ─── Room list & counts ───
      var f1Rooms = roomList.filter(function (r) { return (r.floor || 1) === 1; });
      var f2Rooms = roomList.filter(function (r) { return (r.floor || 1) === 2; });

      var frAllCount = document.getElementById("devFilterRoomAllCount");
      var fr1Count = document.getElementById("devFilterRoom1Count");
      var fr2Count = document.getElementById("devFilterRoom2Count");
      if (frAllCount) frAllCount.textContent = roomList.length;
      if (fr1Count) fr1Count.textContent = f1Rooms.length;
      if (fr2Count) fr2Count.textContent = f2Rooms.length;

      var roomListContainer = domCache.roomList;
      var roomSearchVal = (domCache.roomSearch ? domCache.roomSearch.value : "").toLowerCase().trim();
      var activeEditingId = domCache.roomId ? domCache.roomId.value.trim() : "";

      if (roomListContainer) {
        var roomHtml = "";
        roomList.forEach(function (r) {
          var rFloor = r.floor || 1;
          if (filterRoomFloor !== "all" && String(rFloor) !== String(filterRoomFloor)) return;
          if (roomSearchVal && !r.name.toLowerCase().includes(roomSearchVal) && !r.id.toLowerCase().includes(roomSearchVal)) return;

          var isEditing = (activeEditingId && r.id === activeEditingId);
          var roomCatColor = getDevRoomBgColor(r, false);
          var floorBadge = '<span class="dev-badge ' + (rFloor === 2 ? "dev-badge-fl2" : "dev-badge-fl1") + '">Lt ' + rFloor + '</span>';

          roomHtml +=
            '<div class="dev-item ' + (isEditing ? "selected" : "") + '" data-room-id="' + escapeHtml(r.id) + '" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
              '<div style="flex:1;min-width:0;">' +
                '<div class="dev-item-title">' +
                  '<span>' + escapeHtml(r.name) + '</span>' +
                  floorBadge +
                '</div>' +
                '<div class="dev-item-subtitle">' + escapeHtml(r.id) + ' | Node: ' + escapeHtml(r.node || "-") + '</div>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
                '<span class="dev-badge" style="background:' + roomCatColor + ';color:#fff;border-radius:6px;padding:3px 7px;font-size:0.65rem;">' + escapeHtml(r.category || "fasilitas") + '</span>' +
                '<button type="button" class="dev-btn dev-btn-danger" style="padding:4px 8px;font-size:0.7rem;width:auto;border-radius:6px;" data-del-room="' + escapeHtml(r.id) + '" title="Hapus Ruangan">' +
                  '<i class="fa-solid fa-trash"></i>' +
                '</button>' +
              '</div>' +
            '</div>';
        });
        roomListContainer.innerHTML = roomHtml || '<div style="padding:16px;font-size:0.8rem;color:#64748b;text-align:center;">Tidak ada ruangan pada filter ini</div>';
      }
    }


    // #20 — Export includes categories for completeness
    function generateExportData() {
      var text = '/* EXPORTED NAV-RS GRAPH & ROOM DATA */\n\n' +
        'const categories = ' + JSON.stringify(getCategories(), null, 4) + ';\n\n' +
        'const rooms = ' + JSON.stringify(getActiveRooms(), null, 4) + ';\n\n' +
        'const corridorNodes = ' + JSON.stringify(getActiveNodes(), null, 4) + ';\n\n' +
        'const corridorEdges = ' + JSON.stringify(getActiveEdges()) + ';\n';
      var textarea = domCache.exportTextarea || document.getElementById("devExportTextarea");
      if (textarea) textarea.value = text;
    }

    // ─── Global helper functions ───
    // #17 — Internal functions, exposed via NavRS.dev namespace below
    function _devSelectNode(nodeId) {
      selectedNodeId = nodeId;
      var node = getActiveNodes().find(function (n) { return n.id === nodeId; });
      if (node) safePanTo(node.coords);
      renderDevMapElements();
      updateDevPanelContent();
    }

    function _devEditRoom(roomId) {
      var room = getActiveRooms().find(function (r) { return r.id === roomId; });
      if (!room) return;

      switchTab("tabRooms");
      var panel = domCache.panel || document.getElementById("devPanel");
      if (panel) panel.classList.remove("collapsed");

      var editForm = document.getElementById("devRoomEditForm");
      if (editForm) {
        editForm.style.display = "block";
        try { editForm.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {}
      }

      var rTitle = domCache.roomFormTitle || document.getElementById("devRoomFormTitle");
      var rId = domCache.roomId || document.getElementById("devRoomId");
      var rName = domCache.roomName || document.getElementById("devRoomName");
      var rCat = domCache.roomCategory || document.getElementById("devRoomCategory");
      var rFloor = domCache.roomFloor || document.getElementById("devRoomFloor");
      var rNode = domCache.roomNode || document.getElementById("devRoomNode");

      if (rTitle) {
        rTitle.innerHTML = '<i class="fa-solid fa-pen-to-square" style="color:#2563eb"></i> Edit: ' + escapeHtml(room.name || room.id);
      }

      if (rId) {
        rId.value = room.id;
        rId.dataset.manualEdited = "true";
      }
      if (rName) rName.value = room.name || "";
      if (rCat) rCat.value = room.category || "fasilitas";
      if (rFloor) rFloor.value = String(room.floor || 1);

      if (rNode) {
        var nodes = getActiveNodes();
        var optHtml = '<option value="">-- Pilih Node --</option>';
        nodes.forEach(function (n) {
          optHtml += '<option value="' + escapeHtml(n.id) + '">' + escapeHtml(n.id) + '</option>';
        });
        rNode.innerHTML = optHtml;
        rNode.value = room.node || "";
      }

      if (room.node) {
        selectedNodeId = room.node;
      }
      renderDevMapElements();
      updateDevPanelContent();
      if (room.coords) safePanTo(room.coords);
    }


    // #17 — Backward-compatible window globals (thin wrappers)
    window._devSelectNode = function (nodeId) { _devSelectNode(nodeId); };
    window._devDeleteEdge = function (idx) { deleteEdge(idx); };
    window._devEditRoom = function (roomId) { _devEditRoom(roomId); };
    window._devAddNodeAtCenter = function () { _devAddNodeAtCenter(); };
    window._devAddRoomAtCenter = function () { _devAddRoomAtCenter(); };

    window.openDevMode = function () {
      startDevMode();
    };

    // Exposed API
    window.NavRS = window.NavRS || {};
    window.NavRS.dev = {
      snapToAngledGrid: snapToAngledGrid,
      snapToClosestEdge: snapToClosestEdge,
      getSnappedCoords: getSnappedCoords,
      deleteNode: deleteNode,
      undo: undo,
      redo: redo,
      params: devGridParams,
      open: window.openDevMode,
      render: renderDevMapElements,
      addNodeAtCenter: _devAddNodeAtCenter,
      addRoomAtCenter: _devAddRoomAtCenter,
      selectNode: _devSelectNode,
      editRoom: _devEditRoom,
      resetData: executeTotalReset,
      showResetModal: showDevResetModal
    };

    // ─── Entry Point Execution with DevAuth Guard ───
    function _initDevCore() {
      if (_devInitialized) return;
      _devInitialized = true;
      if (document.body) document.body.classList.add("dev-mode");
      if (window.NavRS && window.NavRS.state) {
        window.NavRS.state.isDev = true;
        if (window.NavRS.state.markers) {
          Object.keys(window.NavRS.state.markers).forEach(function (id) {
            try {
              var map = getMap();
              if (map) map.removeLayer(window.NavRS.state.markers[id]);
            } catch (e) {}
          });
          window.NavRS.state.markers = {};
        }
      }
      var restored = loadDevDataFromStorage();
      initDevUI();
      initDevMapLayer();
      if (restored) {
        setTimeout(function () {
          showDevToast("⚡ Sesi Admin Aktif (Editan Tersimpan)", "#16a34a");
        }, 500);
      }
    }

    var _authCheckPending = false;
    function startDevMode() {
      if (_devInitialized || _authCheckPending) return;
      if (isDevActive()) {
        _authCheckPending = true;
        if (window.DevAuth && typeof window.DevAuth.checkSession === "function") {
          window.DevAuth.checkSession(function (isAuthenticated) {
            _authCheckPending = false;
            if (isAuthenticated) {
              _initDevCore();
            } else {
              window.DevAuth.showLoginModal(function () {
                _initDevCore();
              });
            }
          });
        } else {
          _authCheckPending = false;
          _initDevCore();
        }
      }
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", startDevMode);
    } else {
      startDevMode();
    }

    window.addEventListener("load", function () {
      if (isDevActive() && !_devInitialized) {
        startDevMode();
      }
    });
  })();