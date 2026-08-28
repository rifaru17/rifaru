/* =============================================================
   NAV-RS — SHARED APPLICATION STATE
   Namespace global untuk state bersama antar modul.
   ============================================================= */
window.NavRS = window.NavRS || {};
window.NavRS.state = {
    // ─── Core Mutable State ───
    markers: {},
    selectedId: null,
    polyline: null,
    floorPolylines: {},
    stairMarkers: [],
    startRouteMarker: null,
    endRouteMarker: null,
    userMarker: null,
    currentUserNode: null,
    activeRouteSelectionField: null,
    navigationStartNode: null,
    navigationEndNode: null,
    hiddenRoomMarkerIds: [],
    isDev: (function() {
      try {
        var p = new URLSearchParams(window.location.search);
        var path = window.location.pathname.toLowerCase();
        if (path === "/admin" || path.startsWith("/admin/")) return true;
        if (p.has("dev") || p.has("admin")) return true;
        if (window.location.hash.includes("admin") || window.location.hash.includes("dev")) return true;
      } catch (e) {}
      return false;
    })(),

    // ─── Map State ───
    map: null,
    isMapInitialized: false,
    currentFloor: 1,
    activeQuickCategory: "all",

    // ─── Constants ───
    bounds: [
      [0, 0],
      [2048, 2048]
    ],
    defaultFocusBounds: [
      [0, 0],
      [2048, 2048]
    ],
    floor2FocusBounds: [
      [0, 0],
      [2048, 2048]
    ],
    mapImage: "denahrs_1.webp?v=1176",
    floorImages: {
      1: "denahrs_1.webp?v=1176",
      2: "denahrs_2.webp?v=1176"
    }
};

/* ─── Load Data from localStorage ─── */
(function () {
  // Auto-clear stale graph cache if data version is outdated or if stored node list is empty
  try {
    var DATA_VERSION = "v5.5";
    if (localStorage.getItem("nav_rs_data_version") !== DATA_VERSION) {
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var key = localStorage.key(i);
          if (key && (key.indexOf("nav_rs_") === 0 || key.indexOf("NAVRS_DEV_DATA") === 0)) {
            localStorage.removeItem(key);
          }
        }
      } catch (e) {}
      localStorage.setItem("nav_rs_data_version", DATA_VERSION);
    }
  } catch (e) {
    console.warn("Gagal mengecek data_version dari localStorage:", e);
  }




  // Security helper: Validate structure of stored objects before runtime hydration
  function isValidRoom(r) {
    return r && typeof r === "object" && typeof r.id === "string" && typeof r.name === "string" && Array.isArray(r.coords) && r.coords.length === 2 && typeof r.coords[0] === "number" && typeof r.coords[1] === "number";
  }
  function isValidNode(n) {
    return n && typeof n === "object" && typeof n.id === "string" && Array.isArray(n.coords) && n.coords.length === 2 && typeof n.coords[0] === "number" && typeof n.coords[1] === "number";
  }
  function isValidEdge(e) {
    return Array.isArray(e) && e.length === 2 && typeof e[0] === "string" && typeof e[1] === "string";
  }

  // Load custom rooms data
  try {
    const rawRooms = localStorage.getItem("nav_rs_rooms");
    if (rawRooms) {
      const stored = JSON.parse(rawRooms);
      if (Array.isArray(stored)) {
        const validStored = stored.filter(isValidRoom);
        // Empty array from total reset → clear hardcoded data; non-empty → merge
        if (validStored.length > 0) {
          rooms.forEach((defR) => {
            if (!validStored.some((r) => r && r.id === defR.id)) {
              validStored.push(defR);
            }
          });
          rooms.length = 0;
          rooms.push(...validStored);
        } else if (stored.length === 0) {
          rooms.length = 0;
        }
      }
    }
  } catch (e) {
    console.warn("Gagal memuat rooms dari localStorage:", e);
  }

  // Load custom corridor nodes
  try {
    const rawNodes = localStorage.getItem("nav_rs_corridorNodes");
    if (rawNodes) {
      const storedNodes = JSON.parse(rawNodes);
      if (Array.isArray(storedNodes)) {
        const validNodes = storedNodes.filter(isValidNode);
        if (validNodes.length > 0) {
          corridorNodes.length = 0;
          corridorNodes.push(...validNodes);
        } else if (storedNodes.length === 0) {
          corridorNodes.length = 0;
        }
      }
    }
  } catch (e) {
    console.warn("Gagal memuat corridorNodes dari localStorage:", e);
  }

  // Load custom corridor edges
  try {
    const rawEdges = localStorage.getItem("nav_rs_corridorEdges");
    if (rawEdges) {
      const storedEdges = JSON.parse(rawEdges);
      if (Array.isArray(storedEdges)) {
        const validEdges = storedEdges.filter(isValidEdge);
        if (validEdges.length > 0) {
          corridorEdges.length = 0;
          corridorEdges.push(...validEdges);
        } else if (storedEdges.length === 0) {
          corridorEdges.length = 0;
        }
      }
    }
  } catch (e) {
    console.warn("Gagal memuat corridorEdges dari localStorage:", e);
  }


  // Handle URL parameter (?from=, ?start=, ?location=, ?lokasi=, ?qr=, ?room=, ?ruang=) for QR code positioning
  const initParams = new URLSearchParams(window.location.search);
  const fromParam = initParams.get("from") || initParams.get("start") || initParams.get("location") || initParams.get("lokasi") || initParams.get("qr") || initParams.get("room") || initParams.get("ruang");
  if (fromParam) {
    const cleanedFrom = fromParam.trim().toLowerCase().replace(/[_\-]+/g, " ");
    const compactFrom = cleanedFrom.replace(/\s+/g, "");
    const foundRoom = Array.isArray(rooms) ? rooms.find(r => {
      if (!r) return false;
      const rId = (r.id || "").toLowerCase();
      const rNode = (r.node || "").toLowerCase();
      const rName = (r.name || "").toLowerCase();
      if (rId === cleanedFrom || rId === compactFrom || rNode === cleanedFrom || rNode === compactFrom || rName === cleanedFrom) {
        return true;
      }
      if (Array.isArray(r.aliases) && r.aliases.some(a => a.toLowerCase().replace(/[_\-]+/g, " ") === cleanedFrom || a.toLowerCase().replace(/\s+/g, "") === compactFrom)) {
        return true;
      }
      if ((cleanedFrom.includes("lobi") || cleanedFrom.includes("lobby")) && (rId === "lobi" || rNode === "N_LOBI")) {
        return true;
      }
      return false;
    }) : null;
    if (foundRoom && foundRoom.node) {
      window.NavRS.state.currentUserNode = foundRoom.node;
      window.NavRS.state.navigationStartNode = foundRoom.node;
    } else {
      const foundNode = Array.isArray(corridorNodes) ? corridorNodes.find((n) => n && n.id && n.id.toLowerCase() === cleanedFrom) : null;
      if (foundNode) {
        window.NavRS.state.currentUserNode = foundNode.id;
        window.NavRS.state.navigationStartNode = foundNode.id;
      }
    }
  }
})();

