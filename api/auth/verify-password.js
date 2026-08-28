const {
  bcrypt,
  getClientIP,
  checkRateLimit,
  recordFailedAttempt,
  clearFailedAttempts,
  getAdminUsername,
  getAdminPasswordHash,
  parseJsonBody,
  sendJson
} = require("./_utils");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method Not Allowed" });
  }

  const clientIP = getClientIP(req);
  const rateLimit = checkRateLimit(clientIP);

  if (!rateLimit.allowed) {
    return sendJson(res, 429, {
      error: `Terlalu banyak percobaan gagal. Silakan coba lagi dalam ${rateLimit.remainingSeconds} detik.`
    });
  }

  try {
    const body = parseJsonBody(req);
    const username = (body.username || "").trim();
    const password = body.password || "";

    if (!username || !password) {
      return sendJson(res, 400, { error: "Username dan password wajib diisi." });
    }

    const expectedUsername = getAdminUsername();
    const expectedHash = getAdminPasswordHash();

    const usernameMatches = username.toLowerCase() === expectedUsername.toLowerCase();
    const passwordValid = await bcrypt.compare(password, expectedHash);

    if (!usernameMatches || !passwordValid) {
      recordFailedAttempt(clientIP);
      return sendJson(res, 401, {
        error: "Password admin salah."
      });
    }

    clearFailedAttempts(clientIP);

    return sendJson(res, 200, {
      verified: true,
      message: "Password admin terverifikasi."
    });
  } catch (err) {
    console.error("Verify-password endpoint error:", err);
    return sendJson(res, 500, { error: "Terjadi kesalahan internal server." });
  }
};
