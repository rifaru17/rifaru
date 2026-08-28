/* =============================================================
   NAV-RS — STANDALONE QR CODE & BARCODE ROOM LOCATION HANDLER
   Modul TERPISAH untuk mendeteksi posisi awal pengunjung dari
   scan QR Code / URL parameter (e.g. ?from=pengaduan).

   CATATAN:
   Jika fitur ini tidak jadi digunakan di masa mendatang, cukup
   hapus file "js/qr-location.js" ini dan hapus baris <script>
   di index.html. Kode utama aplikasi lainnya akan tetap utuh
   dan berfungsi 100% seperti biasa tanpa error.
   ============================================================= */
(function () {
  "use strict";

  // ─── 1. Helper: Intelligent Room / Node Matcher ───
  function normalizeQuery(str) {
    if (!str) return "";
    return str
      .toString()
      .trim()
      .toLowerCase()
      .replace(/[_\-]+/g, " ")
      .replace(/\s+/g, " ");
  }

  function resolveRoom(query) {
    if (!query) return null;
    var raw = query.toString().trim();
    var qClean = normalizeQuery(raw);
    var qCompact = qClean.replace(/\s+/g, "");

    var roomsList = (typeof rooms !== "undefined" && Array.isArray(rooms)) ? rooms : [];

    // Pass 1: Exact matches (ID, Node, Name)
    for (var i = 0; i < roomsList.length; i++) {
      var r = roomsList[i];
      if (!r) continue;
      var rId = (r.id || "").toLowerCase();
      var rNode = (r.node || "").toLowerCase();
      var rName = (r.name || "").toLowerCase();

      if (rId === raw.toLowerCase() || rNode === raw.toLowerCase() || rName === raw.toLowerCase()) {
        return r;
      }
    }

    // Pass 1.5: Alias matches (e.g. room.aliases array)
    for (var a = 0; a < roomsList.length; a++) {
      var rm = roomsList[a];
      if (!rm) continue;
      if (Array.isArray(rm.aliases)) {
        for (var al = 0; al < rm.aliases.length; al++) {
          var aliasClean = normalizeQuery(rm.aliases[al]);
          var aliasCompact = aliasClean.replace(/\s+/g, "");
          if (aliasClean === qClean || aliasCompact === qCompact) {
            return rm;
          }
        }
      }
    }

    // Pass 1.6: Specific Barcode / Location Fallback for Lobi
    var lobiKeywords = ["lobi", "lobby", "loby", "lobiutama", "lobi utama", "mainlobby", "main lobby", "n_lobi"];
    if (lobiKeywords.indexOf(qClean) !== -1 || lobiKeywords.indexOf(qCompact) !== -1) {
      for (var b = 0; b < roomsList.length; b++) {
        if (roomsList[b] && (roomsList[b].id === "lobi" || roomsList[b].node === "N_LOBI")) {
          return roomsList[b];
        }
      }
    }

    // Pass 2: Normalized / Slug / Substring matches
    for (var j = 0; j < roomsList.length; j++) {
      var room = roomsList[j];
      if (!room) continue;
      var nId = normalizeQuery(room.id || "");
      var nName = normalizeQuery(room.name || "");
      var cId = nId.replace(/\s+/g, "");
      var cName = nName.replace(/\s+/g, "");

      if (nId === qClean || nName === qClean || cId === qCompact || cName === qCompact) {
        return room;
      }

      // Substring match for keywords like "pengaduan" inside "ruang pengaduan"
      if (qClean.length >= 3 && (nId.includes(qClean) || nName.includes(qClean) || qClean.includes(nName))) {
        return room;
      }
    }

    return null;
  }

  function resolveNode(query) {
    if (!query) return null;
    var raw = query.toString().trim().toLowerCase();
    var nodesList = (typeof corridorNodes !== "undefined" && Array.isArray(corridorNodes)) ? corridorNodes : [];
    for (var i = 0; i < nodesList.length; i++) {
      var n = nodesList[i];
      if (n && n.id && n.id.toLowerCase() === raw) {
        return n;
      }
    }
    return null;
  }

  // ─── 2. Parse URL parameters ───
  var params = new URLSearchParams(window.location.search);
  var startParam = params.get("from") || params.get("start") || params.get("location") || params.get("lokasi") ||
                   params.get("qr") || params.get("room") || params.get("ruang") || params.get("ruangan") ||
                   params.get("posisi") || params.get("asal") || params.get("point");

  var endParam = params.get("to") || params.get("dest") || params.get("destination") || params.get("tujuan") ||
                 params.get("ke") || params.get("target");

  if (!startParam && !endParam) return; // No QR/Location parameter, exit early

  var startRoom = resolveRoom(startParam);
  var startNode = startRoom ? startRoom.node : (resolveNode(startParam) ? resolveNode(startParam).id : null);

  var endRoom = resolveRoom(endParam);
  var endNode = endRoom ? endRoom.node : (resolveNode(endParam) ? resolveNode(endParam).id : null);

  // ─── 3. Set State IMMEDIATELY so app.js & initRoutePlanner sees it ───
  var NS = window.NavRS;
  if (NS && NS.state) {
    if (startNode) {
      NS.state.navigationStartNode = startNode;
      NS.state.currentUserNode = startNode;
    }
    if (endNode) {
      NS.state.navigationEndNode = endNode;
    }
  }

  // ─── 4. Utility: Apply QR location UI changes ───
  function applyQrLocation() {
    var NS = window.NavRS;
    if (!NS || !NS.state) return;
    var S = NS.state;

    // Set state
    if (startNode) {
      S.navigationStartNode = startNode;
      S.currentUserNode = startNode;
    }
    if (endNode) {
      S.navigationEndNode = endNode;
    }

    // Fill the start input field with clean room name
    var startEl = document.getElementById("rpStartSelect");
    if (startEl && startRoom) {
      startEl.value = startRoom.name;
      startEl.classList.remove("placeholder", "input-warning", "input-error");
      var startRow = startEl.closest(".rp-field-row");
      if (startRow) {
        startRow.classList.remove("input-warning-row", "input-error-row", "shake-prompt", "active-selecting");
      }
    }

    // Fill destination if present
    var endEl = document.getElementById("rpEndSelect");
    if (endEl && endRoom) {
      endEl.value = endRoom.name;
      endEl.classList.remove("placeholder", "input-warning", "input-error");
      var endRow = endEl.closest(".rp-field-row");
      if (endRow) {
        endRow.classList.remove("input-warning-row", "input-error-row", "shake-prompt", "active-selecting");
      }
    }

    // Switch floor if needed
    var targetFloor = (startRoom && startRoom.floor) ? startRoom.floor : 1;
    if (typeof NS.switchFloor === "function" && S.currentFloor !== targetFloor) {
      NS.switchFloor(targetFloor);
    }

    // Update user marker
    if (S.map && typeof NS.updateUserMarker === "function") {
      try { NS.updateUserMarker(); } catch (e) {}
    }

    // If BOTH start and end are provided, draw Dijkstra route immediately
    if (startNode && endNode && startNode !== endNode) {
      if (typeof NS.drawNavigationRoute === "function") {
        NS.drawNavigationRoute(startNode, endNode);
      }
    }
  }

  // Export to namespace
  if (NS) {
    NS.applyQrLocation = applyQrLocation;
  }
  window.applyQrLocation = applyQrLocation;

  // ─── 5. Execution Flow ───
  function onReady() {
    applyQrLocation();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onReady);
  } else {
    onReady();
  }

})();
