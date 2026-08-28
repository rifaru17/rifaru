const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { authenticator } = require("otplib");

// Configure otplib for Google Authenticator compatibility
authenticator.options = {
  window: 1, // Allow 1 step (30s) tolerance for clock drift
  step: 30,
  digits: 6
};

// Fallback defaults for seamless development & first-time setup
const DEFAULT_USERNAME = "rsudhbk";
const DEFAULT_PASSWORD_HASH = "$2a$10$5CR6wdWgDh1Q04Q/yOlsPeLFqfDXf7aqhv3u67dAyj/IEph9bz90W"; // 'admin123'
const DEFAULT_JWT_SECRET = "da2736ff0a071278d8dd15b1561e7ae74cafa74855810c44f117ce3d1aa58351";
const DEFAULT_TOTP_SECRET = "KVKFKRCPNZQUYMLXOVYDSQKJKZDTSRKS";

// In-memory rate limiting store (per serverless instance)
const loginAttempts = new Map();
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function getClientIP(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || req.connection?.remoteAddress || "unknown";
}

function checkRateLimit(ip) {
  const record = loginAttempts.get(ip);
  if (!record) return { allowed: true };

  const now = Date.now();
  if (now - record.firstAttempt > LOCKOUT_WINDOW_MS) {
    loginAttempts.delete(ip);
    return { allowed: true };
  }

  if (record.count >= MAX_FAILED_ATTEMPTS) {
    const remainingSeconds = Math.ceil((LOCKOUT_WINDOW_MS - (now - record.firstAttempt)) / 1000);
    return {
      allowed: false,
      remainingSeconds
    };
  }

  return { allowed: true };
}

function recordFailedAttempt(ip) {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record || now - record.firstAttempt > LOCKOUT_WINDOW_MS) {
    loginAttempts.set(ip, { count: 1, firstAttempt: now });
  } else {
    record.count += 1;
  }
}

function clearFailedAttempts(ip) {
  loginAttempts.delete(ip);
}

function getAdminUsername() {
  return process.env.ADMIN_USERNAME || DEFAULT_USERNAME;
}

function getAdminPasswordHash() {
  return process.env.ADMIN_PASSWORD_HASH || DEFAULT_PASSWORD_HASH;
}

function getJwtSecret() {
  return process.env.JWT_SECRET || DEFAULT_JWT_SECRET;
}

function getTotpSecret() {
  return process.env.TOTP_SECRET || DEFAULT_TOTP_SECRET;
}

function parseJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch (e) {
      return {};
    }
  }
  return {};
}

function sendJson(res, statusCode, data) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.statusCode = statusCode;
  res.end(JSON.stringify(data));
}

// Issue session token for authenticated admin (valid for 1 day / 24 hours)
function issueSessionToken(username) {
  const payload = {
    user: username,
    role: "admin",
    iat: Math.floor(Date.now() / 1000)
  };
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "24h" });
}

// Issue long-term device trust token (valid for 365 days) for verified devices
function issueDeviceToken(username, deviceId) {
  const payload = {
    user: username,
    deviceId: deviceId || "unknown",
    scope: "trusted_device",
    iat: Math.floor(Date.now() / 1000)
  };
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "365d" });
}

// Verify long-term device trust token
function verifyDeviceToken(tokenString) {
  if (!tokenString) return null;
  const clean = tokenString.startsWith("Bearer ") ? tokenString.slice(7).trim() : tokenString.trim();
  try {
    const decoded = jwt.verify(clean, getJwtSecret());
    if (decoded && decoded.scope === "trusted_device" && decoded.user) {
      return decoded;
    }
    return null;
  } catch (e) {
    return null;
  }
}

// Issue temporary pre-auth token valid for 5 minutes to bridge Step 1 (Password) and Step 2 (TOTP)
function issuePreAuthToken(username) {
  const payload = {
    user: username,
    scope: "totp_pending"
  };
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "5m" });
}

// Verify JWT token from Authorization header or string
function verifyToken(tokenString) {
  if (!tokenString) return null;
  let clean = tokenString.startsWith("Bearer ") ? tokenString.slice(7).trim() : tokenString.trim();
  if (clean.startsWith("{")) {
    try {
      const parsed = JSON.parse(clean);
      if (parsed && parsed.token) clean = parsed.token;
    } catch (e) {}
  }
  try {
    return jwt.verify(clean, getJwtSecret());
  } catch (e) {
    return null;
  }
}


module.exports = {
  authenticator,
  bcrypt,
  getClientIP,
  checkRateLimit,
  recordFailedAttempt,
  clearFailedAttempts,
  getAdminUsername,
  getAdminPasswordHash,
  getJwtSecret,
  getTotpSecret,
  parseJsonBody,
  sendJson,
  issueSessionToken,
  issueDeviceToken,
  verifyDeviceToken,
  issuePreAuthToken,
  verifyToken
};
