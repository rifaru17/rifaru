const { verifyToken, sendJson } = require("./_utils");

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    return sendJson(res, 405, { error: "Method Not Allowed" });
  }

  try {
    const authHeader = req.headers["authorization"] || "";
    let token = "";

    if (authHeader.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim();
    } else if (req.query && req.query.token) {
      token = req.query.token;
    }

    if (!token) {
      return sendJson(res, 200, { authenticated: false });
    }

    const decoded = verifyToken(token);
    if (!decoded || decoded.role !== "admin" || !decoded.user) {
      return sendJson(res, 200, { authenticated: false });
    }

    return sendJson(res, 200, {
      authenticated: true,
      user: decoded.user,
      role: decoded.role,
      iat: decoded.iat
    });
  } catch (err) {
    return sendJson(res, 200, { authenticated: false });
  }
};
