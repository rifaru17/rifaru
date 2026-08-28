const QRCode = require("qrcode");
const { authenticator, getTotpSecret, getAdminUsername, sendJson } = require("./_utils");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return sendJson(res, 405, { error: "Method Not Allowed" });
  }

  try {
    const existingSecret = getTotpSecret();
    const username = getAdminUsername();
    const serviceName = "NAV-RS RSUD HBK";

    // If already configured in env, show the configured one or generate fresh
    const secret = existingSecret || authenticator.generateSecret(20);
    const otpAuthUrl = authenticator.keyuri(username, serviceName, secret);
    const qrDataUrl = await QRCode.toDataURL(otpAuthUrl, {
      width: 280,
      margin: 2,
      color: {
        dark: "#0f172a",
        light: "#ffffff"
      }
    });

    const isHtmlRequested = req.headers.accept && req.headers.accept.includes("text/html");

    if (!isHtmlRequested) {
      return sendJson(res, 200, {
        service: serviceName,
        username,
        secret,
        otpAuthUrl,
        qrCode: qrDataUrl,
        configured: Boolean(existingSecret),
        instructions: "Scan QR Code dengan aplikasi Google Authenticator di smartphone Anda, lalu simpan nilai secret ini ke Vercel Environment Variables sebagai TOTP_SECRET."
      });
    }

    // Return human-friendly setup page
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.statusCode = 200;
    res.end(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Setup Google Authenticator — NAV-RS RSUD HBK</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #0b1329;
      --card: rgba(30, 41, 59, 0.85);
      --border: rgba(255, 255, 255, 0.12);
      --accent: #2563eb;
      --text: #f8fafc;
      --text-muted: #94a3b8;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Inter', sans-serif; }
    body {
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .card {
      background: var(--card);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 36px 32px;
      max-width: 480px;
      width: 100%;
      text-align: center;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    }
    .badge {
      display: inline-block;
      padding: 6px 14px;
      background: rgba(37, 99, 235, 0.2);
      border: 1px solid rgba(59, 130, 246, 0.35);
      color: #60a5fa;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.5px;
      margin-bottom: 16px;
    }
    h1 { font-size: 1.45rem; font-weight: 800; margin-bottom: 8px; }
    p { font-size: 0.9rem; color: var(--text-muted); line-height: 1.5; margin-bottom: 24px; }
    .qr-box {
      background: #ffffff;
      padding: 16px;
      border-radius: 16px;
      display: inline-block;
      margin-bottom: 20px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.25);
    }
    .qr-box img { display: block; max-width: 100%; height: auto; border-radius: 8px; }
    .secret-box {
      background: rgba(15, 23, 42, 0.7);
      border: 1px solid var(--border);
      padding: 14px 16px;
      border-radius: 12px;
      margin-bottom: 24px;
      text-align: left;
    }
    .secret-label { font-size: 0.75rem; color: var(--text-muted); margin-bottom: 4px; font-weight: 600; text-transform: uppercase; }
    .secret-val { font-family: monospace; font-size: 1.05rem; font-weight: 700; color: #38bdf8; word-break: break-all; }
    .btn {
      display: inline-block;
      width: 100%;
      padding: 14px 20px;
      background: linear-gradient(135deg, #2563eb, #1d4ed8);
      color: #fff;
      text-decoration: none;
      font-weight: 700;
      border-radius: 12px;
      border: none;
      cursor: pointer;
      font-size: 0.95rem;
      transition: all 0.2s;
    }
    .btn:hover { transform: translateY(-2px); box-shadow: 0 10px 20px rgba(37, 99, 235, 0.4); }
    .status-alert {
      margin-top: 18px;
      padding: 12px;
      background: ${existingSecret ? "rgba(16, 185, 129, 0.15)" : "rgba(245, 158, 11, 0.15)"};
      border: 1px solid ${existingSecret ? "rgba(16, 185, 129, 0.3)" : "rgba(245, 158, 11, 0.3)"};
      border-radius: 10px;
      font-size: 0.82rem;
      color: ${existingSecret ? "#34d399" : "#fbbf24"};
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">SECURITY SETUP</div>
    <h1>Google Authenticator</h1>
    <p>Buka aplikasi <strong>Google Authenticator</strong> di HP Anda, pilih <strong>Scan a QR code</strong> (+), lalu arahkan kamera ke barcode di bawah ini.</p>
    
    <div class="qr-box">
      <img src="${qrDataUrl}" alt="QR Code TOTP" width="220" height="220" />
    </div>

    <div class="secret-box">
      <div class="secret-label">Secret Key (Untuk Input Manual):</div>
      <div class="secret-val">${secret}</div>
    </div>

    <a href="/?dev" class="btn">Kembali ke Dev Mode Login</a>

    <div class="status-alert">
      ${existingSecret ? "✓ TOTP_SECRET sudah terhubung di server environment." : "⚠️ Simpan Secret Key di atas ke <strong>Vercel Dashboard → Environment Variables</strong> dengan nama <code>TOTP_SECRET</code>."}
    </div>
  </div>
</body>
</html>`);
  } catch (err) {
    console.error("Setup TOTP error:", err);
    return sendJson(res, 500, { error: "Gagal men-generate QR Code Google Authenticator." });
  }
};
