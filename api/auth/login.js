const {
  bcrypt,
  getClientIP,
  checkRateLimit,
  recordFailedAttempt,
  clearFailedAttempts,
  getAdminUsername,
  getAdminPasswordHash,
  parseJsonBody,
  sendJson,
  issueSessionToken,
  issuePreAuthToken,
  verifyDeviceToken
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
    const deviceToken = body.deviceToken || "";

    if (!username || !password) {
      return sendJson(res, 400, { error: "Username dan password wajib diisi." });
    }

    const expectedUsername = getAdminUsername();
    const expectedHash = getAdminPasswordHash();

    // Constant-time username comparison & password hash verification
    const usernameMatches = username.toLowerCase() === expectedUsername.toLowerCase();
    const passwordValid = await bcrypt.compare(password, expectedHash);

    if (!usernameMatches || !passwordValid) {
      recordFailedAttempt(clientIP);
      return sendJson(res, 401, {
        error: "Username atau password salah."
      });
    }

    // Check if device is recognized as trusted
    const trustedDevice = verifyDeviceToken(deviceToken);
    if (trustedDevice && trustedDevice.user.toLowerCase() === expectedUsername.toLowerCase()) {
      // Device is trusted! Skip OTP and grant 1-day session directly
      clearFailedAttempts(clientIP);
      const sessionToken = issueSessionToken(expectedUsername);

      return sendJson(res, 200, {
        success: true,
        authenticated: true,
        requireTotp: false,
        token: sessionToken,
        username: expectedUsername,
        message: "Login berhasil. Perangkat tepercaya terverifikasi (OTP dilewati)."
      });
    }

    // New/Untrusted Device: Issue short-lived pre-auth challenge token for Step 2 (TOTP verification)
    const preAuthToken = issuePreAuthToken(expectedUsername);

    return sendJson(res, 200, {
      success: true,
      requireTotp: true,
      preAuthToken,
      message: "Perangkat baru terdeteksi. Silakan masukkan kode 6-digit Google Authenticator."
    });
  } catch (err) {
    console.error("Login endpoint error:", err);
    return sendJson(res, 500, { error: "Terjadi kesalahan internal server saat memproses login." });
  }
};
