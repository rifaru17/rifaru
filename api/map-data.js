const { put, list } = require("@vercel/blob");
const { verifyToken, parseJsonBody, sendJson } = require("./auth/_utils");

const BLOB_FILENAME = "map-data.json";

module.exports = async function handler(req, res) {
  // Set CORS and Security headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  // ─── 1. GET: Ambil Data Denah Terbaru (Publik) ───
  if (req.method === "GET") {
    try {
      const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
      if (!blobToken) {
        return sendJson(res, 200, {
          success: true,
          source: "fallback",
          data: null
        });
      }

      // Cari file map-data.json di Vercel Blob
      const { blobs } = await list({ prefix: BLOB_FILENAME, token: blobToken });
      const targetBlob = blobs.find(b => b.pathname === BLOB_FILENAME) || blobs[0];


      if (!targetBlob || !targetBlob.url) {
        return sendJson(res, 200, {
          success: true,
          source: "fallback",
          data: null
        });
      }

      // Fetch file data langsung dari URL CDN Vercel Blob
      const response = await fetch(targetBlob.url, { cache: "no-store" });
      if (!response.ok) {
        return sendJson(res, 200, {
          success: true,
          source: "fallback",
          data: null
        });
      }

      const mapData = await response.json();
      
      // Cache response di browser dan CDN Vercel selama 15 detik
      res.setHeader("Cache-Control", "public, max-age=15, s-maxage=30, stale-while-revalidate=120");
      return sendJson(res, 200, {
        success: true,
        source: "blob",
        updatedAt: targetBlob.uploadedAt,
        data: mapData
      });
    } catch (error) {
      console.error("Error reading from Vercel Blob:", error);
      return sendJson(res, 200, {
        success: true,
        source: "fallback_on_error",
        error: error.message,
        data: null
      });
    }
  }

  // ─── 2. POST: Simpan Data Denah Terbaru (Khusus Admin Berotentikasi) ───
  if (req.method === "POST") {
    try {
      const authHeader = req.headers["authorization"] || "";
      const user = verifyToken(authHeader);

      if (!user || user.role !== "admin") {
        return sendJson(res, 401, {
          success: false,
          error: "Akses ditolak. Token otorisasi admin tidak valid atau sesi telah berakhir."
        });
      }

      const payload = parseJsonBody(req);
      const mapData = payload.data || payload;

      if (!mapData || typeof mapData !== "object") {
        return sendJson(res, 400, {
          success: false,
          error: "Format payload data denah tidak valid."
        });
      }

      // Validasi struktur minimal
      const cleanData = {
        version: "v2.0",
        updatedAt: new Date().toISOString(),
        updatedBy: user.user || "admin",
        categories: Array.isArray(mapData.categories) ? mapData.categories : [],
        rooms: Array.isArray(mapData.rooms) ? mapData.rooms : [],
        corridorNodes: Array.isArray(mapData.corridorNodes) ? mapData.corridorNodes : [],
        corridorEdges: Array.isArray(mapData.corridorEdges) ? mapData.corridorEdges : []
      };

      const jsonString = JSON.stringify(cleanData, null, 2);

      // Pastikan token Vercel Blob tersedia
      const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
      if (!blobToken) {
        return sendJson(res, 500, {
          success: false,
          error: "Vercel Blob Storage belum diaktifkan. Buka Vercel Dashboard → Tab 'Storage' → Hubungkan / Buat 'Blob Store' ke project ini."
        });
      }

      // Simpan ke Vercel Blob (timpa file lama dengan allowOverwrite: true)
      const blob = await put(BLOB_FILENAME, jsonString, {
        access: "public",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json",
        token: blobToken
      });

      return sendJson(res, 200, {
        success: true,
        message: "Data denah berhasil disimpan ke cloud Vercel Blob!",
        url: blob.url,
        uploadedAt: blob.uploadedAt,
        stats: {
          roomsCount: cleanData.rooms.length,
          nodesCount: cleanData.corridorNodes.length,
          edgesCount: cleanData.corridorEdges.length
        }
      });
    } catch (error) {
      console.error("Error saving to Vercel Blob:", error);
      return sendJson(res, 500, {
        success: false,
        error: "Gagal menyimpan ke Vercel Blob: " + (error.message || error)
      });
    }

  }

  return sendJson(res, 405, { error: "Metode HTTP tidak diizinkan." });
};
