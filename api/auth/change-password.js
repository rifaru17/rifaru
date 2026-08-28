const {
  authenticator,
  bcrypt,
  getClientIP,
  checkRateLimit,
  recordFailedAttempt,
  clearFailedAttempts,
  getTotpSecret,
  parseJsonBody,
  sendJson,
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
      error: `Terlalu banyak percobaan. Silakan coba lagi dalam ${rateLimit.remainingSeconds} detik.`
    });
  }

  try {
    // 1. Verify Active Admin Session
    const authHeader = req.headers["authorization"] || "";
    const sessionToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const decoded = verifyToken(sessionToken);

    if (!decoded || decoded.role !== "admin") {
      return sendJson(res, 401, {
        error: "Akses ditolak. Sesi admin tidak valid atau belum login."
      });
    }

    const body = parseJsonBody(req);
    const rawTotpCode = String(body.totpCode || "").replace(/\s+/g, "");
    const newPassword = body.newPassword || "";
    const confirmPassword = body.confirmPassword || "";

    if (!newPassword || newPassword.length < 6) {
      return sendJson(res, 400, {
        error: "Password baru minimal 6 karakter."
      });
    }

    if (newPassword !== confirmPassword) {
      return sendJson(res, 400, {
        error: "Konfirmasi password baru tidak cocok."
      });
    }

    if (!rawTotpCode || !/^\d{6}$/.test(rawTotpCode)) {
      return sendJson(res, 400, {
        error: "Kode OTP 6-digit dari Google Authenticator wajib dimasukkan."
      });
    }

    // 2. Strict OTP Re-verification for Password Change
    const totpSecret = getTotpSecret();
    if (!totpSecret) {
      return sendJson(res, 500, {
        error: "TOTP_SECRET belum dikonfigurasi pada environment server."
      });
    }

    const isTotpValid = authenticator.check(rawTotpCode, totpSecret);
    if (!isTotpValid) {
      recordFailedAttempt(clientIP);
      return sendJson(res, 401, {
        error: "Kode OTP Google Authenticator tidak valid. Perubahan password dibatalkan demi keamanan."
      });
    }

    clearFailedAttempts(clientIP);

    // 3. Generate new bcrypt hash
    const newHash = await bcrypt.hash(newPassword, 10);

    return sendJson(res, 200, {
      success: true,
      newHash,
      message: "Password baru berhasil diverifikasi dengan OTP. Salin nilai hash baru ke ADMIN_PASSWORD_HASH di Vercel Dashboard jika ingin persist permanen.",
      hashNote: newHash
    });
  } catch (err) {
    console.error("Change password error:", err);
    return sendJson(res, 500, { error: "Terjadi kesalahan server saat memproses perubahan password." });
  }
};
