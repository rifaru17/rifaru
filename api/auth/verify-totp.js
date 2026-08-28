const {
  authenticator,
  getClientIP,
  checkRateLimit,
  recordFailedAttempt,
  clearFailedAttempts,
  getTotpSecret,
  parseJsonBody,
  sendJson,
  issueSessionToken,
  issueDeviceToken,
  verifyToken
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
    const preAuthToken = body.preAuthToken || "";
    const rawTotpCode = String(body.totpCode || "").replace(/\s+/g, "");
    const deviceId = body.deviceId || "device_" + Math.random().toString(36).substring(2, 9);

    if (!preAuthToken) {
      return sendJson(res, 400, {
        error: "Sesi verifikasi awal tidak valid atau kadaluarsa. Silakan masukkan password kembali."
      });
    }

    if (!rawTotpCode || !/^\d{6}$/.test(rawTotpCode)) {
      return sendJson(res, 400, {
        error: "Kode OTP harus terdiri dari 6 digit angka."
      });
    }

    // Verify pre-auth token
    const decoded = verifyToken(preAuthToken);
    if (!decoded || decoded.scope !== "totp_pending" || !decoded.user) {
      return sendJson(res, 401, {
        error: "Sesi verifikasi kadaluarsa. Silakan login ulang dari awal."
      });
    }

    const totpSecret = getTotpSecret();

    // If TOTP_SECRET is not yet configured in environment variables
    if (!totpSecret) {
      return sendJson(res, 500, {
        error: "TOTP_SECRET belum dikonfigurasi di Environment Variables server. Buka /api/auth/setup-totp untuk setup awal.",
        needSetup: true
      });
    }

    // Verify 6-digit TOTP against secret
    const isValid = authenticator.check(rawTotpCode, totpSecret);

    if (!isValid) {
      recordFailedAttempt(clientIP);
      return sendJson(res, 401, {
        error: "Kode OTP Google Authenticator tidak sesuai atau telah kadaluarsa."
      });
    }

    // OTP Verified! Clear rate limiting records
    clearFailedAttempts(clientIP);

    // Issue session token valid for 1 day (24 hours)
    const sessionToken = issueSessionToken(decoded.user);

    // Issue long-term device trust token (365 days) for this device
    const deviceToken = issueDeviceToken(decoded.user, deviceId);

    return sendJson(res, 200, {
      success: true,
      authenticated: true,
      token: sessionToken,
      deviceToken: deviceToken,
      username: decoded.user,
      message: "Autentikasi 2-Faktor berhasil. Perangkat ini didaftarkan sebagai perangkat tepercaya."
    });
  } catch (err) {
    console.error("Verify TOTP error:", err);
    return sendJson(res, 500, { error: "Terjadi kesalahan internal saat memverifikasi OTP." });
  }
};
