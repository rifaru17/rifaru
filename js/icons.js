/* =============================================================
   NAV-RS — ICON UTILITIES & CATEGORY HELPERS
   Fungsi-fungsi utilitas untuk ikon, kategori, dan pembuatan
   marker peta gaya Google Maps.
   ============================================================= */
(function (NS) {
  "use strict";
  var S = (NS && NS.state) ? NS.state : {};

  // ─── HTML Sanitization / Escaping Helper ───
  function escapeHTML(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // ─── Pascal Case Converter ───
  function toPascalCase(str) {
    if (!str) return "";
    return str.replace(/(^\w|-\w)/g, (g) => g.replace("-", "").toUpperCase());
  }

  // ─── SVG / FontAwesome Icon Renderer ───
  function getLucideIconSvg(iconName, strokeColor, size, strokeWidth) {
    if (strokeColor === undefined) strokeColor = "#ffffff";
    if (size === undefined) size = 14;
    if (strokeWidth === undefined) strokeWidth = 2.2;
    if (!iconName) iconName = "fa-building";
    const rawName = iconName;
    const cleanName = iconName.replace(/^fa-/, "");

    // 1:1 FontAwesome Mapping to match the Category Chips buttons exactly
    const FA_CATEGORY_MAP = {
      "stethoscope": "fa-stethoscope",
      "poli": "fa-stethoscope",
      "building": "fa-building",
      "building-2": "fa-building",
      "fasilitas": "fa-building",
      "lobi": "fa-building",
      "heart-pulse": "fa-heart-pulse",
      "heart-handshake": "fa-heart-pulse",
      "layanan": "fa-heart-pulse",
      "restroom": "fa-restroom",
      "toilet": "fa-restroom",
      "flask": "fa-flask",
      "flask-conical": "fa-flask",
      "penunjang": "fa-flask",
      "bed": "fa-bed",
      "rawat_inap": "fa-bed",
      "briefcase": "fa-briefcase",
      "administrasi": "fa-briefcase",
      "chair": "fa-chair",
      "armchair": "fa-chair",
      "utensils": "fa-utensils",
      "mosque": "fa-mosque",
      "stairs": "fa-stairs",
      "elevator": "fa-elevator"
    };

    if (FA_CATEGORY_MAP[cleanName] || FA_CATEGORY_MAP[rawName]) {
      const faClass = "fa-solid " + (FA_CATEGORY_MAP[cleanName] || FA_CATEGORY_MAP[rawName]);
      return '<i class="' + faClass + '" style="font-size:' + size + 'px;color:' + strokeColor + ';line-height:1;display:inline-flex;align-items:center;justify-content:center;"></i>';
    }

    if (rawName && (rawName.startsWith("fa-") || rawName.includes("fa-"))) {
      const faClass = rawName.startsWith("fa-") && !rawName.includes(" ") ? "fa-solid " + rawName : rawName;
      return '<i class="' + faClass + '" style="font-size:' + size + 'px;color:' + strokeColor + ';line-height:1;display:inline-flex;align-items:center;justify-content:center;"></i>';
    }

    const LUCIDE_SVGS = {
      stethoscope: '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .2.3"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>',
      "heart-handshake": '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08v0c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66"/><path d="m18 15-2-2"/></svg>',
      "flask-conical": '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55A2 2 0 0 0 6.508 23.5h10.984a2 2 0 0 0 1.788-2.95l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/></svg>',
      flask: '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55A2 2 0 0 0 6.508 23.5h10.984a2 2 0 0 0 1.788-2.95l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/></svg>',
      bed: '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>',
      building: '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>',
      "building-2": '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v8h20v-8a2 2 0 0 0-2-2h-2"/><path d="M18 9h2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>',
      armchair: '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3"/><path d="M3 11v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2Z"/><path d="M5 18v2"/><path d="M19 18v2"/></svg>',
      utensils: '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/></svg>',
      search: '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
      clock: '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
      "map-pin": '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
      "alert-circle": '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>',
      "chevron-right": '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
      "chevron-left": '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
      "chevron-up": '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>',
      "chevron-down": '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
      xmark: '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
      x: '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
      grid: '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>',
      briefcase: '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/></svg>',
      "file-text": '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>'
    };

    if (LUCIDE_SVGS[iconName]) {
      return LUCIDE_SVGS[iconName];
    }

    const pascal = toPascalCase(cleanName);
    const camel = pascal.charAt(0).toLowerCase() + pascal.slice(1);

    if (window.lucide && window.lucide.icons) {
      const iconObj = window.lucide.icons[pascal] || window.lucide.icons[cleanName] || window.lucide.icons[camel];
      if (iconObj && typeof iconObj.toSvg === "function") {
        return iconObj.toSvg({
          width: size,
          height: size,
          stroke: strokeColor,
          "stroke-width": strokeWidth,
          class: "lucide lucide-" + cleanName
        });
      }
    }

    return '<i class="fa-solid fa-building" style="font-size:' + size + 'px;color:' + strokeColor + ';line-height:1;display:inline-flex;align-items:center;justify-content:center;"></i>';
  }

  // ─── Normalisasi Kategori Ruangan ───
  function normalizeCategory(r) {
    if (!r) return "fasilitas";
    const cat = (r.category || "").toLowerCase();
    const name = (r.name || "").toLowerCase();

    // Check explicit category field first
    if (cat === "poli" || cat === "medis") return "poli";
    if (cat === "layanan" || cat === "pelayanan") return "layanan";
    if (cat === "penunjang") return "penunjang";
    if (cat === "rawat_inap") return "rawat_inap";
    if (cat === "administrasi" || cat === "admin") return "administrasi";
    if (cat === "fasilitas" || cat === "lobi") return "fasilitas";

    // Fallback keyword search on name
    if (name.includes("poli")) return "poli";
    if (name.includes("pengaduan") || name.includes("daftar") || name.includes("kasir") || name.includes("rekam") || name.includes("bpjs") || name.includes("informasi")) return "layanan";
    if (name.includes("lab") || name.includes("apotek") || name.includes("farmasi") || name.includes("rad") || name.includes("gizi") || name.includes("cssd") || name.includes("laundry") || name.includes("dapur") || name.includes("usg") || name.includes("x-ray")) return "penunjang";
    if (name.includes("kamar") || name.includes("inap") || name.includes("bangsal") || /\bok\b/.test(name) || name.includes("operasi") || name.includes("nurse") || name.includes("pemulihan")) return "rawat_inap";
    if (name.includes("tata usaha") || name.includes("direksi") || name.includes("direktur") || name.includes("keuangan") || name.includes("hrd") || name.includes("sdm") || name.includes("administrasi") || name.includes("kantor") || name.includes("sekretariat")) return "administrasi";
    if (name.includes("lobi") || name.includes("toilet") || name.includes("wc") || name.includes("parkir") || name.includes("perpus") || name.includes("lift") || name.includes("ramp") || name.includes("tangga")) return "fasilitas";

    return "fasilitas";
  }

  // ─── Mapping Ruangan → Ikon (Exact 1:1 Match with Category Buttons) ───
  function getRoomCategoryIcon(r) {
    if (!r) return "fa-building";
    const nameLower = (r.name || "").toLowerCase();
    const rId = (r.id || "").toLowerCase();

    // Specific keyword overrides first
    if (nameLower.includes("toilet") || nameLower.includes("wc") || nameLower.includes("kamar mandi") || rId.includes("toilet") || rId.includes("wc")) return "fa-restroom";
    if (nameLower.includes("tunggu")) return "fa-chair";
    if (nameLower.includes("mushola") || nameLower.includes("mesjid")) return "fa-mosque";
    if (nameLower.includes("kantin") || nameLower.includes("makan")) return "fa-utensils";
    if (nameLower.includes("lobi") || nameLower.includes("lobby")) return "fa-building";

    // Custom explicit icon defined on room (if not generic placeholder)
    if (r.icon && r.icon !== "building" && r.icon !== "fa-building" && r.icon !== "fa-stethoscope" && r.icon !== "stethoscope") {
      return r.icon;
    }

    // Category default icons matching the category buttons exactly
    const cat = normalizeCategory(r);
    if (cat === "poli") return "fa-stethoscope";
    if (cat === "layanan") return "fa-heart-pulse";
    if (cat === "penunjang") return "fa-flask";
    if (cat === "rawat_inap") return "fa-bed";
    if (cat === "administrasi") return "fa-briefcase";
    if (cat === "fasilitas" || cat === "lobi") return "fa-building";

    return "fa-building";
  }

  // ─── Pembuatan Google Maps Style POI Marker Icon ───
  function createRoomIcon(r, isSelected, isDestination) {
    if (isSelected === undefined) isSelected = false;
    if (isDestination === undefined) {
      const state = (NS && NS.state) ? NS.state : S;
      isDestination = Boolean(state && state.polyline && state.navigationEndNode && (r.node === state.navigationEndNode));
    }
    const cat = normalizeCategory(r);

    const isLeft = (r.labelDir === "left" || r.labelDir === "kiri");
    const dirClass = isLeft ? "label-pos-left" : "";

    if (isDestination) {
      // Authentic Google Maps Classic Red Teardrop Destination Pin (📍) - Compact & Proportional
      return L.divIcon({
        className: "gmaps-poi-container destination-poi-container",
        html: '\
          <div class="gmaps-poi-marker destination-pin-marker ' + dirClass + '" data-rid="' + escapeHTML(r.id || '') + '">\
            <div class="gmaps-destination-pin">\
              <svg viewBox="0 0 18 26" fill="none" xmlns="http://www.w3.org/2000/svg">\
                <path d="M9 0C4.02944 0 0 4.02944 0 9C0 15.5 8.1 25.1 9 26C9.9 25.1 18 15.5 18 9C18 4.02944 13.9706 0 9 0Z" fill="#EA4335"/>\
                <circle cx="9" cy="8.5" r="3.2" fill="#FFFFFF"/>\
              </svg>\
            </div>\
            <div class="gmaps-poi-label">\
              <span>' + escapeHTML(r.name || '') + '</span>\
            </div>\
          </div>\
        ',
        iconSize: [18, 26],
        iconAnchor: [9, 26],
      });
    }

    const lucideIcon = getRoomCategoryIcon(r);
    const badgeSize = 22;
    const iconSizePx = 11;
    const svgContent = getLucideIconSvg(lucideIcon, "#ffffff", iconSizePx, 2.2);

    return L.divIcon({
      className: "gmaps-poi-container",
      html: '\
        <div class="gmaps-poi-marker cat-' + cat + ' ' + (isSelected ? 'selected' : '') + ' ' + dirClass + '" data-rid="' + escapeHTML(r.id || '') + '">\
          <div class="gmaps-poi-pin-shell" style="width:' + badgeSize + 'px;height:' + badgeSize + 'px;">\
            <div class="gmaps-poi-badge-core">\
              ' + svgContent + '\
            </div>\
          </div>\
          <div class="gmaps-poi-label">\
            <span>' + escapeHTML(r.name || '') + '</span>\
          </div>\
        </div>\
      ',
      iconSize: [36, 36],
      iconAnchor: [18, 30],
    });
  }

  function getCategoryColor(r) {
    const cat = normalizeCategory(r);
    switch (cat) {
      case "poli": return "#ea4335";
      case "layanan": return "#1a73e8";
      case "penunjang": return "#9333ea";
      case "rawat_inap": return "#e65100";
      case "administrasi": return "#4f46e5";
      case "fasilitas": default: return "#188038";
    }
  }

  function getCategoryBtnStyle(r) {
    const cat = normalizeCategory(r);
    let mainColor = "#1a73e8";
    let darkColor = "#1557b0";
    let shadowRgba = "rgba(26, 115, 232, 0.38)";

    switch (cat) {
      case "poli":
        mainColor = "#ea4335"; darkColor = "#d93025"; shadowRgba = "rgba(234, 67, 53, 0.38)";
        break;
      case "layanan":
        mainColor = "#1a73e8"; darkColor = "#1557b0"; shadowRgba = "rgba(26, 115, 232, 0.38)";
        break;
      case "penunjang":
        mainColor = "#9333ea"; darkColor = "#7e22ce"; shadowRgba = "rgba(147, 51, 234, 0.38)";
        break;
      case "rawat_inap":
        mainColor = "#e65100"; darkColor = "#bf3600"; shadowRgba = "rgba(230, 81, 0, 0.38)";
        break;
      case "administrasi":
        mainColor = "#4f46e5"; darkColor = "#3730a3"; shadowRgba = "rgba(79, 70, 229, 0.38)";
        break;
      case "fasilitas":
        mainColor = "#188038"; darkColor = "#137333"; shadowRgba = "rgba(24, 128, 56, 0.38)";
        break;
    }

    return `background: linear-gradient(135deg, ${mainColor} 0%, ${darkColor} 100%); box-shadow: 0 4px 14px ${shadowRgba}, inset 0 1px 1px rgba(255, 255, 255, 0.4); border: 1px solid rgba(255, 255, 255, 0.35);`;
  }

  function formatBalancedTwoLines(text) {
    if (!text) return "";
    const safeText = escapeHTML(text);
    const trimmed = safeText.trim();
    if (trimmed.length <= 25) return trimmed;
    const words = trimmed.split(/\s+/);
    if (words.length <= 3) return trimmed;

    let minDiff = Infinity;
    let splitIndex = 1;

    for (let i = 1; i < words.length; i++) {
      const line1 = words.slice(0, i).join(" ");
      const line2 = words.slice(i).join(" ");
      const diff = Math.abs(line1.length - line2.length);
      if (diff < minDiff) {
        minDiff = diff;
        splitIndex = i;
      }
    }

    const line1 = words.slice(0, splitIndex).join(" ");
    const line2 = words.slice(splitIndex).join(" ");
    return line1 + "<br>" + line2;
  }

  // ─── Register Functions on Namespace ───
  NS.escapeHTML = escapeHTML;
  NS.toPascalCase = toPascalCase;
  NS.getLucideIconSvg = getLucideIconSvg;
  NS.normalizeCategory = normalizeCategory;
  NS.getRoomCategoryIcon = getRoomCategoryIcon;
  NS.createRoomIcon = createRoomIcon;
  NS.getCategoryColor = getCategoryColor;
  NS.getCategoryBtnStyle = getCategoryBtnStyle;
  NS.formatBalancedTwoLines = formatBalancedTwoLines;

  // ─── Expose to window for Dev Mode (js/dev.js) ───
  window.escapeHTML = escapeHTML;
  window.toPascalCase = toPascalCase;
  window.getLucideIconSvg = getLucideIconSvg;
  window.normalizeCategory = normalizeCategory;
  window.getRoomCategoryIcon = getRoomCategoryIcon;
  window.createRoomIcon = createRoomIcon;
  window.getCategoryColor = getCategoryColor;
  window.getCategoryBtnStyle = getCategoryBtnStyle;
  window.formatBalancedTwoLines = formatBalancedTwoLines;

})(window.NavRS);
